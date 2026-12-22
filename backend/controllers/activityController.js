const { logger } = require("../utils/logger");
const { listUserActivity } = require("../services/activityService");

const normalizeText = (value, maxLength = 200) =>
  String(value || "")
    .trim()
    .slice(0, maxLength);

const PUBLIC_METADATA = ["flow", "isNewUser", "provider", "receiptNumber", "serviceSlug"];

const toPublicMetadata = (metadata) =>
  Object.fromEntries(
    PUBLIC_METADATA.filter((key) => ["string", "number", "boolean"].includes(typeof metadata?.[key]))
      .map((key) => [key, metadata[key]])
  );

const toTimelineItem = (event) => ({
  id: String(event._id),
  domain: normalizeText(event.domain, 40) || "activity",
  actionType: normalizeText(event.actionType, 80),
  title: normalizeText(event.title, 160),
  status: normalizeText(event.status, 20) || "info",
  amount: Number.isFinite(Number(event.amount)) ? Number(event.amount) : null,
  currency: normalizeText(event.currency, 10) || "INR",
  timestamp: event.createdAt || event.updatedAt,
  transactionId:
    normalizeText(event.transactionId, 120) ||
    normalizeText(event.paymentId, 120) ||
    normalizeText(event.orderId, 120),
  orderId: normalizeText(event.orderId, 120),
  paymentId: normalizeText(event.paymentId, 120),
  flow: normalizeText(event.receiptKind, 20),
  metadata: toPublicMetadata(event.metadata),
});

exports.getMyActivity = async (req, res) => {
  const reqLogger = req.log || logger;
  const authUser = req.authUser;

  if (!authUser?.id) {
    return res.status(401).json({
      success: false,
      message: "Please sign in first",
    });
  }

  try {
    const events = await listUserActivity({
      userId: authUser.id,
      limit: req.query?.limit,
      cursorCreatedAt: req.query?.cursor,
    });

    const items = events.map(toTimelineItem);

    return res.status(200).json({
      success: true,
      message: "Activity timeline fetched successfully",
      data: {
        items,
        nextCursor: items.length ? new Date(items[items.length - 1].timestamp).toISOString() : "",
      },
    });
  } catch (error) {
    if (error?.status === 400) return res.status(400).json({ success: false, message: error.message });
    reqLogger.error({ err: error, userId: authUser.id }, "Failed to fetch activity timeline");
    return res.status(500).json({
      success: false,
      message: "Unable to load your activity right now",
    });
  }
};
