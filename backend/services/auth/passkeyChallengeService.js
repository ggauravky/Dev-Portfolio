// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// One-time passkey challenges (D-256), built like the Google nonce (D-190).
//
// A challenge is `<random>.<expiry>.<hmac>`. The HMAC covers what it is for, who it
// is for and a secret in an HttpOnly cookie, so it works only in the browser that
// asked and only for that job. Asking for one writes nothing to the database. Using
// it records its hash in SpentAuthToken, where the unique _id lets one request win.

const { createHash, createHmac, randomBytes, timingSafeEqual } = require("node:crypto");
const SpentAuthToken = require("../../models/SpentAuthToken");
const { getAuthSecret, getSessionCookieOptions } = require("../../utils/authSession");

const CHALLENGE_TTL_SECONDS = 5 * 60;
const PURPOSES = new Set(["login", "register"]);
const BINDING_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CHALLENGE_PATTERN = /^([A-Za-z0-9_-]{43})\.([0-9a-z]{1,12})\.([A-Za-z0-9_-]{43})$/;

class PasskeyChallengeError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PasskeyChallengeError";
    this.code = code;
    this.status = 400;
  }
}

const invalid = () =>
  new PasskeyChallengeError("PASSKEY_CHALLENGE_INVALID", "This passkey request is not valid. Please try again");

const getCookieOptions = () => {
  const { httpOnly, secure, sameSite, path } = getSessionCookieOptions();
  return { httpOnly, secure, sameSite, path };
};

// __Host- stops another host from planting this cookie; it requires Secure.
const getChallengeCookieName = () =>
  getCookieOptions().secure ? "__Host-portfolio_passkey" : "portfolio_passkey";

const readBinding = (req) => {
  const value = req.cookies?.[getChallengeCookieName()];
  return typeof value === "string" && BINDING_PATTERN.test(value) ? value : "";
};

// Registering is for one user; signing in is for nobody in particular yet.
const assertUse = (purpose, userId) => {
  if (!PURPOSES.has(purpose) || (purpose === "register") !== Boolean(userId)) {
    throw new TypeError("A passkey challenge needs a known purpose, and a user only when registering");
  }
};

const sign = ({ random, expiry, purpose, userId, binding }) =>
  createHmac("sha256", getAuthSecret())
    .update(`passkey-v1|${purpose}|${userId}|${random}|${expiry}|${binding}`)
    .digest("base64url");

/** Returns the challenge as text; the browser sends it back base64url-encoded. */
const issueChallenge = (req, res, { purpose, userId = "", now = Date.now() }) => {
  assertUse(purpose, userId);
  // Reusing the browser's secret lets several tabs each hold a working challenge.
  const binding = readBinding(req) || randomBytes(32).toString("base64url");
  const random = randomBytes(32).toString("base64url");
  const expiry = (Math.floor(now / 1000) + CHALLENGE_TTL_SECONDS).toString(36);

  const challenge = `${random}.${expiry}.${sign({ random, expiry, purpose, userId, binding })}`;
  res.cookie(getChallengeCookieName(), binding, {
    ...getCookieOptions(),
    maxAge: CHALLENGE_TTL_SECONDS * 1000,
  });
  return { challenge, expiresInSeconds: CHALLENGE_TTL_SECONDS };
};

/** Spends the challenge from the browser's answer (base64url), or throws. */
const consumeChallenge = async (
  req,
  encoded,
  { purpose, userId = "", now = Date.now(), Model = SpentAuthToken }
) => {
  assertUse(purpose, userId);
  const challenge =
    typeof encoded === "string" && encoded.length <= 200 ? Buffer.from(encoded, "base64url").toString("utf8") : "";
  const match = CHALLENGE_PATTERN.exec(challenge);
  if (!match) throw invalid();

  const binding = readBinding(req);
  if (!binding) {
    // The cookie lasts as long as the challenge, so an old page ends up here too.
    throw new PasskeyChallengeError(
      "PASSKEY_COOKIE_MISSING",
      "This passkey request expired, or your browser blocked its cookie. Please try again"
    );
  }

  const [, random, expiry, signature] = match;
  const expected = Buffer.from(sign({ random, expiry, purpose, userId, binding }));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) throw invalid();

  const expiresAtMs = Number.parseInt(expiry, 36) * 1000;
  if (!(expiresAtMs > now)) {
    throw new PasskeyChallengeError("PASSKEY_CHALLENGE_EXPIRED", "This passkey request expired. Please try again");
  }

  try {
    await Model.create({
      _id: `passkey:${createHash("sha256").update(challenge).digest("hex")}`,
      // Kept a little past expiry, so TTL cleanup can never reopen a live challenge.
      expiresAt: new Date(expiresAtMs + 60 * 1000),
    });
  } catch (error) {
    if (error?.code === 11000) {
      throw new PasskeyChallengeError("PASSKEY_CHALLENGE_USED", "This passkey request was already used. Please try again");
    }
    throw error;
  }
};

module.exports = {
  CHALLENGE_TTL_SECONDS,
  PasskeyChallengeError,
  consumeChallenge,
  getChallengeCookieName,
  issueChallenge,
};
