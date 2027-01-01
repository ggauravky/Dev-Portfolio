// End-to-end tests of the Google sign-in boundary (D-190): the real router,
// middleware, nonce service and google-auth-library, with Google's signing key
// replaced by a local RSA key and MongoDB replaced by in-memory models.
const assert = require("node:assert/strict");
const { generateKeyPairSync } = require("node:crypto");
const test = require("node:test");

Object.assign(process.env, {
  NODE_ENV: "production",
  AUTH_JWT_SECRET: "one-tap-test-secret-with-more-than-32-characters",
  FRONTEND_URL: "https://portfolio.example.test",
  AUTH_ALLOWED_ORIGINS: "",
  GOOGLE_CLIENT_ID: "one-tap-test.apps.googleusercontent.com",
  LOGIN_EMAIL_MAX_ATTEMPTS: "1",
});
delete process.env.AUTH_COOKIE_SAME_SITE;
delete process.env.AUTH_SESSION_TTL_SECONDS;
delete process.env.GOOGLE_ONE_TAP_ENABLED;

const cookieParser = require("cookie-parser");
const cors = require("cors");
const express = require("express");
const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");

const { corsOrigin } = require("../config/trustedOrigins");
const authController = require("../controllers/authController");
const { RateLimiter } = require("../middleware/rateLimiter");
const SpentAuthToken = require("../models/SpentAuthToken");
const User = require("../models/User");
const { consumeNonce, issueNonce } = require("../services/auth/authNonceService");
const { reconcileGoogleAccount } = require("../services/auth/googleAccountService");
const { buildPublicErrorPayload } = require("../utils/publicError");

const ORIGIN = process.env.FRONTEND_URL;
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const BINDING = "__Host-portfolio_auth";
const SESSION = "portfolio_session";

const newKey = () =>
  generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
const googleKey = newKey();
const attackerKey = newKey();
OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({ certs: { k1: googleKey.publicKey } });

const duplicateKey = () => Object.assign(new Error("E11000 duplicate key"), { code: 11000 });

// In-memory models with the same uniqueness rules as the real schemas.
const spent = new Map();
SpentAuthToken.create = async (doc) => {
  if (spent.has(doc._id)) throw duplicateKey();
  spent.set(doc._id, doc);
  return doc;
};
SpentAuthToken.exists = async ({ _id }) => (spent.has(_id) ? { _id } : null);

const users = [];
User.findOne = async (query) =>
  users.find((user) => Object.entries(query).every(([key, value]) => user[key] === value)) || null;
User.create = async (doc) => {
  if (users.some((user) => user.googleId === doc.googleId || user.email === doc.email)) throw duplicateKey();
  const user = { _id: String(users.length + 1).padStart(24, "0"), ...doc, async save() { return this; } };
  users.push(user);
  return user;
};
User.findById = (id) => ({ select: async () => users.find((user) => user._id === String(id)) || null });

