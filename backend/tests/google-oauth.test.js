// End-to-end tests of the /login OAuth code flow (D-194): the real router,
// middleware, attempt cookie and google-auth-library, with Google's token
// endpoint and signing key replaced locally and MongoDB replaced in memory.
const assert = require("node:assert/strict");
const { createHash, generateKeyPairSync } = require("node:crypto");
const test = require("node:test");

Object.assign(process.env, {
  NODE_ENV: "production",
  AUTH_JWT_SECRET: "oauth-test-secret-with-more-than-32-characters",
  FRONTEND_URL: "https://portfolio.example.test",
  AUTH_ALLOWED_ORIGINS: "",
  GOOGLE_CLIENT_ID: "oauth-test.apps.googleusercontent.com",
  GOOGLE_CLIENT_SECRET: "oauth-client-secret-value",
  SITE_PROXY_SECRET: "proxy-secret-with-more-than-32-characters",
  LOGIN_EMAIL_MAX_ATTEMPTS: "1",
});

const cookieParser = require("cookie-parser");
const express = require("express");
const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");

const authController = require("../controllers/authController");
const { RateLimiter } = require("../middleware/rateLimiter");
const { siteProxy } = require("../middleware/siteProxy");
const SpentAuthToken = require("../models/SpentAuthToken");
const User = require("../models/User");
const googleOAuth = require("../services/auth/googleOAuthService");

const SITE = process.env.FRONTEND_URL;
const ATTEMPT = "__Host-portfolio_oauth";
const SESSION = "portfolio_session";
const key = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({ certs: { k1: key.publicKey } });

const duplicateKey = () => Object.assign(new Error("E11000"), { code: 11000 });
const spent = new Map();
SpentAuthToken.create = async (doc) => {
  if (spent.has(doc._id)) throw duplicateKey();
  spent.set(doc._id, doc);
};
SpentAuthToken.exists = async ({ _id }) => (spent.has(_id) ? { _id } : null);
const users = [];
User.findOne = async (query) => users.find((user) => Object.entries(query).every(([k, v]) => user[k] === v)) || null;
User.create = async (doc) => {
  const user = { _id: String(users.length + 1).padStart(24, "0"), ...doc, async save() { return this; } };
  users.push(user);
  return user;
};
User.findById = (id) => ({ select: async () => users.find((user) => user._id === String(id)) || null });

// What Google would do: remember the challenge, then check the verifier.
let google;
OAuth2Client.prototype.getToken = async function getToken({ code, codeVerifier }) {
  if (google.down) throw Object.assign(new Error("leaky oauth-client-secret-value"), { config: { data: "secret" } });
  const challenge = createHash("sha256").update(codeVerifier).digest("base64url");
  if (code !== "good-code" || challenge !== google.challenge) throw new Error("invalid_grant");
  assert.equal(this.redirectUri, `${SITE}/backend/api/auth/google/callback`);
  return { tokens: { id_token: google.idToken, access_token: "unused-access-token" } };
};

const app = express();
app.use(siteProxy);
app.use(express.json());
app.use(cookieParser());
app.get("/ip", (req, res) => res.json({ ip: req.ip, headers: req.headers }));
app.use("/api/auth", require("../routes/authRoutes"));

