// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const { arePasskeysEnabled } = require("../config/passkeys");
const Passkey = require("../models/Passkey");
const User = require("../models/User");
const { logger } = require("../utils/logger");
const sessionRevocation = require("../services/auth/sessionRevocationService");
const { PROFILE_SELECT, serializeUser } = require("../services/auth/userProfileService");
const {
  AUTH_COOKIE_NAME,
  verifySessionToken,
  getClearCookieOptions,
} = require("../utils/authSession");

const readSessionToken = (req) => req.cookies?.[AUTH_COOKIE_NAME] || "";

const clearSessionCookie = (res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions());
};

const setAnonymousUser = (req) => {
  req.authUser = null;
  req.authSession = null;
  return null;
};

const rejectIfRequired = (res, required, status, message) => {
  if (!required) {
    return null;
  }

  return res.status(status).json({
    success: false,
    message,
  });
};

const handleMissingToken = (req, res, required) => {
  const rejection = rejectIfRequired(res, required, 401, "Please sign in first");
  if (rejection) {
    return rejection;
  }

  return setAnonymousUser(req);
};

const handleMissingUser = (req, res, required) => {
  clearSessionCookie(res);
  const rejection = rejectIfRequired(res, required, 401, "Session is invalid. Please sign in again");
  if (rejection) {
    return rejection;
  }

  return setAnonymousUser(req);
};

const handleTokenError = (req, res, required, error) => {
  const isConfigError = error?.code === "AUTH_CONFIG_MISSING";

  if (!isConfigError) {
    clearSessionCookie(res);
  }

  if (required) {
    return res.status(isConfigError ? 503 : 401).json({
      success: false,
      message: isConfigError
        ? "Authentication service is not configured"
        : "Session expired. Please sign in again",
    });
  }

  if (!isConfigError) {
    logger.warn(
      { category: error?.name || "SESSION_VALIDATION_FAILED" },
      "Optional auth token validation failed"
    );
  }

  return setAnonymousUser(req);
};

// The token is valid but the database can't be read. That is not a sign-out, so
// the cookie stays and /me answers 503 instead of "no active session".
const handleStoreError = (req, res, required, error) => {
  logger.error({ category: error?.name || "SESSION_LOOKUP_FAILED" }, "Session lookup failed");
  const rejection = rejectIfRequired(
    res,
    required,
    503,
    "Unable to check your session right now. Please try again shortly"
  );
  if (rejection) {
    return rejection;
  }

  req.authUnavailable = true;
  return setAnonymousUser(req);
};

// A session that a passkey opened lives only as long as that passkey (D-256).
const isPasskeyGone = async ({ pid, uid }) => {
  if (!pid) return false;
  return !arePasskeysEnabled() || !(await Passkey.exists({ _id: pid, userId: uid }));
};

const attachUserFromToken = async (req, res, options = {}) => {
  const { required = false } = options;
  const token = readSessionToken(req);

  if (!token) {
    return handleMissingToken(req, res, required);
  }

  let payload;
  try {
    payload = verifySessionToken(token);
  } catch (error) {
    return handleTokenError(req, res, required, error);
  }

  try {
    const [user, revoked, passkeyGone] = await Promise.all([
      User.findById(payload.uid).select(PROFILE_SELECT),
      sessionRevocation.isSessionRevoked(payload.jti),
      isPasskeyGone(payload),
    ]);

    if (!user || revoked || passkeyGone) {
      return handleMissingUser(req, res, required);
    }

    req.authUser = serializeUser(user);
    req.authSession = { googleAuthAt: payload.gat, passkeyId: payload.pid || "" };

    return null;
  } catch (error) {
    return handleStoreError(req, res, required, error);
  }
};

exports.attachOptionalUser = async (req, res, next) => {
  const response = await attachUserFromToken(req, res, { required: false });
  if (response) {
    return;
  }
  next();
};

exports.requireAuth = async (req, res, next) => {
  const response = await attachUserFromToken(req, res, { required: true });
  if (response) {
    return;
  }
  next();
};
