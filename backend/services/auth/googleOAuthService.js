// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Google OAuth authorization code flow for /login (D-194).
//
// One HttpOnly cookie holds the attempt: `<random>.<expiry>.<offers>`. The state,
// the nonce and the PKCE verifier are HMACs of that value, so none of them is
// stored anywhere, a changed cookie changes the expected state, and the verifier
// never leaves the server until the code exchange. Finishing an attempt records
// its hash in SpentAuthToken, so it works once.

const { createHash, createHmac, randomBytes, timingSafeEqual } = require("node:crypto");
const { CodeChallengeMethod, OAuth2Client } = require("google-auth-library");
const SpentAuthToken = require("../../models/SpentAuthToken");
const { getAuthSecret, getSessionCookieOptions } = require("../../utils/authSession");
const { normalizeOrigin } = require("../../config/trustedOrigins");

const ATTEMPT_TTL_SECONDS = 10 * 60;
const EXCHANGE_TIMEOUT_MS = 10 * 1000;
const ATTEMPT_PATTERN = /^[A-Za-z0-9_-]{43}\.([0-9a-z]{1,12})\.([01])$/;
const CALLBACK_PATH = "/backend/api/auth/google/callback";

class OAuthAttemptError extends Error {
  constructor(code) {
    super("Google sign-in attempt rejected");
    this.name = "OAuthAttemptError";
    this.code = code;
  }
}

const configError = () =>
  Object.assign(new Error("Google OAuth is not configured"), { code: "GOOGLE_AUTH_CONFIG_MISSING" });

const getSiteOrigin = () => {
  const origin = normalizeOrigin(process.env.FRONTEND_URL);
  if (!origin) throw configError();
  return origin;
};

const createClient = () => {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) throw configError();
  return new OAuth2Client({ clientId, clientSecret, redirectUri: `${getSiteOrigin()}${CALLBACK_PATH}` });
};

const getAttemptCookieOptions = () => {
  const { httpOnly, secure, sameSite, path } = getSessionCookieOptions();
  return { httpOnly, secure, sameSite, path };
};

// __Host- stops another host from planting this cookie; it requires Secure.
const getAttemptCookieName = () =>
  getAttemptCookieOptions().secure ? "__Host-portfolio_oauth" : "portfolio_oauth";

const derive = (purpose, attempt) =>
  createHmac("sha256", getAuthSecret()).update(`google-oauth-v1|${purpose}|${attempt}`).digest("base64url");

const sameText = (left, right) => {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
};

/** Sets the attempt cookie and returns the Google URL to open. */
const beginOAuth = (res, { offers = false, now = Date.now() } = {}) => {
  const client = createClient();
  const expiry = (Math.floor(now / 1000) + ATTEMPT_TTL_SECONDS).toString(36);
  const attempt = `${randomBytes(32).toString("base64url")}.${expiry}.${offers ? 1 : 0}`;
  const challenge = createHash("sha256").update(derive("pkce", attempt)).digest("base64url");

  const authorizationUrl = client.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    prompt: "select_account",
    state: derive("state", attempt),
    nonce: derive("nonce", attempt),
    code_challenge: challenge,
    code_challenge_method: CodeChallengeMethod.S256,
  });

  res.cookie(getAttemptCookieName(), attempt, {
    ...getAttemptCookieOptions(),
    maxAge: ATTEMPT_TTL_SECONDS * 1000,
  });
  return authorizationUrl;
};

/** The attempt this callback belongs to. Throws unless the state matches this browser's cookie. */
const readAttempt = (req, { now = Date.now() } = {}) => {
  const attempt = req.cookies?.[getAttemptCookieName()];
  const match = typeof attempt === "string" ? ATTEMPT_PATTERN.exec(attempt) : null;
  if (!match) throw new OAuthAttemptError("OAUTH_COOKIE_MISSING");
  if (typeof req.query?.state !== "string" || !sameText(req.query.state, derive("state", attempt))) {
    throw new OAuthAttemptError("OAUTH_STATE_INVALID");
  }
  const expiresAtMs = Number.parseInt(match[1], 36) * 1000;
  if (!(expiresAtMs > now)) throw new OAuthAttemptError("OAUTH_ATTEMPT_EXPIRED");
  return { attempt, expiresAtMs, offers: match[2] === "1" };
};

const spendAttempt = async ({ attempt, expiresAtMs }) => {
  try {
    await SpentAuthToken.create({
      _id: `oauth:${createHash("sha256").update(attempt).digest("hex")}`,
      expiresAt: new Date(expiresAtMs + 60 * 1000),
    });
  } catch (error) {
    if (error?.code === 11000) throw new OAuthAttemptError("OAUTH_ATTEMPT_REPLAYED");
    throw error;
  }
};

/** Swaps the code for tokens and returns only the ID token. The others are dropped. */
const exchangeCode = async (attempt, code) => {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new OAuthAttemptError("OAUTH_EXCHANGE_TIMEOUT")), EXCHANGE_TIMEOUT_MS);
  });
  try {
    const { tokens } = await Promise.race([
      createClient().getToken({ code, codeVerifier: derive("pkce", attempt) }),
      timeout,
    ]);
    if (!tokens?.id_token) throw new OAuthAttemptError("OAUTH_ID_TOKEN_MISSING");
    return tokens.id_token;
  } catch (error) {
    if (error instanceof OAuthAttemptError) throw error;
    // Google's error object carries the request, client secret included: drop it.
    throw new OAuthAttemptError("OAUTH_EXCHANGE_FAILED");
  } finally {
    clearTimeout(timer);
  }
};

const assertNonce = (attempt, nonce) => {
  if (typeof nonce !== "string" || !sameText(nonce, derive("nonce", attempt))) {
    throw new OAuthAttemptError("OAUTH_NONCE_INVALID");
  }
};

const clearAttemptCookie = (res) => {
  res.clearCookie(getAttemptCookieName(), getAttemptCookieOptions());
};

module.exports = {
  CALLBACK_PATH,
  OAuthAttemptError,
  assertNonce,
  beginOAuth,
  clearAttemptCookie,
  exchangeCode,
  getAttemptCookieName,
  getSiteOrigin,
  readAttempt,
  spendAttempt,
};
