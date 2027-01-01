// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const express = require("express");
const {
  createGoogleNonce,
  getPublicAuthConfig,
  googleSignIn,
  startGoogleOAuth,
  finishGoogleOAuth,
  getCurrentSession,
  getProfile,
  updateProfile,
  logout,
  confirmWithGoogle,
} = require("../controllers/authController");
const {
  beginPasskeySignIn,
  beginSavingPasskey,
  finishPasskeySignIn,
  finishSavingPasskey,
  getPasskeys,
  removePasskey,
  renamePasskey,
  requirePasskeysEnabled,
} = require("../controllers/passkeyController");
const {
  deleteProfileAvatar,
  uploadProfileAvatar,
} = require("../controllers/profileController");
const {
  authCallbackRateLimiter,
  authNonceRateLimiter,
  authRateLimiter,
  avatarUploadRateLimiter,
  passkeyLoginRateLimiter,
  passkeyManageRateLimiter,
  passkeyOptionsRateLimiter,
} = require("../middleware/rateLimiter");
const { sharedAvatarLimit, sharedPasskeySaveLimit, sharedSignInLimit } = require("../middleware/sharedRateLimit");
const { handleAvatarUpload } = require("../middleware/avatarUpload");
const { requireJson } = require("../middleware/requireJson");
const { attachOptionalUser, requireAuth } = require("../middleware/auth");
const { browserMutation } = require("../middleware/browserMutation");
const { requireRecentGoogle } = require("../middleware/recentGoogle");
const { requireTrustedOrigin } = require("../config/trustedOrigins");
const {
  authProfileUpdateValidationRules,
  googleSignInValidationRules,
  passkeyRemoveRules,
  passkeyRenameRules,
  passkeySaveRules,
  passkeySignInRules,
  validate,
} = require("../middleware/validator");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get("/config", authRateLimiter, getPublicAuthConfig);
router.post("/google/nonce", authNonceRateLimiter, requireTrustedOrigin, requireJson(), createGoogleNonce);
router.post(
  "/google",
  authRateLimiter,
  requireTrustedOrigin,
  requireJson(),
  sharedSignInLimit,
  googleSignInValidationRules,
  validate,
  googleSignIn
);
// The /login page (D-194). `start` answers with Google's URL; Google sends the
// browser back to `callback`, which only ever redirects to /login.
router.post(
  "/google/start",
  authRateLimiter,
  requireTrustedOrigin,
  requireJson(),
  sharedSignInLimit,
  startGoogleOAuth
);
router.get("/google/callback", authCallbackRateLimiter, finishGoogleOAuth);
router.get("/me", attachOptionalUser, getCurrentSession);
router.get("/profile", authRateLimiter, requireAuth, asyncHandler(getProfile));
router.patch(
  "/profile",
  authRateLimiter,
  requireTrustedOrigin,
  requireJson(),
  requireAuth,
  authProfileUpdateValidationRules,
  validate,
  asyncHandler(updateProfile)
);
router.post(
  "/profile/avatar",
  requireTrustedOrigin,
  requireAuth,
  avatarUploadRateLimiter,
  sharedAvatarLimit,
  handleAvatarUpload,
  asyncHandler(uploadProfileAvatar)
);
router.delete(
  "/profile/avatar",
  requireTrustedOrigin,
  requireAuth,
  avatarUploadRateLimiter,
  asyncHandler(deleteProfileAvatar)
);
router.post("/logout", authRateLimiter, requireTrustedOrigin, requireJson(), attachOptionalUser, logout);

// Passkeys (D-256). Signing in needs no account; everything else needs a session, and
// every change needs a Google confirmation from the last ten minutes.
router.use("/passkeys", requirePasskeysEnabled);
router.post("/passkeys/login/options", passkeyOptionsRateLimiter, browserMutation(), asyncHandler(beginPasskeySignIn));
router.post(
  "/passkeys/login/verify",
  passkeyLoginRateLimiter,
  browserMutation(),
  sharedSignInLimit,
  passkeySignInRules,
  validate,
  asyncHandler(finishPasskeySignIn)
);
router.get("/passkeys", passkeyManageRateLimiter, requireAuth, asyncHandler(getPasskeys));

const passkeyChange = [passkeyManageRateLimiter, browserMutation(), requireAuth, requireRecentGoogle];
router.post("/passkeys/register/options", passkeyChange, asyncHandler(beginSavingPasskey));
router.post(
  "/passkeys/register/verify",
  passkeyChange,
  sharedPasskeySaveLimit,
  passkeySaveRules,
  validate,
  asyncHandler(finishSavingPasskey)
);
router.patch("/passkeys/:id", passkeyChange, passkeyRenameRules, validate, asyncHandler(renamePasskey));
router.delete("/passkeys/:id", passkeyChange, passkeyRemoveRules, validate, asyncHandler(removePasskey));
router.post(
  "/google/confirm",
  passkeyManageRateLimiter,
  browserMutation(),
  requirePasskeysEnabled,
  requireAuth,
  googleSignInValidationRules,
  validate,
  asyncHandler(confirmWithGoogle)
);

module.exports = router;
