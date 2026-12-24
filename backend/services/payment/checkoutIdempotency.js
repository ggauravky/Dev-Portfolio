// One checkout, one gateway order (D-191, D-226).
//
// Services: a user has at most one unpaid order per service, whatever the
// browser sends. A unique index on (userId, openSlot) enforces it. Before an
// unpaid order is opened again, Razorpay is asked whether it was paid.
//
// The browser also sends a random `checkoutKey` per checkout, unique per user.
// It tells a visitor who hasn't seen their confirmation from a new purchase.
// For support payments, where the amount is free, the key alone decides, and
// the fingerprint of the server-built details must match.
//
// `orderClaimedAt` is the lease of the request that is talking to Razorpay, so
// a crash can be taken over later.
//
// Razorpay's Orders API documents no idempotency key. A timeout can therefore
// leave an unused order at Razorpay, which no checkout was ever opened for.

const crypto = require("node:crypto");
const PaymentTransaction = require("../../models/PaymentTransaction");
const { finalizeSuccessfulPayment } = require("./paymentFinalizationService");
const { markAwaitingCapture, SETTLED_STATUSES } = require("./paymentState");
const { assertPaymentMatchesTransaction, fetchPaymentsForOrder, findCapturedPayment, getKeyMode } = require("./razorpayGateway");

const CLAIM_TIMEOUT_MS = 2 * 60 * 1000;
const FINGERPRINT_FIELDS = [
  "flowType", "serviceSlug", "amountPaise", "currency", "customerName",
  "phone", "preferredDate", "preferredTime", "projectBrief", "message",
];

const fingerprintOf = (input) =>
  crypto
    .createHash("sha256")
    .update(JSON.stringify(FINGERPRINT_FIELDS.map((field) => input[field] ?? null)))
    .digest("hex");

const conflict = (code, message, transactionId) =>
  Object.assign(new Error(message), {
    status: 409,
    code,
    ...(transactionId ? { transactionId: String(transactionId) } : {}),
  });

const inProgress = () =>
  conflict("CHECKOUT_IN_PROGRESS", "This checkout is already being prepared. Please try again in a few seconds.");

const alreadyPaid = (transaction) =>
  conflict("CHECKOUT_ALREADY_PAID", "This checkout is already paid. You have not been charged again.", transaction._id);

const paymentPending = (transaction) =>
  conflict("CHECKOUT_PAYMENT_PENDING", "Your payment is still being confirmed. Please check My Activity shortly.", transaction._id);

const keyReused = () =>
  conflict("CHECKOUT_KEY_REUSED", "Your details changed. Please start the checkout again.");

const claimableOrder = (transactionId) => ({
  _id: transactionId,
  razorpayOrderId: "",
  $or: [
    { status: "failed" },
    { status: "created", orderClaimedAt: { $lt: new Date(Date.now() - CLAIM_TIMEOUT_MS) } },
  ],
});

const CLEARED_FAILURE = { failureCode: "", failureReason: "", failureCategory: "", providerErrorCode: "", providerStatus: 0 };

// --- Services: one unpaid order per user and service ------------------------

const DETAIL_FIELDS = [
  "customerName", "email", "phone", "preferredDate", "preferredTime", "projectBrief", "ipAddress", "userAgent",
];
const PRICE_FIELDS = ["serviceName", "amount", "amountPaise", "currency", "metadata"];
const pick = (input, fields) => Object.fromEntries(fields.map((field) => [field, input[field]]));

// Test and live orders are separate at Razorpay, so they never share a slot.
const slotFor = (input) => `service:${getKeyMode(process.env.RAZORPAY_KEY_ID)}:${input.serviceSlug}`;

const releaseSlot = (transaction) =>
  PaymentTransaction.updateOne({ _id: transaction._id }, { $unset: { openSlot: "" } });

/**
 * Ask Razorpay whether an order we think is unpaid was paid. A captured payment
 * is finalized here, as the webhook would. Returns the up-to-date transaction,
 * or throws while a payment is still being confirmed. If Razorpay can't be
 * asked, this throws too: without an answer no checkout is opened.
 */
const settleWithGateway = async (transaction) => {
  const payments = await fetchPaymentsForOrder(transaction.razorpayOrderId);
  const captured = findCapturedPayment(payments);
  if (captured) {
    assertPaymentMatchesTransaction(captured, transaction);
    return finalizeSuccessfulPayment({ transaction, payment: captured, source: "checkout" });
  }
  const authorized = payments.find((payment) => payment?.status === "authorized");
  if (authorized) {
    await markAwaitingCapture({ transactionId: transaction._id, paymentId: authorized.id, status: "authorized" });
    throw paymentPending(transaction);
  }
  if (transaction.status === "authorized") {
    // Only Razorpay saying that payment is over makes the order payable again.
    const recorded = payments.find((payment) => payment?.id === transaction.razorpayPaymentId);
    if (!["failed", "refunded"].includes(recorded?.status)) throw paymentPending(transaction);
  }
  return transaction;
};

