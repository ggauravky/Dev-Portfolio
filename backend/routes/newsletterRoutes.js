// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

const express = require("express");
const router = express.Router();
const { unsubscribe, getStats } = require("../controllers/newsletterController");
const { newsletterRateLimiter } = require("../middleware/rateLimiter");
const { sharedNewsletterLimit } = require("../middleware/sharedRateLimit");
const { browserMutation } = require("../middleware/browserMutation");
const { asyncHandler } = require("../utils/asyncHandler");
const { requireAdminKey } = require("../middleware/adminAuth");

router.post("/unsubscribe", newsletterRateLimiter, browserMutation(), sharedNewsletterLimit, asyncHandler(unsubscribe));

// Private route - require ADMIN_KEY header (x-admin-key)
router.get("/stats", requireAdminKey, getStats);

module.exports = router;
