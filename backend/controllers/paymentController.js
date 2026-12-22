const crypto = require("node:crypto");
const mongoose = require("mongoose");
const PaymentTransaction = require("../models/PaymentTransaction");
const PaymentWebhookEvent = require("../models/PaymentWebhookEvent");
const { getServiceBySlug } = require("../services/payment/serviceCatalog");
const {
  assertOrderMatchesRequest,
  assertPaymentMatchesTransaction,
  createGatewayOrder,
  fetchCapturedPaymentForOrder,
  fetchGatewayPayment,
  isRazorpayEnabled,
  toPaise,
  verifyPaymentSignature,
  verifyWebhookSignature,
} = require("../services/payment/razorpayGateway");
const paymentFinalizationService = require("../services/payment/paymentFinalizationService");
const { attachOrder, openCheckout } = require("../services/payment/checkoutIdempotency");
const { applyRefund, isFullyRefunded, markAwaitingCapture, markFailed } = require("../services/payment/paymentState");
const { generatePaymentReceipt } = require("../utils/paymentReceipt");
const { recordActivityEvent } = require("../services/activityService");
const { logger } = require("../utils/logger");
const { parseSupportAmountInr } = require("../config/payment");

const normalize = (value, maxLength = 300) => String(value || "").trim().slice(0, maxLength);
const normalizeEmail = (value) => normalize(value, 320).toLowerCase();

const buildInternalReference = () => {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const entropy = crypto.randomBytes(5).toString("hex").toUpperCase();
  return `GKY-${date}-${entropy}`;
};

const buildTransactionInput = ({ body, authUser, req }) => {
  const service = getServiceBySlug(body?.serviceSlug);
  if (!service) {
    const error = new Error("Selected service is unavailable");
    error.status = 400;
    error.code = "INVALID_SERVICE";
    throw error;
  }

  return {
    userId: authUser.id,
    flowType: "service",
    serviceSlug: service.slug,
    serviceName: service.name,
    customerName: normalize(body?.name, 80),
    email: normalizeEmail(authUser.email),
    phone: normalize(body?.phone, 20),
    preferredDate: new Date(body?.preferredDate),
    preferredTime: normalize(body?.preferredTime, 5),
    projectBrief: normalize(body?.projectBrief, 1200),
    amount: service.amount,
    amountPaise: service.amountPaise,
    currency: service.currency,
    provider: "razorpay",
    internalReference: buildInternalReference(),
    status: "created",
    ipAddress: normalize(req?.ip, 80) || "unknown",
    userAgent: normalize(req?.headers?.["user-agent"], 300) || "unknown",
    metadata: { pricingVersion: "2026-09" },
  };
};

const buildSupportTransactionInput = ({ body, authUser, req }) => {
  const amount = parseSupportAmountInr(body?.amount);

  const contributorName = normalize(body?.name, 80);
  return {
    userId: authUser.id,
    flowType: "support",
    serviceSlug: "support",
    serviceName: "Support Contribution",
    customerName: contributorName,
    contributorName,
    email: normalizeEmail(authUser.email),
    phone: normalize(body?.phone, 20),
    projectBrief: "",
    message: normalize(body?.message, 300),
    amount,
    amountPaise: toPaise(amount),
    currency: "INR",
    provider: "razorpay",
    internalReference: buildInternalReference(),
    status: "created",
    ipAddress: normalize(req?.ip, 80) || "unknown",
    userAgent: normalize(req?.headers?.["user-agent"], 300) || "unknown",
    metadata: { pricingVersion: "support-2026-09" },
  };
};

const toPublicTransaction = (transaction) => ({
  transactionId: String(transaction._id),
  flowType: transaction.flowType,
  serviceSlug: transaction.serviceSlug,
  serviceName: transaction.serviceName,
  customerName: transaction.customerName,
  contributorName: transaction.contributorName,
  email: transaction.email,
  phone: transaction.phone,
  preferredDate: transaction.preferredDate,
  preferredTime: transaction.preferredTime,
  projectBrief: transaction.projectBrief,
  message: transaction.message,
  amount: transaction.amount,
  amountPaise: transaction.amountPaise,
  currency: transaction.currency,
  provider: transaction.provider,
  razorpayOrderId: transaction.razorpayOrderId,
  razorpayPaymentId: transaction.razorpayPaymentId,
  status: transaction.status,
  receiptNumber: transaction.receiptNumber,
  receiptEmailSent: Boolean(transaction.receiptEmailSentAt),
  paidAt: transaction.paidAt,
  createdAt: transaction.createdAt,
});