let base;
let server;
let emails;
let consents;
test.before(async () => {
  await new Promise((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
test.beforeEach(() => {
  spent.clear();
  users.length = 0;
  emails = [];
  consents = [];
  google = {};
  for (const limiter of RateLimiter.instances) limiter.ipHits.clear();
  authController._test.resetDependencies();
  authController._test.setDependencies({
    recordActivityEvent: async () => ({}),
    claimLoginEmailEvent: async () => true,
    markLifecycleEmailSent: async () => {},
    recordOffersConsent: async (input) => consents.push(input),
    sendWelcomeEmail: async (input) => { emails.push(input); return { sent: true }; },
    sendWelcomeBackEmail: async (input) => { emails.push(input); return { sent: true }; },
  });
});

const browser = () => {
  const jar = new Map();
  const request = async (path, { method = "GET", body, headers = {} } = {}) => {
    const response = await fetch(`${base}${path}`, {
      method,
      redirect: "manual",
      headers: {
        ...(body ? { "Content-Type": "application/json", Origin: SITE } : {}),
        ...(jar.size ? { Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") } : {}),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
    const setCookies = response.headers.getSetCookie();
    for (const line of setCookies) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(line);
      if (value) jar.set(name, decodeURIComponent(value));
      else jar.delete(name);
    }
    return { status: response.status, location: response.headers.get("location"), setCookies, text: await response.text(), headers: response.headers };
  };
  return {
    jar,
    request,
    /** Presses the button, and lets "Google" prepare an ID token. */
    async start(body = {}, claims = {}) {
      const result = await request("/api/auth/google/start", { method: "POST", body });
      const url = new URL(JSON.parse(result.text).data.authorizationUrl);
      const now = Math.floor(Date.now() / 1000);
      google.challenge = url.searchParams.get("code_challenge");
      google.idToken = jwt.sign({
        iss: "https://accounts.google.com", aud: process.env.GOOGLE_CLIENT_ID, azp: process.env.GOOGLE_CLIENT_ID,
        sub: "sub-1", email: "person@example.test", email_verified: true, name: "Person Example",
        nonce: url.searchParams.get("nonce"), iat: now - 5, exp: now + 3600, ...claims,
      }, key.privateKey, { algorithm: "RS256", keyid: "k1" });
      return { url, state: url.searchParams.get("state"), setCookies: result.setCookies };
    },
    callback: (query) => request(`/api/auth/google/callback?${new URLSearchParams(query)}`),
  };
};

const failed = (result, status = "error") => {
  assert.equal(result.status, 303);
  assert.equal(result.location, `${SITE}/login?status=${status}`);
  assert.ok(!result.setCookies.some((line) => line.startsWith(`${SESSION}=e`)), "no session cookie");
};

test("start builds a PKCE request and a hardened attempt cookie", async () => {
  const visitor = browser();
  const { url, setCookies } = await visitor.start();
  assert.equal(url.origin + url.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  const params = Object.fromEntries(url.searchParams);
  assert.equal(params.response_type, "code");
  assert.equal(params.redirect_uri, `${SITE}/backend/api/auth/google/callback`);
  assert.equal(params.scope, "openid email profile");
  assert.equal(params.code_challenge_method, "S256");
  assert.match(params.code_challenge, /^[A-Za-z0-9_-]{43}$/);
  assert.match(params.state, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(params.state, params.nonce);
  assert.match(setCookies[0], /^__Host-portfolio_oauth=.*Max-Age=600; Path=\/;.*HttpOnly; Secure; SameSite=Lax/);
  assert.ok(!url.href.includes(visitor.jar.get(ATTEMPT).split(".")[0]), "the cookie value never leaves the browser");
  assert.ok(!url.href.includes(process.env.GOOGLE_CLIENT_SECRET));
});

test("success signs in, redirects to /login and sends one email", async () => {
  const visitor = browser();
  const { state } = await visitor.start();
  const result = await visitor.callback({ code: "good-code", state });
  assert.equal(result.status, 303);
  assert.equal(result.location, `${SITE}/login?status=success`);
  assert.match(result.setCookies.find((line) => line.startsWith(`${SESSION}=`)), /HttpOnly; Secure; SameSite=Lax/);
  assert.equal(visitor.jar.has(ATTEMPT), false);
  assert.equal(JSON.parse((await visitor.request("/api/auth/me")).text).data.user.email, "person@example.test");
  await authController._test.waitForBackgroundTasks({ timeoutMs: 1000 });
  assert.equal(emails.length, 1);
  assert.equal(consents.length, 0);
});

test("a failing email or consent write never undoes the sign-in", async () => {
  authController._test.setDependencies({
    sendWelcomeEmail: async () => { throw new Error("SMTP down"); },
    recordOffersConsent: async () => { throw new Error("database down"); },
  });
  const visitor = browser();
  const { state } = await visitor.start({ offers: true });
  assert.equal((await visitor.callback({ code: "good-code", state })).location, `${SITE}/login?status=success`);
  assert.ok(Math.abs(jwt.decode(visitor.jar.get(SESSION)).gat - Date.now() / 1000) < 60);
});

test("the offers choice is saved only when ticked, and can't be changed in the cookie", async () => {
  const visitor = browser();
  const { state } = await visitor.start({ offers: true });
  await visitor.callback({ code: "good-code", state });
  assert.deepEqual(consents, [{ userId: users[0]._id }]);

  const other = browser();
  const second = await other.start({ offers: "yes" });
  other.jar.set(ATTEMPT, other.jar.get(ATTEMPT).replace(/0$/, "1"));
  failed(await other.callback({ code: "good-code", state: second.state }));
  assert.equal(consents.length, 1);
});

test("cancelling at Google goes back to /login as cancelled", async () => {
  const visitor = browser();
  const { state } = await visitor.start();
  failed(await visitor.callback({ error: "access_denied", state }), "cancelled");
  assert.equal(visitor.jar.has(ATTEMPT), false);
  const again = browser();
  failed(await again.callback({ error: "server_error", state: (await again.start()).state }));
});

test("a missing, foreign or altered state is rejected and leaves a running attempt alone", async () => {
  const visitor = browser();
  const { state } = await visitor.start();
  const foreign = (await browser().start()).state;
  await visitor.start.call(visitor); // the newest attempt is the live one
  for (const value of ["", "x", foreign, state]) failed(await visitor.callback({ code: "good-code", state: value }));
  failed(await visitor.callback({ code: "good-code" }));
  assert.ok(visitor.jar.has(ATTEMPT));
  failed(await browser().callback({ code: "good-code", state }));
  assert.equal(users.length, 0);
});

test("an attempt works once, also when the callback is sent twice at once", async () => {
  const visitor = browser();
  const { state } = await visitor.start();
  const cookie = visitor.jar.get(ATTEMPT);
  const results = await Promise.all([1, 2].map(() => visitor.callback({ code: "good-code", state })));
  assert.deepEqual(results.map((r) => r.location.split("=")[1]).sort(), ["error", "success"]);
  const copy = browser();
  copy.jar.set(ATTEMPT, cookie);
  failed(await copy.callback({ code: "good-code", state }));
});

test("an attempt expires after ten minutes", () => {
  let cookies;
  const res = { cookie: (name, value) => { cookies = { [name]: value }; } };
  const state = new URL(googleOAuth.beginOAuth(res)).searchParams.get("state");
  const at = (minutes) => ({ now: Date.now() + minutes * 60 * 1000 });
  googleOAuth.readAttempt({ cookies, query: { state } }, at(9));
  assert.throws(() => googleOAuth.readAttempt({ cookies, query: { state } }, at(11)), { code: "OAUTH_ATTEMPT_EXPIRED" });
});

test("bad ID token claims are rejected after the exchange", async () => {
  const now = Math.floor(Date.now() / 1000);
  for (const claims of [
    { nonce: "another-nonce" }, { nonce: undefined }, { aud: "other" }, { iss: "https://evil.test" },
    { iat: now - 7200, exp: now - 3600 }, { email_verified: false }, { azp: "other" },
  ]) {
    const visitor = browser();
    const { state } = await visitor.start({}, claims).catch(() => assert.fail("start"));
    failed(await visitor.callback({ code: "good-code", state }));
  }
  assert.equal(users.length, 0);
});

test("a bad code, a wrong verifier and a Google outage are rejected without leaking", async () => {
  const lines = [];
  const { warn } = require("../utils/logger").logger;
  require("../utils/logger").logger.warn = (...args) => lines.push(JSON.stringify(args));
  try {
    const visitor = browser();
    failed(await visitor.callback({ code: "stolen-code", state: (await visitor.start()).state }));
    const next = await visitor.start();
    google.challenge = "not-ours";
    failed(await visitor.callback({ code: "good-code", state: next.state }));
    const last = await visitor.start();
    google.down = true;
    failed(await visitor.callback({ code: "good-code", state: last.state }));
  } finally {
    require("../utils/logger").logger.warn = warn;
  }
  assert.equal(lines.length, 3);
  assert.ok(!/client-secret|stolen-code|good-code|person@example/.test(lines.join()));
});

test("the redirect ignores everything in the request", async () => {
  const visitor = browser();
  const { state } = await visitor.start({ redirect: "https://evil.test", returnTo: "//evil.test" });
  const result = await visitor.callback({ code: "good-code", state, redirect: "https://evil.test", next: "//evil.test" });
  assert.equal(result.location, `${SITE}/login?status=success`);
});

test("start refuses foreign origins, form posts and a missing client secret", async () => {
  const visitor = browser();
  const start = (headers, body = {}) => visitor.request("/api/auth/google/start", { method: "POST", body, headers });
  assert.equal((await start({ Origin: "https://evil.test" })).status, 403);
  assert.equal((await start({ "Content-Type": "text/plain" })).status, 415);
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.GOOGLE_CLIENT_SECRET;
  try {
    const result = await start({});
    assert.equal(result.status, 503);
    assert.ok(!result.text.includes("SECRET"));
  } finally {
    process.env.GOOGLE_CLIENT_SECRET = secret;
  }
});

test("both endpoints are rate-limited; the callback answers with a page redirect", async () => {
  const visitor = browser();
  const starts = await Promise.all(Array.from({ length: 17 }, () =>
    visitor.request("/api/auth/google/start", { method: "POST", body: {} })));
  assert.equal(starts.filter((r) => r.status === 429).length, 2);
  const callbacks = await Promise.all(Array.from({ length: 17 }, () => browser().callback({ code: "x", state: "x" })));
  callbacks.forEach((result) => failed(result));
  assert.equal(callbacks.filter((r) => r.headers.get("retry-after")).length, 2);
});

test("the visitor's address is believed only with the proxy secret", async () => {
  const read = async (headers) => JSON.parse((await browser().request("/ip", { headers })).text);
  const secret = process.env.SITE_PROXY_SECRET;
  const good = await read({ "x-site-client-ip": "203.0.113.9", "x-site-proxy-secret": secret });
  assert.equal(good.ip, "203.0.113.9");
  assert.equal(good.headers["x-site-proxy-secret"], undefined);
  for (const headers of [
    { "x-site-client-ip": "203.0.113.9" },
    { "x-site-client-ip": "203.0.113.9", "x-site-proxy-secret": "wrong" },
    { "x-site-client-ip": "not-an-ip", "x-site-proxy-secret": secret },
  ]) assert.match((await read(headers)).ip, /127\.0\.0\.1/);
});
