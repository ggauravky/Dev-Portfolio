/**
 * Public forms must arrive through the site (api/backend.js), where Vercel BotID
 * checks them (D-200). Without this, a bot would post to this server directly and
 * skip the check. siteProxy sets req.viaSite after verifying the shared secret.
 *
 * Not enforced outside production, or while SITE_PROXY_SECRET is not set up:
 * config/env.js warns about that at startup.
 */
const requireSite = (req, res, next) => {
  const configured = String(process.env.SITE_PROXY_SECRET || "").trim().length >= 32;
  if (process.env.NODE_ENV !== "production" || !configured || req.viaSite) return next();
  return res.status(403).json({
    success: false,
    code: "SITE_ONLY",
    message: "This page is out of date. Please copy your text, reload the page and try again.",
  });
};

module.exports = { requireSite };
