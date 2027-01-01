// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const { createHash, randomUUID } = require("node:crypto");
const User = require("../models/User");
const { logger } = require("../utils/logger");
const {
  classifyEmailDeliveryResult,
  classifySmtpError,
  sendWelcomeEmail,
  sendWelcomeBackEmail,
} = require("../utils/email");
const { toBoolean } = require("../config/env");
const { RECENT_GOOGLE_SECONDS } = require("../middleware/recentGoogle");
const { arePasskeysEnabled } = require("../config/passkeys");
const { scheduleBackgroundTask, waitForBackgroundTasks } = require("../utils/backgroundTasks");
const { recordActivityEvent } = require("../services/activityService");
const {
  PROFILE_SELECT,
  buildProfileUpdate,
  serializeUser,
} = require("../services/auth/userProfileService");
const {
  GoogleAccountError,
  reconcileGoogleAccount,
} = require("../services/auth/googleAccountService");
const {
  AuthNonceError,
  clearBindingCookie,
  consumeNonce,
  issueNonce,
} = require("../services/auth/authNonceService");
const { verifyGoogleCredential } = require("../services/auth/googleTokenService");
const googleOAuth = require("../services/auth/googleOAuthService");
const { redirectToLogin } = require("../utils/loginRedirect");
const { endSession } = require("../services/auth/sessionRevocationService");
const {
  AUTH_COOKIE_NAME,
  issueSessionToken,
  getSessionCookieOptions,
  getClearCookieOptions,
} = require("../utils/authSession");

const getGoogleClientId = () => String(process.env.GOOGLE_CLIENT_ID || "").trim();

const requireGoogleClientId = () => {
  const clientId = getGoogleClientId();
  if (!clientId) {
    const error = new Error("Google authentication is not configured");
    error.code = "GOOGLE_AUTH_CONFIG_MISSING";
    error.status = 503;
    throw error;
  }
  return clientId;
};

const defaultDependencies = {
  consumeNonce,
  endSession,
  exchangeCode: googleOAuth.exchangeCode,
  recordOffersConsent: (input) => recordOffersConsent(input),
  claimLoginEmailEvent: (input) => claimLoginEmailEvent(input),
  markLifecycleEmailSent: (input) => markLifecycleEmailSent(input),
  reconcileGoogleAccount,
  recordActivityEvent,
  sendWelcomeBackEmail,
  sendWelcomeEmail,
  verifyGoogleCredential,
};

let authDependencies = { ...defaultDependencies };

const normalizeText = (value, maxLength) =>
  String(value || "").trim().slice(0, maxLength);

const getLoginEmailMaxAttempts = () =>
  Math.max(1, Number.parseInt(process.env.LOGIN_EMAIL_MAX_ATTEMPTS, 10) || 3);
const getLoginEmailRetryBaseMs = () => {
  const value = Number.parseInt(process.env.LOGIN_EMAIL_RETRY_BASE_MS, 10);
  return Number.isFinite(value) ? Math.max(0, value) : 2000;
};

// The client event distinguishes explicit sign-ins; the credential digest keeps retried POSTs idempotent.
const buildLoginEventId = (credential, clientEventId = "") =>
  `google-${createHash("sha256")
    .update(`${credential}:${normalizeText(clientEventId, 80)}`)
    .digest("hex")
    .slice(0, 48)}`;

const buildAuthLifecycleMessage = (isNewUser) => ({
  type: isNewUser ? "welcome" : "welcome_back",
  isNewUser: Boolean(isNewUser),
  text: isNewUser ? "Welcome to the portfolio." : "Welcome back.",
});

const claimLoginEmailEvent = async ({ userId, loginEventId }) => {
  const eventId = normalizeText(loginEventId, 80);
  if (!userId || !eventId) return false;

  const result = await User.updateOne(
    { _id: userId, recentLoginEmailEventIds: { $ne: eventId } },
    {
      $push: {
        recentLoginEmailEventIds: {
          $each: [eventId],
          $slice: -24,
        },
      },
    }
  );
  return Number(result?.modifiedCount || 0) === 1;
};

