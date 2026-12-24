// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const Newsletter = require("../models/Newsletter");
const { logger } = require("../utils/logger");
const { readNewsletterToken } = require("../services/newsletter/newsletterTokens");

// The newsletter is closed to new sign-ups (D-207). Saved subscribers are kept,
// and the unsubscribe links in emails already sent keep working.

const INVALID_LINK = "This unsubscribe link is not valid.";

// @desc    Unsubscribe with the emailed token
// @route   POST /api/newsletter/unsubscribe
// @access  Whoever holds the link
exports.unsubscribe = async (req, res) => {
  const claim = readNewsletterToken("unsubscribe", req.body?.token);
  if (!claim) return res.status(400).json({ success: false, message: INVALID_LINK });
  await Newsletter.updateOne(
    { email: claim.email, subscribed: true },
    { $set: { subscribed: false, unsubscribedAt: new Date() } }
  );
  return res.status(200).json({ success: true, message: "You're unsubscribed. No more posts will be sent." });
};

// @desc    Get newsletter stats
// @route   GET /api/newsletter/stats
// @access  Private (ADMIN_KEY)
exports.getStats = async (req, res) => {
  const reqLogger = req.log || logger;
  try {
    const totalSubscribers = await Newsletter.countDocuments({
      subscribed: true,
    });
    const totalUnsubscribed = await Newsletter.countDocuments({
      subscribed: false,
    });
    const totalEmails = await Newsletter.countDocuments();

    res.status(200).json({
      success: true,
      data: {
        totalSubscribers,
        totalUnsubscribed,
        totalEmails,
      },
    });
  } catch (error) {
    reqLogger.error({ err: error }, "Newsletter stats error");

    res.status(500).json({
      success: false,
      message: "Failed to fetch newsletter stats",
    });
  }
};
