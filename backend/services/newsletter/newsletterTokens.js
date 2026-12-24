// Signed newsletter links (D-193). Sign-up is closed (D-207), so production only
// reads the unsubscribe links already sent. A token works for one purpose and one
// address only.
// The key is derived from AUTH_JWT_SECRET, so there is no new secret to manage;
// rotating that secret also ends older links.

const { createHmac, timingSafeEqual } = require("node:crypto");
const { getAuthSecret } = require("../../utils/authSession");

const TOKEN_PATTERN = /^([A-Za-z0-9_-]{10,800})\.([A-Za-z0-9_-]{43})$/;

const sign = (payload) => {
  const key = createHmac("sha256", getAuthSecret()).update("newsletter-token-v1").digest();
  return createHmac("sha256", key).update(payload).digest();
};

/** Makes the same token the sent emails carry. Only the tests call it now. */
const issueNewsletterToken = (purpose, email, { now = Date.now() } = {}) => {
  const payload = Buffer.from(JSON.stringify({ p: purpose, e: email, i: Math.floor(now / 1000) })).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
};

/** Returns { email, issuedAt } or null. */
const readNewsletterToken = (purpose, token) => {
  const match = typeof token === "string" ? TOKEN_PATTERN.exec(token) : null;
  if (!match) return null;
  const expected = sign(match[1]);
  const received = Buffer.from(match[2], "base64url");
  if (received.length !== expected.length || !timingSafeEqual(expected, received)) return null;
  const { p, e, i } = JSON.parse(Buffer.from(match[1], "base64url").toString("utf8"));
  if (p !== purpose) return null;
  return { email: e, issuedAt: new Date(i * 1000) };
};

module.exports = { issueNewsletterToken, readNewsletterToken };
