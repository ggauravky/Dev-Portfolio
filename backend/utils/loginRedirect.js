const { normalizeOrigin } = require("../config/trustedOrigins");

const STATUSES = new Set(["success", "cancelled", "error"]);

/**
 * The only place the OAuth callback can send a browser: /login on the configured
 * site. Nothing in the request can change the target.
 */
const redirectToLogin = (res, status) => {
  const safeStatus = STATUSES.has(status) ? status : "error";
  res.set("Cache-Control", "no-store");
  return res.redirect(303, `${normalizeOrigin(process.env.FRONTEND_URL)}/login?status=${safeStatus}`);
};

module.exports = { redirectToLogin };
