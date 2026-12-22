// Limits that survive a restart and are shared by every instance (D-192).
// They sit behind the in-memory limiters, which stay as the cheap first check.
// Fixed windows; each request is one atomic $inc, so parallel ones can't slip by.

const { createHmac } = require("node:crypto");
const mongoose = require("mongoose");
const RateLimitCounter = require("../models/RateLimitCounter");
const { getAuthSecret } = require("../utils/authSession");
const { upsertOnce } = require("../utils/upsertOnce");
const { logger } = require("../utils/logger");

const hashSubject = (subject) =>
  createHmac("sha256", getAuthSecret()).update(`rate-limit|${subject}`).digest("base64url").slice(0, 32);

/**
 * Count one use. Returns { allowed, retryAfterSeconds }.
 * If MongoDB can't answer, the request is allowed: every route using this also
 * needs MongoDB for its own work, and the in-memory limits still apply.
 */
const takeSharedLimit = async ({ name, subject, windowMs, limit, now = Date.now() }) => {
  if (mongoose.connection.readyState !== 1) return { allowed: true, shared: false };
  const window = Math.floor(now / windowMs);
  const endsAt = (window + 1) * windowMs;
  try {
    const counter = await upsertOnce(() =>
      RateLimitCounter.findOneAndUpdate(
        { _id: `${name}:${window}:${hashSubject(subject)}` },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(endsAt + 60 * 1000) } },
        { upsert: true, returnDocument: "after", maxTimeMS: 2000 }
      ).lean()
    );
    return {
      allowed: counter.count <= limit,
      shared: true,
      retryAfterSeconds: Math.max(1, Math.ceil((endsAt - now) / 1000)),
    };
  } catch (error) {
    logger.warn({ limit: name, category: error?.code || error?.name }, "Shared rate limit unavailable");
    return { allowed: true, shared: false };
  }
};

module.exports = { takeSharedLimit };
