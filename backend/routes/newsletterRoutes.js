// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const {
  confirmSubscription,
  subscribe,
  unsubscribe,
  getStats,
} = require("../controllers/newsletterController");
const { contactRateLimiter } = require("../middleware/rateLimiter");
const { sharedNewsletterLimit } = require("../middleware/sharedRateLimit");
const { browserMutation } = require("../middleware/browserMutation");
const { asyncHandler } = require("../utils/asyncHandler");
const { requireSite } = require("../middleware/requireSite");
const { requireAdminKey } = require("../middleware/adminAuth");

const emailValidation = [
  body("email")
    .isString()
    .withMessage("Email is required.")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address.")
    .normalizeEmail()
    .isLength({ max: 254 })
    .withMessage("Email address is too long."),
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
    });
  }
  next();
};

const guards = [contactRateLimiter, browserMutation(), sharedNewsletterLimit];
// A token replaces the address: it is signed, and names the address itself.
const emailUnlessToken = (req, res, next) =>
  req.body?.token === undefined ? next() : next("route");

router.post("/subscribe", requireSite, guards, emailValidation, validate, asyncHandler(subscribe));
router.post("/confirm", guards, asyncHandler(confirmSubscription));
router.post("/unsubscribe", guards, emailUnlessToken, emailValidation, validate, asyncHandler(unsubscribe));
router.post("/unsubscribe", asyncHandler(unsubscribe));

// Private route - require ADMIN_KEY header (x-admin-key)
router.get("/stats", requireAdminKey, getStats);

module.exports = router;
