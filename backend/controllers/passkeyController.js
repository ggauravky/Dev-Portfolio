// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

const { createHash, randomUUID } = require("node:crypto");
const { arePasskeysEnabled } = require("../config/passkeys");
const { googleFreshUntil } = require("../middleware/recentGoogle");
const { MAX_PASSKEYS_PER_USER } = require("../models/Passkey");
const { recordActivityEvent } = require("../services/activityService");
const { PasskeyChallengeError } = require("../services/auth/passkeyChallengeService");
const passkeys = require("../services/auth/passkeyService");
const { serializeUser } = require("../services/auth/userProfileService");
const { logger } = require("../utils/logger");
const { schedulePostLoginTasks, startSession } = require("./authController");

const requirePasskeysEnabled = (req, res, next) => {
  if (arePasskeysEnabled()) return next();
  return res.status(404).json({ success: false, code: "PASSKEYS_OFF", message: "Passkeys are not available right now" });
};

const send = (res, status, message, data) => res.status(status).json({ success: true, message, data });

/**
 * A refused passkey keeps its own status; anything else means the database or the
 * server failed, which is a 503 and never a sign-out.
 */
const handle = (action, run) => async (req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    return await run(req, res);
  } catch (error) {
    const known = error instanceof passkeys.PasskeyError || error instanceof PasskeyChallengeError;
    const details = { action, userId: req.authUser?.id, category: error?.reason || error?.code || error?.name };
    if (known) (req.log || logger).info(details, "Passkey request refused");
    else (req.log || logger).error({ ...details, err: error }, "Passkey request failed");
    if (known) {
      return res.status(error.status).json({ success: false, code: error.code, message: error.message });
    }
    return res.status(503).json({
      success: false,
      code: "PASSKEY_UNAVAILABLE",
      message: "Passkeys aren't working right now. Please try again shortly",
    });
  }
};

const recordChange = (req, actionType, title) => {
  const { id: userId, email: userEmail } = req.authUser;
  Promise.resolve(
    recordActivityEvent({
      eventKey: `auth:passkey:${randomUUID()}`, userId, userEmail, domain: "auth", actionType, title, status: "success",
    })
  ).catch((error) => {
    (req.log || logger).warn({ userId, category: error?.code || error?.name }, "Failed to persist passkey activity event");
  });
};

exports.requirePasskeysEnabled = requirePasskeysEnabled;

exports.beginPasskeySignIn = handle("login_options", async (req, res) =>
  send(res, 200, "Passkey request created", await passkeys.beginSignIn(req, res)));

exports.finishPasskeySignIn = handle("login", async (req, res) => {
  const { user, passkeyId, challenge } = await passkeys.finishSignIn(req, req.body.credential);
  await startSession({ req, res, user, claims: { passkeyId } });

  const reqLogger = req.log || logger;
  const response = send(res, 200, "Signed in successfully", {
    user: serializeUser(user),
    authMessage: { type: "welcome_back", isNewUser: false, text: "Welcome back." },
  });
  reqLogger.info({ userId: String(user._id), provider: "passkey" }, "Passkey sign-in completed");
  schedulePostLoginTasks({
    user,
    isNewUser: false,
    loginEventId: `passkey-${createHash("sha256").update(challenge).digest("hex").slice(0, 48)}`,
    selectBy: "passkey",
    provider: "passkey",
    reqLogger,
  });
  return response;
});

exports.getPasskeys = handle("list", async (req, res) =>
  send(res, 200, "Passkeys fetched", {
    passkeys: await passkeys.listPasskeys(req.authUser.id, req.authSession.passkeyId),
    limit: MAX_PASSKEYS_PER_USER,
    // Seconds, not a time of day, so a wrong clock in the browser doesn't matter.
    confirmedForSeconds: Math.max(0, Math.floor((googleFreshUntil(req.authSession) - Date.now()) / 1000)),
  }));

exports.beginSavingPasskey = handle("register_options", async (req, res) =>
  send(res, 200, "Passkey request created", await passkeys.beginSaving(req, res)));

exports.finishSavingPasskey = handle("register", async (req, res) => {
  const passkey = await passkeys.finishSaving(req, req.body);
  recordChange(req, "passkey_added", "Passkey added");
  return send(res, 201, "Passkey saved", { passkey });
});

exports.renamePasskey = handle("rename", async (req, res) =>
  send(res, 200, "Passkey renamed", { passkey: await passkeys.renamePasskey(req.authUser.id, req.params.id, req.body.name) }));

exports.removePasskey = handle("remove", async (req, res) => {
  await passkeys.removePasskey(req.authUser.id, req.params.id);
  recordChange(req, "passkey_removed", "Passkey removed");
  return send(res, 200, "Passkey removed", { id: req.params.id });
});
