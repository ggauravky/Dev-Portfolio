const ActivityEvent = require("../models/ActivityEvent");
const { upsertOnce } = require("../utils/upsertOnce");

const normalizeText = (value, maxLength = 200) =>
  String(value || "")
    .trim()
    .slice(0, maxLength);

const normalizeEmail = (value) => normalizeText(value, 320).toLowerCase();

const buildEventPayload = (input = {}) => {
  const transactionId = normalizeText(input.transactionId || input.paymentId, 120);

  return {
    eventKey: normalizeText(input.eventKey, 180),
    userId: input.userId || null,
    userEmail: normalizeEmail(input.userEmail),
    actionType: normalizeText(input.actionType, 80) || "event",
    domain: normalizeText(input.domain, 40) || "activity",
    title: normalizeText(input.title, 160) || "Activity event",
    description: normalizeText(input.description, 500),
    status: ["success", "pending", "failed", "info"].includes(String(input.status || "").trim())
      ? String(input.status).trim()
      : "info",
    amount: Number.isFinite(Number(input.amount)) ? Number(input.amount) : null,
    currency: normalizeText(input.currency, 10) || "INR",
    orderId: normalizeText(input.orderId, 120),
    paymentId: normalizeText(input.paymentId, 120),
    transactionId,
    metadata: input.metadata && typeof input.metadata === "object" ? input.metadata : {},
  };
};

const recordActivityEvent = async (input = {}) => {
  const payload = buildEventPayload(input);

  if (payload.eventKey) {
    return upsertOnce(() => ActivityEvent.findOneAndUpdate(
      { eventKey: payload.eventKey },
      {
        $set: payload,
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      {
        returnDocument: "after",
        upsert: true,
      }
    ));
  }

  return ActivityEvent.create(payload);
};

/** Only by the immutable account ID: an email address can move to another person. */
const listUserActivity = async ({ userId, limit = 100, cursorCreatedAt = null }) => {
  if (!userId) return [];

  const query = { userId };
  if (cursorCreatedAt) {
    const before = new Date(String(cursorCreatedAt));
    if (Number.isNaN(before.getTime())) {
      throw Object.assign(new Error("Activity cursor is invalid"), { status: 400 });
    }
    query.createdAt = { $lt: before };
  }

  const normalizedLimit = Math.max(1, Math.min(Number.parseInt(limit, 10) || 50, 200));

  return ActivityEvent.find(query)
    .sort({ createdAt: -1 })
    .limit(normalizedLimit)
    .lean();
};

module.exports = {
  recordActivityEvent,
  listUserActivity,
};
