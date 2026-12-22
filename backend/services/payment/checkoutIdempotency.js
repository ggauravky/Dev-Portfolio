// One checkout, one gateway order (D-191).
//
// The browser sends a random `checkoutKey` per checkout. A unique index on
// (userId, checkoutKey) lets one request create the transaction; the others
// find it. The fingerprint of the server-built details must match, so a key
// can't be reused for something else. `orderClaimedAt` is the lease of the
// request that is talking to Razorpay, so a crash can be taken over later.
//
// Razorpay's Orders API documents no idempotency key. A timeout can therefore
// leave an unused order at Razorpay, which no checkout was ever opened for.

const crypto = require("node:crypto");
const PaymentTransaction = require("../../models/PaymentTransaction");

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

/** Returns { transaction, reused }. `reused` means it already has a gateway order. */
const openCheckout = async (input, checkoutKey) => {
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
  if (existing.checkoutFingerprint !== checkoutFingerprint) {
    throw conflict("CHECKOUT_KEY_REUSED", "Your details changed. Please start the checkout again.");
  }
  if (["paid", "refunded"].includes(existing.status)) {
    throw conflict("CHECKOUT_ALREADY_PAID", "This checkout is already paid. You have not been charged again.", existing._id);
  }
  if (existing.status === "authorized") {
    throw conflict("CHECKOUT_PAYMENT_PENDING", "Your payment is still being confirmed. Please check My Activity shortly.", existing._id);
  }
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
    {
      _id: existing._id,
      razorpayOrderId: "",
      $or: [
        { status: "failed" },
        { status: "created", orderClaimedAt: { $lt: new Date(Date.now() - CLAIM_TIMEOUT_MS) } },
      ],
    },
    { $set: { status: "created", orderClaimedAt, failureCode: "", failureReason: "", failureCategory: "", providerErrorCode: "", providerStatus: 0 } },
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
