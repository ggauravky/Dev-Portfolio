// Passkey groundwork (D-256): settings, one-time challenges, and what a session
// remembers about how it began. No database; the Mongo file covers the rest.
const assert = require("node:assert/strict");
const { afterEach, beforeEach, test } = require("node:test");

Object.assign(process.env, {
  NODE_ENV: "production",
  LOG_LEVEL: "silent",
  AUTH_JWT_SECRET: "passkey-test-secret-with-more-than-32-characters",
  FRONTEND_URL: "https://portfolio.example.test",
  PASSKEYS_ENABLED: "true",
});

const { validateEnvironment } = require("../config/env");
const { arePasskeysEnabled, getRelyingParty } = require("../config/passkeys");
const { googleFreshUntil, requireRecentGoogle } = require("../middleware/recentGoogle");
const { consumeChallenge, issueChallenge } = require("../services/auth/passkeyChallengeService");
const { issueSessionToken, verifySessionToken } = require("../utils/authSession");

const SITE = process.env.FRONTEND_URL;
const COOKIE = "__Host-portfolio_passkey";
const USER = "507f1f77bcf86cd799439011";
const OTHER = "507f1f77bcf86cd799439012";

beforeEach(() => Object.assign(process.env, { FRONTEND_URL: SITE, PASSKEYS_ENABLED: "true" }));
afterEach(() => Object.assign(process.env, { FRONTEND_URL: SITE, PASSKEYS_ENABLED: "true" }));

/** One browser: keeps the cookie it was given. */
const browser = () => {
  const cookies = {};
  const set = [];
  return {
    cookies,
    set,
    req: { cookies },
    res: { cookie(name, value, options) { cookies[name] = value; set.push({ name, options }); } },
  };
};
const ledger = () => {
  const ids = new Set();
  return {
    ids,
    create: async ({ _id }) => {
      await null;
      if (ids.has(_id)) throw Object.assign(new Error("dup"), { code: 11000 });
      ids.add(_id);
    },
  };
};
// What a browser puts in clientDataJSON.
const encode = (challenge) => Buffer.from(challenge).toString("base64url");
const rejects = (promise, code) => assert.rejects(promise, (error) => error.code === code && error.status === 400);

test("the site identity comes from FRONTEND_URL, and only from a usable one", () => {
  assert.deepEqual(getRelyingParty(), { rpID: "portfolio.example.test", rpName: "Gaurav Kumar Yadav", origin: SITE });
  process.env.FRONTEND_URL = "http://localhost:5173/some/path";
  assert.deepEqual([getRelyingParty().rpID, getRelyingParty().origin], ["localhost", "http://localhost:5173"]);

  for (const bad of ["", "nonsense", "http://portfolio.example.test", "http://127.0.0.1:5173", "https://10.0.0.1", "https://[::1]"]) {
    process.env.FRONTEND_URL = bad;
    assert.equal(getRelyingParty(), null, bad);
    assert.equal(arePasskeysEnabled(), false, bad);
  }
});

test("passkeys are off unless asked for, and a bad address is reported", () => {
  delete process.env.PASSKEYS_ENABLED;
  assert.equal(arePasskeysEnabled(), false);
  process.env.PASSKEYS_ENABLED = "true";
  const warned = () => validateEnvironment({ strict: false }).warnings.some((text) => text.includes("PASSKEYS_ENABLED"));
  assert.equal(warned(), false);
  process.env.FRONTEND_URL = "http://127.0.0.1:5173";
  assert.equal(warned(), true);
});

test("a challenge works once, in the browser that asked", async () => {
  const mine = browser();
  const Model = ledger();
  const { challenge, expiresInSeconds } = issueChallenge(mine.req, mine.res, { purpose: "login" });
  assert.equal(expiresInSeconds, 300);
  assert.equal(Model.ids.size, 0, "issuing writes nothing");
  assert.deepEqual(mine.set, [{
    name: COOKIE,
    options: { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 300000 },
  }]);
  // api/backend.js forwards only these names.
  assert.match(`${COOKIE}=`, /^(?:__Host-)?portfolio_[a-z]+=/);

  const other = browser();
  issueChallenge(other.req, other.res, { purpose: "login" });
  await rejects(consumeChallenge(other.req, encode(challenge), { purpose: "login", Model }), "PASSKEY_CHALLENGE_INVALID");
  await rejects(consumeChallenge(browser().req, encode(challenge), { purpose: "login", Model }), "PASSKEY_COOKIE_MISSING");
  assert.equal(Model.ids.size, 0);

  await consumeChallenge(mine.req, encode(challenge), { purpose: "login", Model });
  await rejects(consumeChallenge(mine.req, encode(challenge), { purpose: "login", Model }), "PASSKEY_CHALLENGE_USED");
});

test("two racing requests with one challenge: exactly one wins", async () => {
  const { req, res } = browser();
  const Model = ledger();
  const { challenge } = issueChallenge(req, res, { purpose: "login" });
  const results = await Promise.allSettled(
    Array.from({ length: 5 }, () => consumeChallenge(req, encode(challenge), { purpose: "login", Model }))
  );
  assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
});

