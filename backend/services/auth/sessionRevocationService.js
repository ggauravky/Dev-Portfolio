// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

const SpentAuthToken = require("../../models/SpentAuthToken");
const { verifySessionToken } = require("../../utils/authSession");
const { logger } = require("../../utils/logger");

// Session JWTs are stateless, so signing out also records the token's jti.
// Without this, a copied cookie would keep working until it expired.

const revokeSessionToken = async (token, { Model = SpentAuthToken } = {}) => {
  let payload;
  try {
    payload = verifySessionToken(token);
  } catch {
    return false; // Missing, forged or expired: there is nothing left to revoke.
  }

  try {
    await Model.create({
      _id: `session:${payload.jti}`,
      expiresAt: new Date(payload.exp * 1000 + 60 * 1000),
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }
  return true;
};

// Sessions this process was asked to end but couldn't record yet. They are refused
// here at once, and the write is retried until MongoDB takes it.
const pendingRevocations = new Set();
const ATTEMPT_TIMEOUT_MS = 2500;
const RETRY_DELAYS_MS = [5 * 1000, 30 * 1000, 2 * 60 * 1000, 10 * 60 * 1000, 30 * 60 * 1000];

const withTimeout = (promise, timeoutMs) => {
  let timer;
  const timeout = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error("Timed out"), { name: "REVOKE_TIMEOUT" })), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
};

/**
 * End a session and say whether that is recorded. { pending: true } means only
 * this process knows so far. Never rejects.
 */
const endSession = async (
  token,
  { Model = SpentAuthToken, attemptTimeoutMs = ATTEMPT_TIMEOUT_MS, retryDelaysMs = RETRY_DELAYS_MS } = {}
) => {
  let jti;
  try {
    ({ jti } = verifySessionToken(token));
  } catch {
    return { pending: false };
  }

  pendingRevocations.add(jti);
  const attempt = async () => {
    await withTimeout(revokeSessionToken(token, { Model }), attemptTimeoutMs);
    pendingRevocations.delete(jti);
  };
  const retryLater = ([delay, ...rest]) => {
    if (delay === undefined) {
      logger.error({ event: "session.revoke_abandoned" }, "Session revocation could not be recorded");
      return;
    }
    setTimeout(() => attempt().catch(() => retryLater(rest)), delay).unref();
  };

  try {
    await attempt();
    return { pending: false };
  } catch (error) {
    logger.warn({ category: error?.code || error?.name }, "Session revocation is not recorded yet; retrying");
    retryLater(retryDelaysMs);
    return { pending: true };
  }
};

const isSessionRevoked = async (jti, { Model = SpentAuthToken } = {}) =>
  pendingRevocations.has(jti) || Boolean(await Model.exists({ _id: `session:${jti}` }));

module.exports = { endSession, isSessionRevoked, revokeSessionToken };
