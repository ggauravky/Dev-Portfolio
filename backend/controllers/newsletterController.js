// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const Newsletter = require("../models/Newsletter");
const { logger } = require("../utils/logger");
const emailService = require("../utils/email");
const { scheduleBackgroundTask } = require("../utils/backgroundTasks");
const { takeSharedLimit } = require("../services/sharedLimitService");
const { upsertOnce } = require("../utils/upsertOnce");
const { buildNewsletterLink, readNewsletterToken } = require("../services/newsletter/newsletterTokens");

// Only the owner of an address can change its subscription (D-193): both ways go
// through a signed link sent to it. The answers never say whether an address is
// on the list, and all database and email work happens after the answer, so its
// timing doesn't say so either.

const DAY = 24 * 60 * 60 * 1000;
const EMAILS_PER_RECIPIENT = 3;
const EMAILS_PER_DAY = 100; // Leaves most of the free email quota to receipts.

const SUBSCRIBE_REPLY = "Check your inbox. If this address isn't subscribed yet, a confirmation link is on its way.";
const UNSUBSCRIBE_REPLY = "If this address is subscribed, an unsubscribe link is on its way.";
const INVALID_LINK = "This link is invalid or has expired. Please request a new one.";

const emailUnavailable = (res) =>
  res.status(503).json({ success: false, message: "The newsletter is temporarily unavailable. Please try again later." });

const mayEmail = async (email) => {
  const recipient = await takeSharedLimit({ name: "newsletter-to", subject: email, windowMs: DAY, limit: EMAILS_PER_RECIPIENT });
  if (!recipient.allowed) return false;
  return (await takeSharedLimit({ name: "newsletter-all", subject: "all", windowMs: DAY, limit: EMAILS_PER_DAY })).allowed;
};

const scheduleLinkEmail = ({ email, purpose, reqLogger }) =>
  scheduleBackgroundTask({
    name: `newsletter-${purpose}`,
    taskLogger: reqLogger,
    task: async () => {
      const isSubscribed = Boolean(await Newsletter.exists({ email, subscribed: true }));
      if (isSubscribed !== (purpose === "unsubscribe") || !(await mayEmail(email))) return;
      const result = await emailService.sendNewsletterLinkEmail({ email, purpose, url: buildNewsletterLink(purpose, email) });
      if (!result.sent) reqLogger.warn({ purpose, reason: result.reason }, "Newsletter link email was not delivered");
    },
  });

// @desc    Ask to subscribe: emails a confirmation link
// @route   POST /api/newsletter/subscribe
// @access  Public
exports.subscribe = async (req, res) => {
  if (!emailService.isEmailConfigured()) return emailUnavailable(res);
  scheduleLinkEmail({ email: req.body.email, purpose: "confirm", reqLogger: req.log || logger });
  return res.status(200).json({ success: true, message: SUBSCRIBE_REPLY });
};

// @desc    Confirm a subscription with the emailed token
// @route   POST /api/newsletter/confirm
// @access  Whoever holds the link
exports.confirmSubscription = async (req, res) => {
  const claim = readNewsletterToken("confirm", req.body?.token);
  if (!claim) return res.status(400).json({ success: false, message: INVALID_LINK });

  const { email, issuedAt } = claim;
  const current = await Newsletter.findOne({ email });
  // A link from before the last unsubscribe must not undo it.
  if (current?.unsubscribedAt && !current.subscribed && current.unsubscribedAt > issuedAt) {
    return res.status(400).json({ success: false, message: INVALID_LINK });
  }

  const now = new Date();
  const previous = await upsertOnce(() => Newsletter.findOneAndUpdate(
    { email },
    {
      $set: { subscribed: true, unsubscribedAt: null, confirmedAt: now },
      $setOnInsert: {
        subscribedAt: now,
        ipAddress: String(req.ip || "unknown").slice(0, 80),
        userAgent: String(req.headers["user-agent"] || "unknown").slice(0, 300),
      },
    },
    { upsert: true, returnDocument: "before" }
  ));

  if (!previous?.subscribed) {
    const reqLogger = req.log || logger;
    scheduleBackgroundTask({
      name: "newsletter-welcome",
      taskLogger: reqLogger,
      task: () => emailService.sendNewsletterThankYouEmail({ email, unsubscribeUrl: buildNewsletterLink("unsubscribe", email) }),
    });
  }
  return res.status(200).json({ success: true, message: "You're subscribed. New posts will reach your inbox." });
};

// @desc    Unsubscribe with the emailed token, or ask for that link by email
// @route   POST /api/newsletter/unsubscribe
// @access  Public
exports.unsubscribe = async (req, res) => {
  if (req.body?.token === undefined) {
    if (!emailService.isEmailConfigured()) return emailUnavailable(res);
    scheduleLinkEmail({ email: req.body.email, purpose: "unsubscribe", reqLogger: req.log || logger });
    return res.status(200).json({ success: true, message: UNSUBSCRIBE_REPLY });
  }

  const claim = readNewsletterToken("unsubscribe", req.body.token);
  if (!claim) return res.status(400).json({ success: false, message: INVALID_LINK });
  await Newsletter.updateOne(
    { email: claim.email, subscribed: true },
    { $set: { subscribed: false, unsubscribedAt: new Date() } }
  );
  return res.status(200).json({ success: true, message: "You're unsubscribed. No more posts will be sent." });
};

// @desc    Get newsletter stats
// @route   GET /api/newsletter/stats
// @access  Public (or you can make it private)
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
