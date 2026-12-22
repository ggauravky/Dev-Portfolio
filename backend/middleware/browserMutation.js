const { requireTrustedOrigin } = require("../config/trustedOrigins");
const { requireJson } = require("./requireJson");

/**
 * For every JSON request that changes something and comes from the site: an
 * exact trusted Origin, and a JSON body (which a cross-site form can't send).
 * Not for the Razorpay webhook, which is server-to-server and signed.
 */
const browserMutation = (options) => [requireTrustedOrigin, requireJson(options)];

module.exports = { browserMutation };