const markLifecycleEmailSent = async ({ userId, type, providerId, loginEventId }) => {
  const now = new Date();

  if (type === "welcome") {
    await User.updateOne(
      { _id: userId },
      {
        $set: {
          lastWelcomeEmailAt: now,
          lastLoginEmailType: "welcome",
          lastLoginEmailProviderId: String(providerId || ""),
          lastLoginEmailEventId: normalizeText(loginEventId, 80),
        },
        $inc: { welcomeEmailSentCount: 1 },
      }
    );
    return;
  }

  await User.updateOne(
    { _id: userId },
    {
      $set: {
        lastWelcomeBackEmailAt: now,
        lastLoginEmailType: "welcome_back",
        lastLoginEmailProviderId: String(providerId || ""),
        lastLoginEmailEventId: normalizeText(loginEventId, 80),
      },
      $inc: { welcomeBackEmailSentCount: 1 },
    }
  );
};

// Ticking the box on /login is consent; leaving it empty changes nothing, so a
// choice made earlier in My Activity stands.
const recordOffersConsent = ({ userId }) =>
  User.updateOne(
    { _id: userId, offersOptIn: { $ne: true } },
    { $set: { offersOptIn: true, offersConsentAt: new Date() } }
  );

const delay = (milliseconds) =>
  new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });

const dispatchLifecycleEmailWithRetry = async ({ isNewUser, userSnapshot, reqLogger }) => {
  let lastResult = { sent: false, skipped: true, reason: "not_attempted" };
  const maxAttempts = getLoginEmailMaxAttempts();
  const emailType = isNewUser ? "welcome" : "welcome_back";

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let result;
    try {
      result = isNewUser
        ? await authDependencies.sendWelcomeEmail({
            user: userSnapshot,
            loginEventId: userSnapshot.loginEventId,
          })
        : await authDependencies.sendWelcomeBackEmail({
            user: userSnapshot,
            loginEventId: userSnapshot.loginEventId,
          });
    } catch (error) {
      result = { sent: false, skipped: false, reason: "delivery_error", error };
    }

    lastResult = { ...result, attempt };
    const delivery = classifyEmailDeliveryResult(result);
    const classification = result.error?.category
      ? result.error
      : delivery.outcome === "failed"
        ? { ...classifySmtpError(result.error || {}), ...delivery }
        : delivery;
    const context = {
      userId: userSnapshot._id,
      emailType,
      attempt,
      messageId: result.sent ? String(result.messageId || result.providerId || "") : undefined,
      smtpCode: delivery.outcome === "failed" ? result.error?.code : undefined,
      smtpCategory: delivery.outcome === "failed" ? classification?.category : undefined,
    };
    if (delivery.outcome === "sent") reqLogger.info({ ...context, event: "email.login.sent" }, "Login email sent");
    else if (delivery.outcome === "skipped") reqLogger.info({ ...context, event: "email.login.skipped" }, "Login email skipped");
    else reqLogger.warn({ ...context, event: "email.login.failed" }, "Login email attempt failed");

    if (delivery.outcome !== "failed" || classification?.retryable === false) return lastResult;

    if (attempt < maxAttempts) {
      await delay(getLoginEmailRetryBaseMs() * attempt);
    }
  }

  return lastResult;
};

const processLifecycleEmail = async ({ userSnapshot, isNewUser, reqLogger }) => {
  try {
    const claimed = await authDependencies.claimLoginEmailEvent({
      userId: userSnapshot._id,
      loginEventId: userSnapshot.loginEventId,
    });
    if (!claimed) return;

    const result = await dispatchLifecycleEmailWithRetry({ isNewUser, userSnapshot, reqLogger });

    if (!result.sent) {
      if (!result.skipped) {
        reqLogger.warn(
          {
            userId: userSnapshot._id,
            category: result.reason || "EMAIL_DELIVERY_FAILED",
            attempt: result.attempt,
          },
          "Authentication lifecycle email was not delivered"
        );
      }
      return;
    }

    await authDependencies.markLifecycleEmailSent({
      userId: userSnapshot._id,
      type: isNewUser ? "welcome" : "welcome_back",
      providerId: result.providerId || result.messageId,
      loginEventId: userSnapshot.loginEventId,
    });
  } catch (error) {
    reqLogger.warn(
      { userId: userSnapshot._id, category: error?.code || error?.name || "EMAIL_FAILED" },
      "Authentication lifecycle email processing failed"
    );
  }
};