const app = express();
app.use(cors({ origin: corsOrigin, credentials: true, allowedHeaders: ["Content-Type"] }));
app.use(express.json({ limit: "2mb", verify: (req, res, buffer) => { req.rawBody = buffer; } }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use("/api/auth", require("../routes/authRoutes"));
app.use((err, req, res, next) => {
  const publicError = buildPublicErrorPayload(err, { production: true });
  res.status(publicError.status).json(publicError.payload);
});

let base = "";
let server;
test.before(async () => {
  await new Promise((resolve) => { server = app.listen(0, "127.0.0.1", resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => server.close());
test.beforeEach(() => {
  spent.clear();
  users.length = 0;
  for (const limiter of RateLimiter.instances) limiter.ipHits.clear();
  delete process.env.GOOGLE_ONE_TAP_ENABLED;
  authController._test.setDependencies({
    recordActivityEvent: async () => ({}),
    claimLoginEmailEvent: async () => false,
  });
});

/** A browser: keeps cookies and sends an Origin. */
const browser = () => {
  const jar = new Map();
  return {
    jar,
    async request(path, { method = "GET", body, headers = {}, origin = ORIGIN } = {}) {
      const response = await fetch(`${base}/api/auth${path}`, {
        method,
        headers: {
          ...(origin ? { Origin: origin } : {}),
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(jar.size ? { Cookie: [...jar].map(([key, value]) => `${key}=${value}`).join("; ") } : {}),
          ...headers,
        },
        body: body === undefined || typeof body === "string" ? body : JSON.stringify(body),
      });
      const setCookies = response.headers.getSetCookie();
      for (const line of setCookies) {
        const [, name, value] = /^([^=]+)=([^;]*)/.exec(line);
        if (value) jar.set(name, decodeURIComponent(value));
        else jar.delete(name);
      }
      return { status: response.status, headers: response.headers, setCookies, body: await response.json().catch(() => null) };
    },
    async nonce() {
      return (await this.request("/google/nonce", { method: "POST", body: {} })).body.data.nonce;
    },
    signIn(credential, options = {}) {
      return this.request("/google", { method: "POST", body: { credential }, ...options });
    },
  };
};

const idToken = (claims = {}, { key = googleKey.privateKey, algorithm = "RS256", kid = "k1" } = {}) => {
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: "https://accounts.google.com", aud: CLIENT_ID, azp: CLIENT_ID, sub: "sub-1",
    email: "person@example.test", email_verified: true, name: "Person Example",
    iat: now - 5, exp: now + 3600, ...claims,
  };
  for (const name of Object.keys(payload)) if (payload[name] === undefined) delete payload[name];
  return jwt.sign(payload, key, { algorithm, keyid: kid });
};

const rejected = (result, status = 401) => {
  assert.equal(result.status, status);
  assert.equal(result.body.success, false);
  assert.ok(!result.setCookies.some((line) => line.startsWith(`${SESSION}=e`)), "no session cookie");
};

test("a valid credential signs in, with hardened cookies", async () => {
  const visitor = browser();
  const issued = await visitor.request("/google/nonce", { method: "POST", body: {} });
  assert.match(issued.setCookies[0], /^__Host-portfolio_auth=.*Max-Age=600; Path=\/;.*HttpOnly; Secure; SameSite=Lax/);
  assert.equal(issued.headers.get("cache-control"), "no-store");

  const result = await visitor.signIn(idToken({ nonce: issued.body.data.nonce }));
  assert.equal(result.status, 200);
  assert.equal(result.body.data.user.email, "person@example.test");
  const session = result.setCookies.find((line) => line.startsWith(`${SESSION}=`));
  assert.match(session, /HttpOnly; Secure; SameSite=Lax/);
  assert.equal(visitor.jar.has(BINDING), false, "attempt cookie is cleared");
  assert.equal((await visitor.request("/me")).body.data.user.email, "person@example.test");
});

test("forged, malformed, unsigned, HMAC and unknown-key tokens are rejected", async () => {
  const visitor = browser();
  const nonce = await visitor.nonce();
  const unsigned = `${Buffer.from('{"alg":"none","kid":"k1"}').toString("base64url")}.${idToken({ nonce }).split(".")[1]}.`;
  const confused = (() => {
    const { createHmac } = require("node:crypto");
    const head = Buffer.from('{"alg":"HS256","kid":"k1"}').toString("base64url");
    const data = `${head}.${idToken({ nonce }).split(".")[1]}`;
    return `${data}.${createHmac("sha256", googleKey.publicKey).update(data).digest("base64url")}`;
  })();
  const good = idToken({ nonce });
  const [head, , signature] = good.split(".");
  const tampered = `${head}.${idToken({ nonce, sub: "victim" }).split(".")[1]}.${signature}`;

  for (const credential of [
    "not-a-token",
    idToken({ nonce }, { key: attackerKey.privateKey }),
    idToken({ nonce }, { kid: "unknown" }),
    unsigned, confused, tampered,
  ]) rejected(await visitor.signIn(credential));
  assert.equal(users.length, 0);
  assert.equal(spent.size, 0, "a rejected token never spends the nonce");
});

test("expired, wrong-audience, wrong-issuer and wrong-azp tokens are rejected", async () => {
  const visitor = browser();
  const nonce = await visitor.nonce();
  const now = Math.floor(Date.now() / 1000);
  for (const claims of [
    { iat: now - 7200, exp: now - 3600 },
    { aud: "other.apps.googleusercontent.com" },
    { iss: "https://accounts.evil.test" },
    { azp: "other.apps.googleusercontent.com" },
  ]) rejected(await visitor.signIn(idToken({ nonce, ...claims })));
  assert.equal(users.length, 0);
});

test("unverified email is rejected", async () => {
  const visitor = browser();
  rejected(await visitor.signIn(idToken({ nonce: await visitor.nonce(), email_verified: false })), 403);
  assert.equal(users.length, 0);
});

test("a replayed credential is rejected, also when sent twice at once", async () => {
  const visitor = browser();
  const credential = idToken({ nonce: await visitor.nonce() });
  const binding = visitor.jar.get(BINDING);
  const attempts = await Promise.all([visitor.signIn(credential), visitor.signIn(credential)]);
  assert.deepEqual(attempts.map((result) => result.status).sort(), [200, 401]);

  visitor.jar.set(BINDING, binding);
  const replay = await visitor.signIn(credential);
  rejected(replay);
  assert.equal(replay.body.code, "AUTH_NONCE_REPLAYED");
});

test("missing, invented, tampered and cross-browser nonces are rejected", async () => {
  const visitor = browser();
  const nonce = await visitor.nonce();
  const other = await browser().nonce();
  const [random, expiry, mac] = nonce.split(".");
  const later = (Number.parseInt(expiry, 36) + 9999).toString(36);
  for (const value of [undefined, "", "made-up", other, `${random}.${later}.${mac}`]) {
    const result = await visitor.signIn(idToken({ nonce: value }));
    rejected(result);
    assert.equal(result.body.code, "AUTH_NONCE_INVALID");
  }
  // A stolen token is useless in the attacker's browser, with or without a cookie.
  rejected(await browser().signIn(idToken({ nonce })));
  const attacker = browser();
  await attacker.nonce();
  rejected(await attacker.signIn(idToken({ nonce })));
  assert.equal(users.length, 0);
});

test("a nonce expires after ten minutes", async () => {
  let cookie;
  const res = { cookie: (name, value) => { cookie = { [name]: value }; } };
  const { nonce } = issueNonce({ cookies: {} }, res);
  const Model = { create: async () => {} };
  await consumeNonce({ cookies: cookie }, nonce, { Model, now: Date.now() + 9 * 60 * 1000 });
  await assert.rejects(
    consumeNonce({ cookies: cookie }, nonce, { Model, now: Date.now() + 11 * 60 * 1000 }),
    { code: "AUTH_NONCE_EXPIRED" }
  );
});

test("two tabs of one browser can both hold a working nonce", async () => {
  const visitor = browser();
  const first = await visitor.nonce();
  await visitor.nonce();
  assert.equal((await visitor.signIn(idToken({ nonce: first }))).status, 200);
});

test("a nonce store failure fails closed", async () => {
  const visitor = browser();
  const nonce = await visitor.nonce();
  const { create } = SpentAuthToken;
  SpentAuthToken.create = async () => { throw new Error("database down"); };
  try {
    rejected(await visitor.signIn(idToken({ nonce })));
  } finally {
    SpentAuthToken.create = create;
  }
  assert.equal(users.length, 0);
});

test("cross-origin and origin-less requests are rejected on every state-changing route", async () => {
  const visitor = browser();
  const credential = idToken({ nonce: await visitor.nonce() });
  for (const origin of ["https://evil.test", "null", "https://portfolio.example.test.evil.test", ""]) {
    for (const [path, method] of [["/google", "POST"], ["/google/nonce", "POST"], ["/logout", "POST"], ["/profile", "PATCH"]]) {
      const result = await visitor.request(path, { method, origin, body: { credential } });
      assert.equal(result.status, 403, `${method} ${path} from "${origin}"`);
      assert.notEqual(result.headers.get("access-control-allow-origin"), origin || "*");
    }
  }
  const allowed = await visitor.request("/me");
  assert.equal(allowed.headers.get("access-control-allow-origin"), ORIGIN);
  assert.equal(allowed.headers.get("access-control-allow-credentials"), "true");
});

test("a CSRF form post, a non-JSON type and an oversized body are rejected", async () => {
  const visitor = browser();
  const nonce = await visitor.nonce();
  for (const type of ["application/x-www-form-urlencoded", "text/plain", "multipart/form-data; boundary=x"]) {
    const result = await visitor.signIn("", { body: `credential=${idToken({ nonce })}`, headers: { "Content-Type": type } });
    assert.equal(result.status, 415);
  }
  assert.equal((await visitor.signIn("x".repeat(20 * 1024))).status, 413);
  for (const credential of [{ $ne: null }, ["a"], 7, "   "]) assert.equal((await visitor.signIn(credential)).status, 400);
});

test("repeat sign-ins reuse the account; the match is sub, not email", async () => {
  const visitor = browser();
  await visitor.signIn(idToken({ nonce: await visitor.nonce() }));
  const again = await visitor.signIn(idToken({ nonce: await visitor.nonce(), email: "renamed@example.test" }));
  assert.equal(again.status, 200);
  assert.equal(users.length, 1);
  assert.equal(users[0].email, "renamed@example.test");
});

test("another Google account with the same email can't take over an account", async () => {
  const owner = browser();
  await owner.signIn(idToken({ nonce: await owner.nonce() }));
  const attacker = browser();
  rejected(await attacker.signIn(idToken({ nonce: await attacker.nonce(), sub: "sub-attacker" })), 409);
  assert.equal(users.length, 1);
  assert.equal(users[0].googleId, "sub-1");
  assert.equal(attacker.jar.has(SESSION), false);
});

test("two first sign-ins racing for one Google account create one user", async () => {
  const existing = { _id: "1", googleId: "sub-1", email: "person@example.test" };
  let lookups = 0;
  const UserModel = {
    findOne: async ({ googleId }) => (googleId && ++lookups > 1 ? existing : null),
    create: async () => { throw duplicateKey(); },
  };
  const claims = { sub: "sub-1", email: "person@example.test", email_verified: true };
  assert.deepEqual(await reconcileGoogleAccount(claims, { UserModel }), { user: existing, isNewUser: false });
});

test("logout ends the session on the server, so a copied cookie stops working", async () => {
  const visitor = browser();
  await visitor.signIn(idToken({ nonce: await visitor.nonce() }));
  const copied = visitor.jar.get(SESSION);
  assert.equal((await visitor.request("/logout", { method: "POST", body: {} })).status, 200);
  assert.equal(visitor.jar.has(SESSION), false);

  const thief = browser();
  thief.jar.set(SESSION, copied);
  assert.equal((await thief.request("/me")).body.data.user, null);
  thief.jar.set(SESSION, copied);
  assert.equal((await thief.request("/profile")).status, 401);
});

test("logout still signs the browser out when the ledger is down", async () => {
  const visitor = browser();
  await visitor.signIn(idToken({ nonce: await visitor.nonce() }));
  const { create } = SpentAuthToken;
  SpentAuthToken.create = async () => { throw new Error("database down"); };
  try {
    assert.equal((await visitor.request("/logout", { method: "POST", body: {} })).status, 200);
  } finally {
    SpentAuthToken.create = create;
  }
  assert.equal(visitor.jar.has(SESSION), false);
});

test("session fixation: sign-in always issues a new session and revokes the old one", async () => {
  const visitor = browser();
  visitor.jar.set(SESSION, "attacker-chosen");
  await visitor.signIn(idToken({ nonce: await visitor.nonce() }));
  const first = visitor.jar.get(SESSION);
  // The time Google vouched for this person, which managing passkeys needs (D-256).
  assert.ok(Math.abs(jwt.decode(first).gat - Date.now() / 1000) < 60);
  assert.notEqual(first, "attacker-chosen");

  await visitor.signIn(idToken({ nonce: await visitor.nonce() }));
  assert.notEqual(visitor.jar.get(SESSION), first);
  assert.ok(spent.has(`session:${jwt.decode(first).jti}`));
});

test("expired, forged and attempt-cookie sessions are not accepted", async () => {
  const visitor = browser();
  await visitor.signIn(idToken({ nonce: await visitor.nonce() }));
  const options = { algorithm: "HS256", audience: "dev-portfolio-web", issuer: "dev-portfolio-api", jwtid: "j" };
  const secret = process.env.AUTH_JWT_SECRET;
  for (const token of [
    jwt.sign({ uid: users[0]._id }, secret, { ...options, expiresIn: -10 }),
    jwt.sign({ uid: users[0]._id }, "another-secret-with-more-than-32-characters", { ...options, expiresIn: 60 }),
    jwt.sign({ uid: users[0]._id }, secret, { ...options, audience: "someone-else", expiresIn: 60 }),
    idToken(),
  ]) {
    visitor.jar.set(SESSION, token);
    assert.equal((await visitor.request("/profile")).status, 401);
  }
});

test("sign-in and nonce endpoints are rate-limited separately", async () => {
  const visitor = browser();
  const nonces = await Promise.all(Array.from({ length: 22 }, () => visitor.request("/google/nonce", { method: "POST", body: {} })));
  assert.equal(nonces.filter((result) => result.status === 429).length, 2);
  const attempts = await Promise.all(Array.from({ length: 17 }, () => visitor.signIn("bad")));
  assert.equal(attempts.filter((result) => result.status === 429).length, 2);
});

test("the One Tap flag defaults to off and follows GOOGLE_ONE_TAP_ENABLED", async () => {
  const read = async () => (await browser().request("/config")).body.data;
  assert.equal((await read()).googleOneTapEnabled, false);
  process.env.GOOGLE_ONE_TAP_ENABLED = "true";
  assert.equal((await read()).googleOneTapEnabled, true);
  process.env.GOOGLE_ONE_TAP_ENABLED = "false";
  const config = await read();
  assert.equal(config.googleOneTapEnabled, false);
  assert.equal(config.googleAuthEnabled, true, "the button is unaffected");
});

test("credentials and secrets never reach a log line or an error response", async () => {
  const lines = [];
  const record = (...args) => lines.push(JSON.stringify(args));
  const credential = idToken({ nonce: "bad" });
  let body;
  const res = { set() { return this; }, status() { return this; }, json(value) { body = value; return value; } };
  await authController.googleSignIn(
    { body: { credential }, cookies: {}, headers: {}, log: { info: record, warn: record, error: record } },
    res
  );
  const output = lines.join("\n") + JSON.stringify(body);
  assert.ok(lines.length > 0);
  assert.ok(!output.includes(credential) && !output.includes(credential.split(".")[1]));
  assert.ok(!output.includes(process.env.AUTH_JWT_SECRET));
});
