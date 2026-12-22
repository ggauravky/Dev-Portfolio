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
} = require("../controllers/authController");
const {
  deleteProfileAvatar,
  uploadProfileAvatar,
} = require("../controllers/profileController");
const {
  authCallbackRateLimiter,
  authNonceRateLimiter,
  authRateLimiter,
  avatarUploadRateLimiter,
} = require("../middleware/rateLimiter");
const { sharedAvatarLimit, sharedSignInLimit } = require("../middleware/sharedRateLimit");
const { handleAvatarUpload } = require("../middleware/avatarUpload");
const { requireJson } = require("../middleware/requireJson");
const { attachOptionalUser, requireAuth } = require("../middleware/auth");
const { requireTrustedOrigin } = require("../config/trustedOrigins");
const {
  authProfileUpdateValidationRules,
  googleSignInValidationRules,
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

module.exports = router;
