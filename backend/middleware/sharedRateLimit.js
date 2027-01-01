const { takeSharedLimit } = require("../services/sharedLimitService");
const { networkOf } = require("../utils/clientNetwork");

const MINUTE = 60 * 1000;
const byNetwork = (req) => `network:${networkOf(req.ip)}`;
const byUser = (req) => `user:${req.authUser?.id || networkOf(req.ip)}`;

const sharedRateLimit = ({ name, windowMs, limit, subject = byNetwork }) => async (req, res, next) => {
  const result = await takeSharedLimit({ name, subject: subject(req), windowMs, limit });
  if (result.allowed) return next();
  res.setHeader("Retry-After", String(result.retryAfterSeconds));
  return res.status(429).json({
    success: false,
    error: "Too Many Requests",
    message: "Too many requests. Please try again later.",
    retryAfterMs: result.retryAfterSeconds * 1000,
  });
};

// Per-network limits are loose on purpose: a campus can share one address.
module.exports = {
  sharedRateLimit,
  sharedNewsletterLimit: sharedRateLimit({ name: "newsletter", windowMs: 60 * MINUTE, limit: 20 }),
  sharedSignInLimit: sharedRateLimit({ name: "sign-in", windowMs: 10 * MINUTE, limit: 100 }),
  sharedPasskeySaveLimit: sharedRateLimit({ name: "passkey-save", windowMs: 60 * MINUTE, limit: 30, subject: byUser }),
  sharedPaymentOrderLimit: sharedRateLimit({ name: "payment-order", windowMs: 60 * MINUTE, limit: 30, subject: byUser }),
  sharedSupportLimit: sharedRateLimit({ name: "blog-support", windowMs: 60 * MINUTE, limit: 60, subject: byUser }),
  sharedAvatarLimit: sharedRateLimit({ name: "avatar", windowMs: 60 * MINUTE, limit: 10, subject: byUser }),
};
