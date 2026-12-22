// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Google sign-in nonces (D-190).
//
// A nonce is `<random>.<expiry>.<hmac>`. The HMAC covers a random secret held in
// an HttpOnly cookie, so a nonce only works in the browser that asked for it, and
// issuing one writes nothing to the database. Google signs the nonce into the ID
// token; using it records its hash in SpentAuthToken, so it works exactly once.

const { createHash, createHmac, randomBytes, timingSafeEqual } = require("node:crypto");
const SpentAuthToken = require("../../models/SpentAuthToken");
const { getAuthSecret, getSessionCookieOptions } = require("../../utils/authSession");

const NONCE_TTL_SECONDS = 10 * 60;
const BINDING_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const NONCE_PATTERN = /^([A-Za-z0-9_-]{32})\.([0-9a-z]{1,12})\.([A-Za-z0-9_-]{43})$/;

class AuthNonceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AuthNonceError";
    this.code = code;
    this.status = 401;
  }
}

const getBindingCookieOptions = () => {
  const { httpOnly, secure, sameSite, path } = getSessionCookieOptions();
  return {
    httpOnly,
    secure,
    sameSite,
    path,
    // Frontend and API are on different sites in production. A partitioned
    // cookie still works where plain third-party cookies are blocked.
    ...(secure && sameSite === "none" ? { partitioned: true } : {}),
  };
};

// __Host- stops another host from planting this cookie; it requires Secure.
const getBindingCookieName = () =>
  getBindingCookieOptions().secure ? "__Host-portfolio_auth" : "portfolio_auth";

const readBinding = (req) => {
  const value = req.cookies?.[getBindingCookieName()];
  return typeof value === "string" && BINDING_PATTERN.test(value) ? value : "";
};

const signNonce = (random, expiry, binding) =>
  createHmac("sha256", getAuthSecret())
    .update(`google-nonce-v1|${random}|${expiry}|${binding}`)
    .digest("base64url");

const issueNonce = (req, res, { now = Date.now() } = {}) => {
  // Reusing the browser's binding keeps sign-in working in several tabs at once.
  const binding = readBinding(req) || randomBytes(32).toString("base64url");
  const random = randomBytes(24).toString("base64url");
  const expiry = (Math.floor(now / 1000) + NONCE_TTL_SECONDS).toString(36);

  const nonce = `${random}.${expiry}.${signNonce(random, expiry, binding)}`;
  res.cookie(getBindingCookieName(), binding, {
    ...getBindingCookieOptions(),
    maxAge: NONCE_TTL_SECONDS * 1000,
  });
  return { nonce, expiresInSeconds: NONCE_TTL_SECONDS };
};

const consumeNonce = async (req, nonce, { now = Date.now(), Model = SpentAuthToken } = {}) => {
  const match = typeof nonce === "string" ? NONCE_PATTERN.exec(nonce) : null;
  if (!match) {
    throw new AuthNonceError("AUTH_NONCE_INVALID", "This sign-in request is not valid. Please try again");
  }

  const binding = readBinding(req);
  if (!binding) {
    throw new AuthNonceError(
      "AUTH_COOKIE_MISSING",
      "Sign-in needs a cookie your browser did not send. Allow cookies for this site, then try again"
    );
  }

  const [, random, expiry, signature] = match;
  const expected = Buffer.from(signNonce(random, expiry, binding));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new AuthNonceError("AUTH_NONCE_INVALID", "This sign-in request is not valid. Please try again");
  }

  const expiresAtMs = Number.parseInt(expiry, 36) * 1000;
  if (!(expiresAtMs > now)) {
    throw new AuthNonceError("AUTH_NONCE_EXPIRED", "This sign-in request expired. Please try again");
  }

  try {
    await Model.create({
      _id: `nonce:${createHash("sha256").update(nonce).digest("hex")}`,
      // Kept a little past expiry, so TTL cleanup can never reopen a live nonce.
      expiresAt: new Date(expiresAtMs + 60 * 1000),
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new AuthNonceError("AUTH_NONCE_REPLAYED", "This sign-in request was already used. Please try again");
    }
    throw error;
  }
};

const clearBindingCookie = (res) => {
  res.clearCookie(getBindingCookieName(), getBindingCookieOptions());
};

module.exports = {
  AuthNonceError,
  NONCE_TTL_SECONDS,
  clearBindingCookie,
  consumeNonce,
  getBindingCookieName,
  getBindingCookieOptions,
  issueNonce,
};