const findOwnedTransaction = async ({ transactionId, authUser }) => {
  if (!mongoose.isValidObjectId(transactionId)) return null;
  return PaymentTransaction.findOne({ _id: transactionId, userId: authUser.id });
};

const sendError = (res, error, fallbackMessage) => {
  const status = Number(error?.status) || 500;
  const code = normalize(error?.code, 80) || "PAYMENT_REQUEST_FAILED";
  const canUseErrorMessage = status < 500 || code === "PAYMENT_GATEWAY_AUTH_FAILED";
  return res.status(status).json({
    success: false,
    code,
    message: canUseErrorMessage
      ? normalize(error?.message, 200) || fallbackMessage
      : fallbackMessage,
    ...(error?.transactionId ? { transactionId: error.transactionId } : {}),
  });
};

const recordFailureActivity = (transaction, paymentId = "") =>
  recordActivityEvent({
    eventKey: `payment-failed:${transaction._id}`,
    userId: transaction.userId,
    userEmail: transaction.email,
    actionType: "payment_failed",
    domain: "payment",
    title: transaction.flowType === "support"
      ? "Support payment failed"
      : `${transaction.serviceName} payment failed`,
    status: "failed",
    amount: transaction.amount,
    orderId: transaction.razorpayOrderId,
    paymentId,
    transactionId: String(transaction._id),
    metadata: { flow: transaction.flowType, provider: "razorpay", serviceSlug: transaction.serviceSlug },
  });

const buildOrderFailureUpdate = (error) => ({
  status: "failed",
  failedAt: new Date(),
  failureCode: normalize(error?.code || "ORDER_CREATION_FAILED", 80),
  failureReason: normalize(error?.message || "Gateway order creation failed", 200),
  providerErrorCode: normalize(error?.providerCode, 80),
  providerStatus: Number(error?.providerStatus) || 0,
  failureCategory: normalize(error?.failureCategory || "order_creation", 40),
});

const sendCheckout = (res, status, transaction) =>
  res.status(status).json({
    success: true,
    data: {
      transactionId: String(transaction._id),
      keyId: normalize(process.env.RAZORPAY_KEY_ID),
      razorpayOrderId: transaction.razorpayOrderId,
      amount: transaction.amount,
      amountPaise: transaction.amountPaise,
      currency: transaction.currency,
      serviceName: transaction.serviceName,
      flowType: transaction.flowType,
      prefill: { name: transaction.customerName, email: transaction.email, contact: transaction.phone },
    },
  });

const createTransactionOrder = async ({ req, res, buildInput }) => {
  const reqLogger = req.log || logger;
  let transaction;
  try {
    if (!isRazorpayEnabled()) {
      return res.status(503).json({
        success: false,
        code: "PAYMENT_GATEWAY_DISABLED",
        message: "Payments are temporarily unavailable.",
      });
    }

    const transactionInput = buildInput({ body: req.body, authUser: req.authUser, req });
    const checkout = await openCheckout(transactionInput, normalize(req.body?.checkoutKey, 64));
    transaction = checkout.transaction;
    if (checkout.reused) return sendCheckout(res, 200, transaction);

    const order = await createGatewayOrder({
      amountPaise: transaction.amountPaise,
      currency: transaction.currency,
      receipt: transaction.internalReference,
      notes: {
        transactionId: String(transaction._id),
        serviceSlug: transaction.serviceSlug,
        flowType: transaction.flowType,
        userId: String(transaction.userId),
      },
    });
    assertOrderMatchesRequest(order, {
      amountPaise: transaction.amountPaise,
      currency: transaction.currency,
    });

    transaction = await attachOrder(transaction, normalize(order.id, 120));
    reqLogger.info(
      { transactionId: String(transaction._id), razorpayOrderId: transaction.razorpayOrderId, state: "pending" },
      "Razorpay order created"
    );

    return sendCheckout(res, 201, transaction);
  } catch (error) {
    if (transaction?._id && !transaction.razorpayOrderId) {
      await PaymentTransaction.updateOne(
        { _id: transaction._id, status: "created", razorpayOrderId: "", orderClaimedAt: transaction.orderClaimedAt },
        { $set: buildOrderFailureUpdate(error) }
      ).catch(() => undefined);
    }
    reqLogger.error(
      {
        transactionId: transaction?._id ? String(transaction._id) : undefined,
        provider: "razorpay",
        providerStatus: Number(error?.providerStatus) || undefined,
        providerCode: normalize(error?.providerCode, 80) || undefined,
        category: normalize(error?.failureCategory || error?.code, 80) || "order_creation",
      },
      "Razorpay order creation failed"
    );
    return sendError(res, error, "Payment gateway is temporarily unavailable. Please try again shortly.");
  }
};

