// Repairs what a missed webhook or a crash left behind (D-191): captured
// payments still shown as unpaid, bookings that were never written, and refunds
// made in the Razorpay dashboard. Read-only unless `apply` is true.
// Run by hand: node scripts/reconcilePayments.js [--apply]

const PaymentTransaction = require("../../models/PaymentTransaction");
const PaymentWebhookEvent = require("../../models/PaymentWebhookEvent");
const { assertPaymentMatchesTransaction, fetchCapturedPaymentForOrder, fetchGatewayPayment } = require("./razorpayGateway");
const { finalizeSuccessfulPayment } = require("./paymentFinalizationService");
const { applyRefund, isFullyRefunded, refundedPaise } = require("./paymentState");

const reconcilePayments = async ({ apply = false, minAgeMinutes = 15, sinceDays = 30, limit = 200 } = {}) => {
  const report = { applied: apply, checked: 0, captured: 0, repaired: 0, refunded: 0, errors: [], stuckWebhooks: 0 };
  const transactions = await PaymentTransaction.find({
    status: { $in: ["pending", "authorized", "failed", "paid"] },
    razorpayOrderId: { $gt: "" },
    createdAt: { $gte: new Date(Date.now() - sinceDays * 86400000) },
    updatedAt: { $lte: new Date(Date.now() - minAgeMinutes * 60000) },
  }).sort({ createdAt: -1 }).limit(limit);

  for (const transaction of transactions) {
    report.checked += 1;
    try {
      const wasPaid = transaction.status === "paid";
      const payment = wasPaid
        ? await fetchGatewayPayment(transaction.razorpayPaymentId)
        : await fetchCapturedPaymentForOrder(transaction.razorpayOrderId);
      if (!payment) continue; // Abandoned or failed checkout: nothing was captured.
      assertPaymentMatchesTransaction(payment, transaction);

      const missingBooking = wasPaid && transaction.flowType === "service" && !transaction.bookingId;
      const newRefund = refundedPaise(payment) > Number(transaction.amountRefundedPaise || 0);
      if (!wasPaid) report.captured += 1;
      if (missingBooking) report.repaired += 1;
      if (newRefund) report.refunded += 1;
      if (!apply) continue;

      if ((!wasPaid || missingBooking) && !isFullyRefunded(payment, transaction)) {
        await finalizeSuccessfulPayment({ transaction, payment, source: "reconciliation" });
      }
      if (newRefund) await applyRefund({ transaction, payment });
    } catch (error) {
      report.errors.push({ transactionId: String(transaction._id), code: String(error?.code || error?.name || "ERROR") });
    }
  }

  report.stuckWebhooks = await PaymentWebhookEvent.countDocuments({ status: { $in: ["failed", "processing"] } });
  return report;
};

module.exports = { reconcilePayments };