const openServiceCheckout = async (input, checkoutKey) => {
  const openSlot = slotFor(input);
  const { userId } = input;

  // Each pass that `continue`s has seen the record change; three are plenty.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const orderClaimedAt = new Date();
    const byKey = checkoutKey
      ? await PaymentTransaction.findOne({ userId, $or: [{ checkoutKey }, { checkoutAliases: checkoutKey }] })
      : null;
    const existing = byKey || (await PaymentTransaction.findOne({ userId, openSlot }));

    if (!existing) {
      try {
        const transaction = await PaymentTransaction.create({
          ...input, openSlot, orderClaimedAt, ...(checkoutKey ? { checkoutKey } : {}),
        });
        return { transaction, reused: false };
      } catch (error) {
        if (error?.code !== 11000) throw error;
        continue;
      }
    }

    if (byKey && existing.serviceSlug !== input.serviceSlug) throw keyReused();
    if (SETTLED_STATUSES.includes(existing.status)) {
      // The browser drops its key once it has seen the confirmation. If it still
      // has it, the visitor doesn't know they paid. Any other key is a new purchase.
      if (byKey) throw alreadyPaid(existing);
      await releaseSlot(existing);
      continue;
    }

    const joined = checkoutKey && !byKey
      ? { $push: { checkoutAliases: { $each: [checkoutKey], $slice: -20 } } }
      : {};

    if (!existing.razorpayOrderId) {
      const claimed = await PaymentTransaction.findOneAndUpdate(
        claimableOrder(existing._id),
        {
          $set: { ...pick(input, [...DETAIL_FIELDS, ...PRICE_FIELDS]), ...CLEARED_FAILURE, status: "created", orderClaimedAt },
          ...joined,
        },
        { returnDocument: "after" }
      );
      if (!claimed) throw inProgress();
      return { transaction: claimed, reused: false };
    }

    const current = await settleWithGateway(existing);
    if (current.status === "paid") throw alreadyPaid(current);
    if (current.status === "refunded") continue;
    if (existing.amountPaise !== input.amountPaise || existing.currency !== input.currency) {
      // The price changed since. The old order can't be used for the new amount.
      await releaseSlot(existing);
      if (byKey) throw keyReused();
      continue;
    }

    // Razorpay accepts another attempt on an unpaid order, and none on a paid
    // one. The booking is made from these details, so they follow the last form.
    const reopened = await PaymentTransaction.findOneAndUpdate(
      { _id: existing._id, status: existing.status, razorpayOrderId: existing.razorpayOrderId },
      {
        $set: {
          ...pick(input, DETAIL_FIELDS),
          status: "pending",
          ...(existing.status === "authorized" ? { razorpayPaymentId: "" } : {}),
        },
        ...joined,
      },
      { returnDocument: "after" }
    );
    if (reopened) return { transaction: reopened, reused: true };
  }
  throw inProgress();
};

// --- Support: one order per key ---------------------------------------------

/** Returns { transaction, reused }. `reused` means it already has a gateway order. */
const openCheckout = async (input, checkoutKey) => {
  if (input.flowType === "service") return openServiceCheckout(input, checkoutKey);

  const orderClaimedAt = new Date();
  if (!checkoutKey) return { transaction: await PaymentTransaction.create({ ...input, orderClaimedAt }), reused: false };

  const checkoutFingerprint = fingerprintOf(input);
  try {
    const transaction = await PaymentTransaction.create({ ...input, checkoutKey, checkoutFingerprint, orderClaimedAt });
    return { transaction, reused: false };
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }

  const existing = await PaymentTransaction.findOne({ userId: input.userId, checkoutKey });
  if (!existing) throw inProgress();
  if (existing.checkoutFingerprint !== checkoutFingerprint) throw keyReused();
  if (SETTLED_STATUSES.includes(existing.status)) throw alreadyPaid(existing);
  if (existing.status === "authorized") throw paymentPending(existing);
  if (existing.razorpayOrderId) {
    // Razorpay accepts another attempt on an unpaid order.
    const reopened = await PaymentTransaction.findOneAndUpdate(
      { _id: existing._id, status: "failed" },
      { $set: { status: "pending" } },
      { returnDocument: "after" }
    );
    return { transaction: reopened || existing, reused: true };
  }

  const claimed = await PaymentTransaction.findOneAndUpdate(
    claimableOrder(existing._id),
    { $set: { status: "created", orderClaimedAt, ...CLEARED_FAILURE } },
    { returnDocument: "after" }
  );
  if (!claimed) throw inProgress();
  return { transaction: claimed, reused: false };
};

/** Attach the gateway order, only while this request still holds the claim. */
const attachOrder = async (transaction, razorpayOrderId) => {
  const updated = await PaymentTransaction.findOneAndUpdate(
    { _id: transaction._id, razorpayOrderId: "", orderClaimedAt: transaction.orderClaimedAt },
    { $set: { razorpayOrderId, status: "pending" } },
    { returnDocument: "after" }
  );
  if (!updated) throw inProgress();
  return updated;
};

module.exports = { attachOrder, fingerprintOf, openCheckout };