test("a challenge is tied to its job and its user", async () => {
  const { req, res } = browser();
  const Model = ledger();
  const login = encode(issueChallenge(req, res, { purpose: "login" }).challenge);
  const register = encode(issueChallenge(req, res, { purpose: "register", userId: USER }).challenge);

  await rejects(consumeChallenge(req, login, { purpose: "register", userId: USER, Model }), "PASSKEY_CHALLENGE_INVALID");
  await rejects(consumeChallenge(req, register, { purpose: "login", Model }), "PASSKEY_CHALLENGE_INVALID");
  await rejects(consumeChallenge(req, register, { purpose: "register", userId: OTHER, Model }), "PASSKEY_CHALLENGE_INVALID");
  // Two tabs: the second challenge did not cancel the first.
  await consumeChallenge(req, login, { purpose: "login", Model });
  await consumeChallenge(req, register, { purpose: "register", userId: USER, Model });

  assert.throws(() => issueChallenge(req, res, { purpose: "register" }), TypeError);
  assert.throws(() => issueChallenge(req, res, { purpose: "login", userId: USER }), TypeError);
  assert.throws(() => issueChallenge(req, res, { purpose: "other" }), TypeError);
});

test("a challenge ends after five minutes and can't be given a longer life", async () => {
  const { req, res } = browser();
  const Model = ledger();
  const now = Date.UTC(2027, 0, 1);
  const { challenge } = issueChallenge(req, res, { purpose: "login", now });
  const at = (ms) => ({ purpose: "login", now: now + ms, Model });
  await rejects(consumeChallenge(req, encode(challenge), at(300000)), "PASSKEY_CHALLENGE_EXPIRED");

  const [random, expiry, mac] = challenge.split(".");
  const later = (Number.parseInt(expiry, 36) + 3600).toString(36);
  await rejects(consumeChallenge(req, encode(`${random}.${later}.${mac}`), at(0)), "PASSKEY_CHALLENGE_INVALID");
  await consumeChallenge(req, encode(challenge), at(299000));
});

test("malformed challenges are refused before the database", async () => {
  const { req, res } = browser();
  issueChallenge(req, res, { purpose: "login" });
  const Model = { create: () => assert.fail("must not be reached") };
  for (const bad of [undefined, null, 1, {}, [], "", "a".repeat(5000), encode("a.b.c")]) {
    await rejects(consumeChallenge(req, bad, { purpose: "login", Model }), "PASSKEY_CHALLENGE_INVALID");
  }
});

test("if the ledger can't be written, the challenge is not accepted", async () => {
  const { req, res } = browser();
  const { challenge } = issueChallenge(req, res, { purpose: "login" });
  const Model = { create: async () => { throw new Error("db down"); } };
  await assert.rejects(consumeChallenge(req, encode(challenge), { purpose: "login", Model }), /db down/);
});

test("a session remembers Google or a passkey, never both", () => {
  const claims = (input) => {
    const { uid, gat, pid } = verifySessionToken(issueSessionToken({ uid: USER, ...input }));
    return { uid, gat, pid };
  };
  assert.deepEqual(claims({ googleAuthAt: 1000.9 }), { uid: USER, gat: 1000, pid: undefined });
  assert.deepEqual(claims({ passkeyId: OTHER, googleAuthAt: 1000 }), { uid: USER, gat: undefined, pid: OTHER });
  assert.deepEqual(claims({}), { uid: USER, gat: undefined, pid: undefined });
});

test("only a Google sign-in from the last ten minutes is fresh", () => {
  const now = Date.UTC(2027, 0, 1);
  const seconds = now / 1000;
  const fresh = (session) => googleFreshUntil(session, now) > 0;
  assert.equal(fresh({ googleAuthAt: seconds }), true);
  assert.equal(googleFreshUntil({ googleAuthAt: seconds - 60 }, now), now + 9 * 60000);
  assert.equal(fresh({ googleAuthAt: seconds - 599 }), true);
  assert.equal(fresh({ googleAuthAt: seconds - 600 }), false);
  assert.equal(fresh({ googleAuthAt: seconds + 3600 }), false, "a date far in the future is not fresh");
  assert.equal(fresh({ googleAuthAt: undefined, passkeyId: "" }), false, "an old session");
  assert.equal(fresh({ googleAuthAt: seconds, passkeyId: OTHER }), false, "a passkey session");
  assert.equal(fresh(null), false);

  let answer;
  const res = { status(code) { answer = { code }; return this; }, json(body) { answer.body = body; } };
  requireRecentGoogle({ authSession: {} }, res, () => assert.fail("must stop here"));
  assert.deepEqual([answer.code, answer.body.code], [403, "GOOGLE_CONFIRM_REQUIRED"]);
  let passed = false;
  requireRecentGoogle({ authSession: { googleAuthAt: Date.now() / 1000 } }, res, () => { passed = true; });
  assert.equal(passed, true);
});

test("the sign-in email says how the person signed in", () => {
  const { buildLoginSuccessPayload } = require("../utils/email")._test;
  const user = { name: "Alice", email: "alice@example.test" };
  assert.match(buildLoginSuccessPayload(user).text, /with your Google account\./);
  const mail = buildLoginSuccessPayload({ ...user, provider: "passkey" });
  for (const body of [mail.text, mail.html]) {
    assert.match(body, /with a passkey\./);
    assert.doesNotMatch(body, /your Google account/);
  }
});