const schedulePostLoginTasks = ({ user, isNewUser, loginEventId, selectBy, provider = "google", reqLogger }) => {
  const signInTitle = provider === "passkey" ? "Passkey sign-in completed" : "Google sign-in completed";
  const userSnapshot = {
    provider,
    _id: String(user._id),
    id: String(user._id),
    email: user.email,
    name: user.name,
    givenName: user.givenName,
    familyName: user.familyName,
    picture: user.picture,
    loginAt: new Date(),
    loginEventId,
  };

  reqLogger.info(
    {
      userId: String(user._id),
      emailType: isNewUser ? "welcome" : "welcome_back",
      event: "email.login.queued",
    },
    "Login email queued"
  );

  scheduleBackgroundTask({
    name: "post-login",
    context: { userId: String(user._id) },
    taskLogger: reqLogger,
    task: async () => {
      Promise.resolve(
        authDependencies.recordActivityEvent({
          eventKey: `auth:login:${loginEventId}`,
          userId: user._id,
          userEmail: user.email,
          domain: "auth",
          actionType: "login_success",
          title: isNewUser
            ? `${signInTitle} (new account)`
            : signInTitle,
          status: "success",
          metadata: {
            provider,
            isNewUser: Boolean(isNewUser),
            selectBy,
          },
        })
      ).catch((error) => {
        reqLogger.warn(
          { userId: String(user._id), category: error?.code || error?.name || "ACTIVITY_FAILED" },
          "Failed to persist login activity event"
        );
      });

      await processLifecycleEmail({ userSnapshot, isNewUser, reqLogger });
    },
  });
};

const scheduleLogoutActivity = ({ user, provider, reqLogger }) => {
  if (!user?.id) return;

  setImmediate(() => {
    Promise.resolve(
      authDependencies.recordActivityEvent({
        eventKey: `auth:logout:${randomUUID()}`,
        userId: user.id,
        userEmail: user.email,
        domain: "auth",
        actionType: "logout_success",
        title: "Signed out",
        status: "success",
        metadata: { provider },
      })
    ).catch((error) => {
      reqLogger.warn(
        { userId: user.id, category: error?.code || error?.name || "ACTIVITY_FAILED" },
        "Failed to persist logout activity event"
      );
    });
  });
};

const getFailureResponse = (error) => {
  if (error?.code === "GOOGLE_AUTH_CONFIG_MISSING" || error?.code === "AUTH_CONFIG_MISSING") {
    return { status: 503, message: "Google Sign-In is not configured on server" };
  }

  if (error instanceof GoogleAccountError) {
    return { status: error.status, message: error.message };
  }

  if (error instanceof AuthNonceError) {
    return { status: error.status, message: error.message, code: error.code };
  }

  return { status: 401, message: "Google sign-in failed. Please try again" };
};

exports.getPublicAuthConfig = async (req, res) => {
  const googleClientId = getGoogleClientId();
  return res.status(200).json({
    success: true,
    message: "Auth config fetched",
    data: {
      googleClientId,
      googleAuthEnabled: Boolean(googleClientId),
      googleOneTapEnabled:
        Boolean(googleClientId) && toBoolean(process.env.GOOGLE_ONE_TAP_ENABLED, false),
      passkeysEnabled: arePasskeysEnabled(),
    },
  });
};

exports.createGoogleNonce = (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    requireGoogleClientId();
    return res.status(200).json({
      success: true,
      message: "Sign-in request created",
      data: issueNonce(req, res),
    });
  } catch (error) {
    const failure = getFailureResponse(error);
    return res.status(failure.status).json({ success: false, message: failure.message });
  }
};

/** Gives the browser a new session and ends the one it had. */
const startSession = async ({ req, res, user, claims }) => {
  const sessionToken = issueSessionToken({ uid: String(user._id), ...claims });

  // Always a new session: an ID the browser already held is never carried over.
  const previousToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (previousToken) {
    await authDependencies.endSession(previousToken);
  }

  res.set("Cache-Control", "no-store");
  res.cookie(AUTH_COOKIE_NAME, sessionToken, getSessionCookieOptions());
};

/** Everything after Google has vouched for the visitor, shared by both sign-in flows. */
const openSession = async ({ req, res, googlePayload }) => {
  const { user, isNewUser } = await authDependencies.reconcileGoogleAccount(googlePayload);
  await startSession({ req, res, user, claims: { googleAuthAt: Date.now() / 1000 } });
  return { user, isNewUser };
};

// passkeyController.js signs people in the same way.
exports.startSession = startSession;
exports.schedulePostLoginTasks = schedulePostLoginTasks;

