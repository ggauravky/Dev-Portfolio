const express = require("express");
const {
  createOrder,
  createSupportOrder,
  downloadReceipt,
  getTransaction,
  handleRazorpayWebhook,
  recordPaymentFailure,
  verifyPayment,
} = require("../controllers/paymentController");
const { requireAuth } = require("../middleware/auth");
const {
  paymentOrderRateLimiter,
  paymentReadRateLimiter,
  paymentVerificationRateLimiter,
  paymentWebhookRateLimiter,
} = require("../middleware/rateLimiter");
const {
  paymentFailureValidationRules,
  paymentOrderValidationRules,
  supportOrderValidationRules,
  paymentTransactionParamValidationRules,
  paymentVerificationValidationRules,
  validate,
} = require("../middleware/validator");

const { sharedPaymentOrderLimit } = require("../middleware/sharedRateLimit");
const { browserMutation } = require("../middleware/browserMutation");

const router = express.Router();

// Server-to-server: trusted by its signature, so it has no Origin check.
router.post("/webhook/razorpay", paymentWebhookRateLimiter, handleRazorpayWebhook);
router.post("/create-order", paymentOrderRateLimiter, browserMutation(), requireAuth, sharedPaymentOrderLimit, paymentOrderValidationRules, validate, createOrder);
router.post("/create-support-order", paymentOrderRateLimiter, browserMutation(), requireAuth, sharedPaymentOrderLimit, supportOrderValidationRules, validate, createSupportOrder);
router.post("/verify", paymentVerificationRateLimiter, browserMutation(), requireAuth, paymentVerificationValidationRules, validate, verifyPayment);
router.post("/failure", paymentVerificationRateLimiter, browserMutation(), requireAuth, paymentFailureValidationRules, validate, recordPaymentFailure);
router.get("/transaction/:transactionId", paymentReadRateLimiter, requireAuth, paymentTransactionParamValidationRules, validate, getTransaction);
router.get("/:transactionId/receipt", paymentReadRateLimiter, requireAuth, paymentTransactionParamValidationRules, validate, downloadReceipt);

module.exports = router;
