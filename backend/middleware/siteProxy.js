const { createHash, timingSafeEqual } = require("node:crypto");
const { isIP } = require("node:net");

const digest = (value) => createHash("sha256").update(String(value)).digest();

/**
 * Requests from the site arrive through its Vercel function (api/backend.js), so
 * the network address is Vercel's. The function sends the visitor's address with
 * a shared secret; without the right secret the header is ignored, so nobody can
 * pick their own address to get around the rate limits (D-194).
 */
const siteProxy = (req, res, next) => {
  const expected = String(process.env.SITE_PROXY_SECRET || "").trim();
  const received = req.headers["x-site-proxy-secret"];
  const clientIp = String(req.headers["x-site-client-ip"] || "").trim();
  delete req.headers["x-site-proxy-secret"];
  delete req.headers["x-site-client-ip"];

  if (expected.length >= 32 && received && isIP(clientIp) && timingSafeEqual(digest(received), digest(expected))) {
    Object.defineProperty(req, "ip", { value: clientIp, configurable: true });
    req.viaSite = true;
  }
  next();
};

module.exports = { siteProxy };