const logSignIn = ({ req, reqLogger, user, isNewUser }) =>
  reqLogger.info(
    {
      requestId: req.id || req.headers?.["x-request-id"],
      userId: String(user._id),
      provider: "google",
      accountStatus: isNewUser ? "new" : "returning",
    },
    "Google sign-in completed"
  );

const logRejectedSignIn = ({ req, reqLogger, error }) =>
  reqLogger.warn(
    {
      requestId: req.id || req.headers?.["x-request-id"],
      provider: "google",
      category: error?.code || error?.name || "GOOGLE_SIGN_IN_FAILED",
    },
    "Google sign-in rejected"
  );

exports.startGoogleOAuth = (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    return res.status(200).json({
      success: true,
      message: "Sign-in request created",
      data: { authorizationUrl: googleOAuth.beginOAuth(res, { offers: req.body?.offers === true }) },
    });
  } catch (error) {
    const failure = getFailureResponse(error);
    logRejectedSignIn({ req, reqLogger: req.log || logger, error });
    return res.status(failure.status).json({ success: false, message: failure.message });
  }
};

exports.finishGoogleOAuth = async (req, res) => {
  const reqLogger = req.log || logger;

  try {
    // Nothing is trusted, or cleared, until the state matches this browser's cookie.
    const attempt = googleOAuth.readAttempt(req);
    googleOAuth.clearAttemptCookie(res);

    if (req.query.error !== undefined) {
      return redirectToLogin(res, req.query.error === "access_denied" ? "cancelled" : "error");
    }
    const { code } = req.query;
    if (typeof code !== "string" || !code || code.length > 2048) {
      throw new googleOAuth.OAuthAttemptError("OAUTH_CODE_MISSING");
    }

    await googleOAuth.spendAttempt(attempt);
    const idToken = await authDependencies.exchangeCode(attempt.attempt, code);
    const googlePayload = await authDependencies.verifyGoogleCredential(idToken, requireGoogleClientId());
    googleOAuth.assertNonce(attempt.attempt, googlePayload?.nonce);
    const { user, isNewUser } = await openSession({ req, res, googlePayload });

    if (attempt.offers) {
      // Losing this must not undo the sign-in; the visitor can still opt in later.
      await Promise.resolve(authDependencies.recordOffersConsent({ userId: user._id })).catch((error) => {
        reqLogger.warn(
          { userId: String(user._id), category: error?.code || error?.name || "CONSENT_FAILED" },
          "Offers consent was not saved"
        );
      });
    }

    redirectToLogin(res, "success");
    logSignIn({ req, reqLogger, user, isNewUser });
    schedulePostLoginTasks({
      user,
      isNewUser,
      loginEventId: buildLoginEventId(attempt.attempt),
      selectBy: "login_page",
      reqLogger,
    });
    return undefined;
  } catch (error) {
    logRejectedSignIn({ req, reqLogger, error });
    return redirectToLogin(res, "error");
  }
};

exports.googleSignIn = async (req, res) => {
  const reqLogger = req.log || logger;

  try {
    const credential = String(req.body?.credential || "").trim();
    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential is required",
      });
    }

    const clientId = requireGoogleClientId();
    const googlePayload = await authDependencies.verifyGoogleCredential(credential, clientId);
    await authDependencies.consumeNonce(req, googlePayload?.nonce);
    const { user, isNewUser } = await openSession({ req, res, googlePayload });
    const loginEventId = buildLoginEventId(credential, req.body?.loginEventId);
    const selectBy = normalizeText(req.body?.selectBy, 40);

    clearBindingCookie(res);
    const response = res.status(200).json({
      success: true,
      message: "Signed in successfully",
      data: {
        user: serializeUser(user),
        authMessage: buildAuthLifecycleMessage(isNewUser),
      },
    });

    logSignIn({ req, reqLogger, user, isNewUser });
    schedulePostLoginTasks({ user, isNewUser, loginEventId, selectBy, reqLogger });
    return response;
  } catch (error) {
    const failure = getFailureResponse(error);
    logRejectedSignIn({ req, reqLogger, error });

    return res.status(failure.status).json({
      success: false,
      message: failure.message,
      ...(failure.code ? { code: failure.code } : {}),
    });
  }
};

/**
 * Google vouches again for the person already signed in, before they change their
 * passkeys (D-256). It is not a sign-in: no account is created or switched, and no
 * email is sent. The session is replaced by one that says when this happened.
 */
