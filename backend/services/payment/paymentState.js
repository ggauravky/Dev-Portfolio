// Every payment status change that isn't "paid" goes through here (D-191).
//
//   created → pending → authorized → paid → refunded
//        ↘ failed ↗ (a failed attempt can be followed by a successful one)
//
// `paid` and `refunded` are settled: nothing a browser says, and no late event,
// moves a transaction out of them, except a refund. Each change is one
// conditional update, so a stale read can't undo a change made in between.

const PaymentTransaction = require("../../models/PaymentTransaction");

const SETTLED_STATUSES = ["paid", "refunded"];
const OPEN_STATUSES = ["created", "pending", "failed"];

/** Not captured yet. Returns the updated transaction, or null if it is settled. */
const markAwaitingCapture = ({ transactionId, paymentId, status }) =>
  PaymentTransaction.findOneAndUpdate(
    {
      _id: transactionId,
      status: { $in: status === "authorized" ? [...OPEN_STATUSES, "authorized"] : OPEN_STATUSES },
    },
    { $set: { status, razorpayPaymentId: paymentId, verificationAcceptedAt: new Date() } },
    { returnDocument: "after" }
  );

/**
 * A failed attempt. Returns the updated transaction, or null if nothing changed.
 * `verifiedPaymentId` comes from a signed webhook only: that payment can fail
 * after being authorized. A browser report can't touch an authorized payment.
 */
const markFailed = ({ transactionId, failureCode, failureReason, verifiedPaymentId = "" }) => {
  const now = new Date();
  return PaymentTransaction.findOneAndUpdate(
    {
      _id: transactionId,
      $or: [
        { status: { $in: OPEN_STATUSES } },
        ...(verifiedPaymentId ? [{ status: "authorized", razorpayPaymentId: verifiedPaymentId }] : []),
      ],
    },
    {
      $set: {
        status: "failed",
        failedAt: now,
        failureCode,
        failureReason,
        ...(verifiedPaymentId ? { webhookReceivedAt: now } : {}),
      },
    },
    { returnDocument: "after" }
  );
};

const refundedPaise = (payment) => Math.max(0, Number(payment?.amount_refunded) || 0);

const isFullyRefunded = (payment, transaction) =>
  payment?.status === "refunded" || refundedPaise(payment) >= Number(transaction.amountPaise);

/**
 * Record what Razorpay says has been refunded in total. The amount only grows,
 * so events may arrive late or out of order. A partial refund stays `paid`.
 */
const applyRefund = async ({ transaction, payment }) => {
  const full = isFullyRefunded(payment, transaction);
  const amount = full ? Number(transaction.amountPaise) : refundedPaise(payment);
  const now = new Date();
  const updated = await PaymentTransaction.findOneAndUpdate(
    { _id: transaction._id, amountRefundedPaise: { $not: { $gte: amount } } },
    {
      $max: { amountRefundedPaise: amount },
      $set: {
        refundedAt: now,
        ...(full ? { status: "refunded", razorpayPaymentId: payment.id } : {}),
      },
    },
    { returnDocument: "after" }
  );
  return updated || PaymentTransaction.findById(transaction._id);
};

module.exports = {
  OPEN_STATUSES,
  SETTLED_STATUSES,
  applyRefund,
  isFullyRefunded,
  markAwaitingCapture,
  markFailed,
  refundedPaise,
};
