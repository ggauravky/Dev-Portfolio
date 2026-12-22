// Older activity records can lack a userId. They are never matched by email
// (D-191): an address can move to another person. An owner is assigned only from
// the payment or booking the record names; everything else stays hidden.

const mongoose = require("mongoose");
const ActivityEvent = require("../models/ActivityEvent");
const Booking = require("../models/Booking");
const PaymentTransaction = require("../models/PaymentTransaction");

const findOwner = async (event) => {
  if (mongoose.isValidObjectId(event.transactionId)) {
    const transaction = await PaymentTransaction.findById(event.transactionId).select("userId").lean();
    if (transaction?.userId) return transaction.userId;
  }
  if (!event.orderId) return null;
  const transaction = await PaymentTransaction.findOne({ razorpayOrderId: event.orderId }).select("userId").lean();
  if (transaction?.userId) return transaction.userId;
  const booking = await Booking.findOne({ orderId: event.orderId }).select("userId").lean();
  return booking?.userId || null;
};

const backfillActivityOwners = async ({ apply = false } = {}) => {
  const report = { applied: apply, withoutOwner: 0, provable: 0, leftHidden: 0 };
  for await (const event of ActivityEvent.find({ userId: null }).select("transactionId orderId").lean().cursor()) {
    report.withoutOwner += 1;
    const userId = await findOwner(event);
    if (!userId) { report.leftHidden += 1; continue; }
    report.provable += 1;
    if (apply) await ActivityEvent.updateOne({ _id: event._id, userId: null }, { $set: { userId } });
  }
  return report;
};

module.exports = { backfillActivityOwners };