exports.createOrder = async (req, res) =>
  createTransactionOrder({ req, res, buildInput: buildTransactionInput });

exports.createSupportOrder = async (req, res) =>
  createTransactionOrder({ req, res, buildInput: buildSupportTransactionInput });

exports.verifyPayment = async (req, res) => {
  const reqLogger = req.log || logger;
  const transactionId = normalize(req.body?.transactionId, 80);
  try {
    const transaction = await findOwnedTransaction({ transactionId, authUser: req.authUser });
    if (!transaction) return res.status(404).json({ success: false, message: "Payment transaction not found" });

    const returnedOrderId = normalize(req.body?.razorpay_order_id, 120);
    const paymentId = normalize(req.body?.razorpay_payment_id, 120);
    if (!transaction.razorpayOrderId || transaction.razorpayOrderId !== returnedOrderId) {
      return res.status(422).json({ success: false, message: "Payment order verification failed" });
    }

    const signatureValid = verifyPaymentSignature({
      orderId: transaction.razorpayOrderId,
      paymentId,
      signature: req.body?.razorpay_signature,
      secret: process.env.RAZORPAY_KEY_SECRET,
    });
    if (!signatureValid) return res.status(422).json({ success: false, message: "Payment signature verification failed" });

    if (transaction.status === "paid" && transaction.razorpayPaymentId === paymentId) {
      paymentFinalizationService.schedulePaymentEmailRecovery(transaction);
      return res.status(200).json({ success: true, data: toPublicTransaction(transaction) });
    }

    const payment = await fetchGatewayPayment(paymentId);
    assertPaymentMatchesTransaction(payment, transaction);
    const isCaptured = payment?.captured === true || payment?.status === "captured";
    if (!isCaptured) {
      const status = payment?.status === "authorized" ? "authorized" : "pending";
      const pending =
        (await markAwaitingCapture({ transactionId: transaction._id, paymentId, status })) ||
        (await PaymentTransaction.findById(transaction._id));
      return res.status(202).json({ success: true, data: toPublicTransaction(pending) });
    }

    const finalized = await paymentFinalizationService.finalizeSuccessfulPayment({
      transaction,
      payment,
      source: "verification",
    });
    reqLogger.info({ transactionId, razorpayOrderId: transaction.razorpayOrderId, state: finalized.status }, "Razorpay payment verified");
    return res.status(200).json({ success: true, data: toPublicTransaction(finalized) });
  } catch (error) {
    const verificationError = ["PAYMENT_ORDER_MISMATCH", "PAYMENT_AMOUNT_MISMATCH", "PAYMENT_CURRENCY_MISMATCH"].includes(error?.code);
    if (verificationError) error.status = 422;
    reqLogger.error({ err: error, transactionId }, "Razorpay payment verification failed");
    return sendError(res, error, "Unable to verify payment securely");
  }
};

exports.recordPaymentFailure = async (req, res) => {
  const transactionId = normalize(req.body?.transactionId, 80);
  try {
    const transaction = await findOwnedTransaction({ transactionId, authUser: req.authUser });
    if (!transaction) return res.status(404).json({ success: false, message: "Payment transaction not found" });
    // Only what the browser saw, so it never moves an authorized or settled payment.
    const failed = await markFailed({
      transactionId: transaction._id,
      failureCode: normalize(req.body?.code, 80),
      failureReason: normalize(req.body?.reason, 200),
    });
    if (failed) await recordFailureActivity(failed);
    const current = failed || (await PaymentTransaction.findById(transaction._id));
    return res.status(200).json({ success: true, data: toPublicTransaction(current) });
  } catch (error) {
    return sendError(res, error, "Unable to update payment state");
  }
};