exports.confirmWithGoogle = async (req, res) => {
  const reqLogger = req.log || logger;
  const refuse = (status, code, message) => {
    reqLogger.info({ userId: req.authUser.id, category: code }, "Google confirmation refused");
    return res.status(status).json({ success: false, code, message });
  };
  res.set("Cache-Control", "no-store");

  let googlePayload;
  try {
    googlePayload = await authDependencies.verifyGoogleCredential(req.body.credential, requireGoogleClientId());
  } catch (error) {
    if (error?.code === "GOOGLE_AUTH_CONFIG_MISSING") {
      return refuse(503, error.code, "Google Sign-In is not configured on server");
    }
    return refuse(400, "GOOGLE_CONFIRM_FAILED", "Google could not confirm it is you. Please try again");
  }

  try {
    await authDependencies.consumeNonce(req, googlePayload?.nonce);
    const user = await User.findById(req.authUser.id).select("googleId");
    if (!user || user.googleId !== googlePayload.sub) {
      return refuse(403, "GOOGLE_ACCOUNT_MISMATCH", "That is a different Google account. Choose the one you signed in with");
    }
    await startSession({ req, res, user, claims: { googleAuthAt: Date.now() / 1000 } });
  } catch (error) {
    if (error instanceof AuthNonceError) return refuse(400, error.code, error.message);
    reqLogger.error({ err: error, userId: req.authUser.id }, "Google confirmation failed");
    return refuse(503, "GOOGLE_CONFIRM_UNAVAILABLE", "We can't confirm this right now. Please try again shortly");
  }

  clearBindingCookie(res);
  return res.status(200).json({
    success: true,
    message: "Confirmed with Google",
    data: { confirmedForSeconds: RECENT_GOOGLE_SECONDS },
  });
};

exports.getCurrentSession = async (req, res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");

  if (req.authUnavailable) {
    return res.status(503).json({ success: false, message: "Unable to check your session right now" });
  }

  return res.status(200).json({
    success: true,
    message: req.authUser ? "Session fetched successfully" : "No active session",
    data: { user: req.authUser || null },
  });
};

exports.getProfile = async (req, res) => {
  if (!req.authUser?.id) {
    return res.status(401).json({ success: false, message: "Please sign in first" });
  }

  const user = await User.findById(req.authUser.id).select(PROFILE_SELECT);
  if (!user) {
    return res.status(404).json({ success: false, message: "User profile not found" });
  }

  return res.status(200).json({
    success: true,
    message: "Profile fetched successfully",
    data: { user: serializeUser(user) },
  });
};

exports.updateProfile = async (req, res) => {
  if (!req.authUser?.id) {
    return res.status(401).json({ success: false, message: "Please sign in first" });
  }

  let profileUpdate;
  try {
    profileUpdate = buildProfileUpdate(req.body);
  } catch (error) {
    return res.status(error.status || 400).json({
      success: false,
      code: error.code,
      message: error.message,
    });
  }

  const user = await User.findByIdAndUpdate(
    req.authUser.id,
    { $set: profileUpdate },
    { returnDocument: "after", runValidators: true, fields: PROFILE_SELECT }
  );

  if (!user) {
    return res.status(404).json({ success: false, message: "User profile not found" });
  }

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: { user: serializeUser(user) },
  });
};

exports.logout = async (req, res) => {
  const reqLogger = req.log || logger;
  const authenticatedUser = req.authUser;

  // The browser is signed out either way. `revoked: false` means a copied cookie
  // could still work on another instance until the retry succeeds.
  const { pending } = await authDependencies.endSession(req.cookies?.[AUTH_COOKIE_NAME]);

  res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions());
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");

  const response = res.status(200).json({
    success: true,
    message: pending
      ? "Signed out on this device. We are still closing the session on our server"
      : "Logged out successfully",
    data: { revoked: !pending },
  });

  scheduleLogoutActivity({
    user: authenticatedUser,
    provider: req.authSession?.passkeyId ? "passkey" : "google",
    reqLogger,
  });
  return response;
};

exports._test = {
  buildUserPayload: serializeUser,
  buildLoginEventId,
  claimLoginEmailEvent,
  getFailureResponse,
  resetDependencies() {
    authDependencies = { ...defaultDependencies };
  },
  schedulePostLoginTasks,
  setDependencies(overrides) {
    authDependencies = { ...authDependencies, ...overrides };
  },
  processLifecycleEmail,
  dispatchLifecycleEmailWithRetry,
  waitForBackgroundTasks,
};
