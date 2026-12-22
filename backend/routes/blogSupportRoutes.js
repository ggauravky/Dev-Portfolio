// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const express = require("express");
const {
  getSupportStatus,
  getSupportCounts,
  supportBlogPost,
  getMySupports,
} = require("../controllers/blogSupportController");
const { requireAuth, attachOptionalUser } = require("../middleware/auth");
const { blogSupportRateLimiter } = require("../middleware/rateLimiter");
const {
  blogSupportValidationRules,
  blogSupportStatusValidationRules,
  validate,
} = require("../middleware/validator");
const { sharedSupportLimit } = require("../middleware/sharedRateLimit");
const { browserMutation } = require("../middleware/browserMutation");
const { asyncHandler } = require("../utils/asyncHandler");

const router = express.Router();

router.get(
  "/support-status",
  blogSupportRateLimiter,
  attachOptionalUser,
  blogSupportStatusValidationRules,
  validate,
  asyncHandler(getSupportStatus)
);
router.get("/support-counts", blogSupportRateLimiter, asyncHandler(getSupportCounts));
router.get("/my-supports", blogSupportRateLimiter, requireAuth, getMySupports);
router.post(
  "/support",
  blogSupportRateLimiter,
  // Pages loaded before D-193 still send the article text, which is ignored.
  browserMutation({ maxBytes: 512 * 1024 }),
  requireAuth,
  sharedSupportLimit,
  blogSupportValidationRules,
  validate,
  supportBlogPost
);

module.exports = router;