exports.getTransaction = async (req, res) => {
  try {
    const transaction = await findOwnedTransaction({ transactionId: req.params.transactionId, authUser: req.authUser });
    if (!transaction) return res.status(404).json({ success: false, message: "Payment transaction not found" });
    return res.status(200).json({ success: true, data: toPublicTransaction(transaction) });
  } catch (error) {
    return sendError(res, error, "Unable to load payment transaction");
  }
};

exports.downloadReceipt = async (req, res) => {
  const transactionId = normalize(req.params.transactionId, 80);
  try {
    const transaction = await findOwnedTransaction({ transactionId, authUser: req.authUser });
    if (!transaction) return res.status(404).json({ success: false, message: "Payment transaction not found" });
    if (transaction.status !== "paid" || !transaction.receiptNumber) {
      return res.status(409).json({ success: false, message: "Receipt is available after payment is confirmed" });
    }
    const receipt = await generatePaymentReceipt(transaction);
    await recordActivityEvent({
      eventKey: `receipt-downloaded:${transaction._id}`,
      userId: transaction.userId,
      userEmail: transaction.email,
      actionType: "receipt_downloaded",
      domain: "payment",
      title: "Payment receipt downloaded",
      status: "success",
      orderId: transaction.razorpayOrderId,
      paymentId: transaction.razorpayPaymentId,
      transactionId: String(transaction._id),
      metadata: {
        flow: transaction.flowType,
        provider: "razorpay",
        receiptNumber: transaction.receiptNumber,
        serviceSlug: transaction.serviceSlug,
      },
    });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="payment-receipt-${transaction.receiptNumber}.pdf"`);
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).send(receipt);
  } catch (error) {
    return sendError(res, error, "Unable to generate payment receipt");
  }
};

const WEBHOOK_CLAIM_TIMEOUT_MS = 5 * 60 * 1000;
const HANDLED_WEBHOOK_EVENTS = ["payment.captured", "payment.failed", "order.paid", "refund.processed"];

/**
 * Take the event, or say why not. Creating the record and re-taking a failed or
 * abandoned one are single atomic writes, so exactly one worker gets it.
 * `inProgress`: another worker holds it and may still fail.
 */
const claimWebhookEvent = async ({ eventId, eventType }) => {
  const claimId = crypto.randomUUID();
  let existing = await PaymentWebhookEvent.findOne({ eventId });
  if (!existing) {
    try {
      const event = await PaymentWebhookEvent.create({ eventId, eventType, status: "processing", claimId });
      return { duplicate: false, event };
    } catch (error) {
      if (error?.code !== 11000) throw error;
      existing = await PaymentWebhookEvent.findOne({ eventId });
    }
  }
  if (["processed", "ignored"].includes(existing?.status)) return { duplicate: true, event: existing };

  const event = await PaymentWebhookEvent.findOneAndUpdate(
    {
      eventId,
      $or: [
        { status: "failed" },
        { status: "processing", updatedAt: { $lt: new Date(Date.now() - WEBHOOK_CLAIM_TIMEOUT_MS) } },
      ],
    },
    { $set: { status: "processing", claimId, error: "" }, $inc: { attempts: 1 } },
    { returnDocument: "after" }
  );
  return event ? { duplicate: false, event } : { duplicate: true, inProgress: true, event: existing };
};

/** Close the event, unless its claim expired and another worker took it over. */
const closeWebhookEvent = (event, fields) =>
  PaymentWebhookEvent.updateOne({ _id: event._id, claimId: event.claimId }, { $set: fields });

const getWebhookPayment = async (payload) => {
  const embedded = payload?.payload?.payment?.entity;
  if (embedded?.id) return embedded;
  const orderId = normalize(payload?.payload?.order?.entity?.id, 120);
  return orderId ? fetchCapturedPaymentForOrder(orderId) : null;
};

exports.handleRazorpayWebhook = async (req, res) => {
  const reqLogger = req.log || logger;
  const rawBody = req.rawBody;
  const signature = req.headers["x-razorpay-signature"];
  if (!isRazorpayEnabled() || !normalize(process.env.RAZORPAY_WEBHOOK_SECRET)) {
    return res.status(503).json({ success: false, message: "Payment webhook is unavailable" });
  }
  if (!rawBody || !verifyWebhookSignature({ rawBody, signature, secret: process.env.RAZORPAY_WEBHOOK_SECRET })) {
    return res.status(401).json({ success: false, message: "Webhook signature verification failed" });
  }

  const eventType = normalize(req.body?.event, 80);
  const eventId = normalize(req.headers["x-razorpay-event-id"], 160) || crypto.createHash("sha256").update(rawBody).digest("hex");
  let claimed;
  try {
    claimed = await claimWebhookEvent({ eventId, eventType });
    if (claimed.inProgress) {
      // Razorpay stops retrying after a 2xx, so an unfinished event is not acknowledged.
      res.setHeader("Retry-After", "60");
      return res.status(503).json({ success: false, message: "Webhook event is still being processed" });
    }
    if (claimed.duplicate) {
      if (claimed.event?.transactionId) {
        try {
          const transaction = await PaymentTransaction.findById(claimed.event.transactionId);
          paymentFinalizationService.schedulePaymentEmailRecovery(transaction);
        } catch (error) {
          reqLogger.warn(
            {
              transactionId: String(claimed.event.transactionId),
              category: normalize(error?.code || error?.name, 80) || "EMAIL_RECOVERY_FAILED",
            },
            "Duplicate webhook email recovery could not be queued"
          );
        }
      }
      return res.status(200).json({ success: true, duplicate: true });
    }

    if (!HANDLED_WEBHOOK_EVENTS.includes(eventType)) {
      await closeWebhookEvent(claimed.event, { status: "ignored", processedAt: new Date() });
      return res.status(200).json({ success: true, ignored: true });
    }

    const payment = await getWebhookPayment(req.body);
    const orderId = normalize(payment?.order_id || req.body?.payload?.order?.entity?.id, 120);
    const transaction = orderId ? await PaymentTransaction.findOne({ razorpayOrderId: orderId }) : null;
    if (!transaction) throw new Error("Webhook transaction was not found");

    if (eventType === "payment.failed") {
      const paymentId = normalize(payment?.id, 120);
      const failed = await markFailed({
        transactionId: transaction._id,
        failureCode: normalize(payment?.error_code, 80),
        failureReason: normalize(payment?.error_reason || payment?.error_description, 200),
        verifiedPaymentId: paymentId,
      });
      if (failed) await recordFailureActivity(failed, paymentId);
    } else if (eventType === "refund.processed") {
      if (!payment?.id) throw new Error("Refunded payment was missing from webhook payload");
      assertPaymentMatchesTransaction(payment, transaction);
      // A partial refund can arrive before the capture event it belongs to.
      if (transaction.status !== "paid" && !isFullyRefunded(payment, transaction)) {
        await paymentFinalizationService.finalizeSuccessfulPayment({ transaction, payment, source: "webhook" });
      }
      await applyRefund({ transaction, payment });
    } else {
      if (!payment?.id) throw new Error("Captured payment was missing from webhook payload");
      assertPaymentMatchesTransaction(payment, transaction);
      if (!(payment.captured === true || payment.status === "captured")) throw new Error("Webhook payment is not captured");
      await paymentFinalizationService.finalizeSuccessfulPayment({ transaction, payment, source: "webhook" });
    }

    await closeWebhookEvent(claimed.event, { status: "processed", processedAt: new Date(), transactionId: transaction._id });
    reqLogger.info({ transactionId: String(transaction._id), eventType, eventId }, "Razorpay webhook processed");
    return res.status(200).json({ success: true });
  } catch (error) {
    if (claimed?.event) {
      await closeWebhookEvent(claimed.event, { status: "failed", error: normalize(error?.message, 200) }).catch(() => undefined);
    }
    reqLogger.error({ err: error, eventType, eventId }, "Razorpay webhook processing failed");
    return res.status(500).json({ success: false, message: "Webhook processing failed" });
  }
};

exports._test = {
  buildInternalReference,
  buildOrderFailureUpdate,
  buildSupportTransactionInput,
  buildTransactionInput,
  claimWebhookEvent,
  findOwnedTransaction,
  sendError,
  toPublicTransaction,
};
