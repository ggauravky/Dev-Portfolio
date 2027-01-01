// The passkey routes end to end (D-256): the real routers, library and MongoDB, with
// a software device and a stand-in for Google's signing key.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { after, before, beforeEach, describe, test } = require("node:test");
const { ORIGIN, mongoAvailable, startApp } = require("./helpers/mongoApp");
const { createDevice } = require("./helpers/softAuthenticator");
const { OAuth2Client } = require("google-auth-library");
const jwt = require("jsonwebtoken");

const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
OAuth2Client.prototype.getFederatedSignonCertsAsync = async () => ({ certs: { k1: publicKey } });

const SIGN_IN = "/api/auth/passkeys/login/verify";
const LIST = "/api/auth/passkeys";

const run = async () => {
  const skip = (await mongoAvailable()) ? false : "no loopback MongoDB (see tests/helpers/mongoApp.js)";

  describe("passkey routes", { skip }, () => {
    const ActivityEvent = require("../models/ActivityEvent");
    const Passkey = require("../models/Passkey");
    const SpentAuthToken = require("../models/SpentAuthToken");
    const User = require("../models/User");
    const authController = require("../controllers/authController");
    const { issueSessionToken, verifySessionToken } = require("../utils/authSession");
    let app;
    let alice;
    let bob;
    let emails;

    /** A browser tab's requests, with the cookies it has been given. */
    const browser = (jar = {}) => {
      const call = async (path, { method = "POST", json = {}, ...rest } = {}) => {
        const cookie = Object.entries(jar).map(([name, value]) => `${name}=${value}`).join("; ");
        const result = await app.request(path, { method, cookie, ...(method === "GET" ? {} : { json }), ...rest });
        for (const line of result.headers.getSetCookie()) {
          const [, name, value] = /^([^=]+)=([^;]*)/.exec(line);
          if (!value || /Expires=Thu, 01 Jan 1970/.test(line)) delete jar[name];
          else jar[name] = value;
        }
        return result;
      };
      return { jar, call, me: async () => (await call("/api/auth/me", { method: "GET" })).body.data?.user?.id || null };
    };
    const withGoogle = (owner, ageSeconds = 0) =>
      browser({ portfolio_session: issueSessionToken({ uid: owner.id, googleAuthAt: Date.now() / 1000 - ageSeconds }) });
    const device = (options) => createDevice({ origin: ORIGIN, rpID: "localhost", ...options });

    const options = async (who, kind) => {
      const { status, body } = await who.call(`/api/auth/passkeys/${kind}/options`);
      assert.equal(status, 200, JSON.stringify(body));
      return body.data.options;
    };
    const save = async (who, phone = device(), name = "My phone", change) => {
      const credential = phone.create(await options(who, "register"), change);
      return { phone, ...(await who.call("/api/auth/passkeys/register/verify", { json: { credential, name } })) };
    };
    const signIn = async (phone, { who = browser(), change, credential } = {}) => {
      const made = credential || phone.get(await options(who, "login"), change);
      return { who, credential: made, ...(await who.call(SIGN_IN, { json: { credential: made } })) };
    };
    const expect = ({ status, body }, wantedStatus, code) =>
      assert.deepEqual([status, body.code], [wantedStatus, code], JSON.stringify(body));

    before(async () => { app = await startApp(); });
    after(async () => {
      authController._test.resetDependencies();
      await app.stop();
    });
    beforeEach(async () => {
      process.env.PASSKEYS_ENABLED = "true";
      await app.resetLimits();
      await Promise.all([Passkey.deleteMany({}), ActivityEvent.deleteMany({})]);
      [alice, bob] = await Promise.all([app.createUser("alice"), app.createUser("bob")]);
      emails = [];
      authController._test.resetDependencies();
      authController._test.setDependencies({
        sendWelcomeBackEmail: async ({ user }) => { emails.push(user); return { sent: true, messageId: "m" }; },
      });
    });

    test("save a passkey, then sign in with it like any other sign-in", async () => {
      const laptop = withGoogle(alice);
      const wanted = await options(laptop, "register");
      assert.deepEqual(wanted.rp, { name: "Gaurav Kumar Yadav", id: "localhost" });
      assert.equal(wanted.attestation, "none");
      assert.equal(wanted.authenticatorSelection.residentKey, "required");
      assert.equal(wanted.authenticatorSelection.userVerification, "required");
      assert.deepEqual(wanted.pubKeyCredParams.map(({ alg }) => alg), [-7, -8, -257]);

      const { phone, status, body } = await save(laptop);
      assert.equal(status, 201);
      assert.deepEqual([body.data.passkey.name, body.data.passkey.synced, body.data.passkey.credentialId], ["My phone", true, phone.id]);
      const stored = await Passkey.findOne({ credentialId: phone.id }).lean();
      assert.deepEqual([stored.transports, stored.deviceType, String(stored.userId)], [["internal", "hybrid"], "multiDevice", alice.id]);

      await User.updateOne({ _id: alice.id }, { lastLoginAt: new Date(0) });
      const visitor = browser();
      const ask = await options(visitor, "login");
      assert.equal(ask.userVerification, "required");
      assert.deepEqual(ask.allowCredentials ?? [], [], "names no account and no passkey");

      const result = await signIn(phone, { who: visitor });
      assert.equal(result.status, 200);
      assert.equal(result.body.data.user.id, alice.id);
      assert.match(result.headers.getSetCookie().find((line) => line.startsWith("portfolio_session=")), /HttpOnly; SameSite=Lax/);
      assert.equal(result.headers.get("cache-control"), "no-store");
      assert.equal(await visitor.me(), alice.id);
      assert.ok((await User.findById(alice.id)).lastLoginAt > new Date(Date.now() - 60000));
      assert.ok((await Passkey.findById(stored._id)).lastUsedAt);

      await authController._test.waitForBackgroundTasks();
      assert.deepEqual(emails.map(({ provider }) => provider), ["passkey"]);
      const events = await ActivityEvent.find({ userId: alice.id }).sort({ createdAt: 1 });
      assert.deepEqual(events.map(({ actionType, title }) => [actionType, title]), [
        ["passkey_added", "Passkey added"], ["login_success", "Passkey sign-in completed"],
      ]);
    });

    test("signing in replaces the session the browser already had", async () => {
      const { phone } = await save(withGoogle(alice));
      const visitor = withGoogle(bob);
      const old = visitor.jar.portfolio_session;
      await signIn(phone, { who: visitor });
      assert.equal(await visitor.me(), alice.id);
      assert.equal(await browser({ portfolio_session: old }).me(), null);
      assert.ok(await SpentAuthToken.exists({ _id: `session:${verifySessionToken(old).jti}` }));
    });

    test("wrong site, wrong device check, wrong key: refused with one answer, no session", async () => {
      const { phone } = await save(withGoogle(alice));
      const { privateKey: wrongKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
      const bobHandle = Buffer.from(bob.id, "hex").toString("base64url");
      const cases = {
        "wrong origin": { origin: "https://evil.example" },
        "right host, wrong port": { origin: "http://localhost:9999" },
        "wrong rpID": { rpID: "evil.example" },
        "no user verification": { uv: false },
        "user not present": { flags: 0x1c },
        "wrong key": { key: wrongKey },
        "a registration, not a sign-in": { type: "webauthn.create" },
        "another user's handle": { userHandle: bobHandle },
        "unknown passkey": { id: crypto.randomBytes(32).toString("base64url") },
        "no longer a synced passkey": { flags: 0x05 },
      };
      const answers = new Set();
      for (const [name, change] of Object.entries(cases)) {
        const { status, body, who } = await signIn(phone, { change });
        assert.equal(status, 401, name);
        assert.equal(who.jar.portfolio_session, undefined, name);
        answers.add(JSON.stringify(body));
      }
      await User.deleteOne({ _id: alice.id });
      const gone = await signIn(phone);
      assert.equal(gone.status, 401);
      answers.add(JSON.stringify(gone.body));
      assert.equal(answers.size, 1, "every refusal reads the same");
    });

    test("malformed answers are refused, never a crash", async () => {
      const visitor = browser();
      const good = device().get(await options(visitor, "login"), { userHandle: "AAAA" });
      const bad = [
        {}, { ...good, id: { $ne: "" }, rawId: { $ne: "" } }, { ...good, rawId: "other" }, { ...good, type: "password" },
        { ...good, response: null }, { ...good, response: { ...good.response, signature: "not base64!" } },
        { ...good, response: { ...good.response, clientDataJSON: "a".repeat(13000) } },
        { ...good, response: { ...good.response, userHandle: undefined } },
      ];
      for (const credential of bad) expect(await visitor.call(SIGN_IN, { json: { credential } }), 401, "PASSKEY_REJECTED");
      const junk = { ...good, response: { ...good.response, clientDataJSON: Buffer.from("{{").toString("base64url") } };
      expect(await visitor.call(SIGN_IN, { json: { credential: junk } }), 400, "PASSKEY_CHALLENGE_INVALID");
      for (const json of [{}, { credential: "x" }, { credential: [] }]) {
        assert.equal((await visitor.call(SIGN_IN, { json })).status, 400);
      }
    });

    test("a challenge signs in once, in its own browser, even when requests race", async () => {
      const { phone } = await save(withGoogle(alice));
      const first = await signIn(phone);
      assert.equal(first.status, 200);
      expect(await signIn(phone, { who: first.who, credential: first.credential }), 400, "PASSKEY_CHALLENGE_USED");
      expect(await signIn(phone, { credential: first.credential }), 400, "PASSKEY_COOKIE_MISSING");

      const visitor = browser();
      const credential = phone.get(await options(visitor, "login"));
      const race = await Promise.all([1, 2, 3, 4].map(() => browser({ ...visitor.jar }).call(SIGN_IN, { json: { credential } })));
      assert.deepEqual(race.map(({ status }) => status).sort(), [200, 400, 400, 400]);

      // A failed try uses the challenge up as well.
      const again = browser();
      const ask = await options(again, "login");
      await again.call(SIGN_IN, { json: { credential: phone.get(ask, { uv: false }) } });
      expect(await again.call(SIGN_IN, { json: { credential: phone.get(ask) } }), 400, "PASSKEY_CHALLENGE_USED");
    });

    test("counters: zero is normal for synced passkeys, going back is refused", async () => {
      const { phone: synced } = await save(withGoogle(alice));
      for (let i = 0; i < 2; i += 1) assert.equal((await signIn(synced)).status, 200);

      const { phone: key } = await save(withGoogle(alice), device({ synced: false }), "Security key");
      assert.equal((await signIn(key, { change: { counter: 5 } })).status, 200);
      assert.equal((await Passkey.findOne({ credentialId: key.id })).counter, 5);
      for (const counter of [5, 4, 0]) expect(await signIn(key, { change: { counter } }), 401, "PASSKEY_REJECTED");
      const race = await Promise.all([1, 2, 3].map(() => signIn(key, { change: { counter: 6 } })));
      assert.equal(race.filter(({ status }) => status === "fulfilled" || status === 200).length, 1);
    });

    test("registration checks the site, the device and the attestation", async () => {
      const laptop = withGoogle(alice);
      const cert = new Map([["alg", -7], ["sig", new Uint8Array(8)], ["x5c", [new Uint8Array(8)]]]);
      const cases = [
        { origin: "https://evil.example" }, { rpID: "evil.example" }, { uv: false }, { type: "webauthn.get" },
        { fmt: "packed", attStmt: cert }, { fmt: "android-safetynet", attStmt: new Map([["ver", "1"]]) },
      ];
      for (const change of cases) expect(await save(laptop, device(), "x", change), 400, "PASSKEY_INVALID");
      assert.equal(await Passkey.countDocuments(), 0);

      const odd = await save(laptop, device(), "x", { transports: ["usb", "usb", "nope", { $ne: 1 }, 5] });
      assert.deepEqual((await Passkey.findById(odd.body.data.passkey.id)).transports.toObject(), ["usb"]);
    });

    test("a registration challenge belongs to the user who asked and to that job", async () => {
      const laptop = withGoogle(alice);
      const phone = device();
      const made = phone.create(await options(laptop, "register"));
      const json = { credential: made, name: "x" };
      // The same browser, now signed in as Bob.
      const asBob = browser({ ...laptop.jar, portfolio_session: withGoogle(bob).jar.portfolio_session });
      expect(await asBob.call("/api/auth/passkeys/register/verify", { json }), 400, "PASSKEY_CHALLENGE_INVALID");
      const loginChallenge = (await options(laptop, "login")).challenge;
      const wrongJob = phone.create({ challenge: loginChallenge, user: { id: "AAAA" } });
      expect(await laptop.call("/api/auth/passkeys/register/verify", { json: { credential: wrongJob, name: "x" } }), 400, "PASSKEY_CHALLENGE_INVALID");
      assert.equal((await laptop.call("/api/auth/passkeys/register/verify", { json })).status, 201);
      expect(await laptop.call("/api/auth/passkeys/register/verify", { json }), 400, "PASSKEY_CHALLENGE_USED");
    });

    test("one passkey, one owner; ten passkeys, even when tabs race", async () => {
      const laptop = withGoogle(alice);
      const { phone } = await save(laptop);
      assert.deepEqual((await options(laptop, "register")).excludeCredentials.map(({ id }) => id), [phone.id]);
      expect(await save(laptop, phone), 409, "PASSKEY_EXISTS");
      expect(await save(withGoogle(bob), phone), 409, "PASSKEY_EXISTS");

      for (let i = 0; i < 7; i += 1) assert.equal((await save(laptop)).status, 201);
      await app.resetLimits();
      // Eight saved; five tabs each hold a good challenge for the last two seats.
      const ready = [];
      for (let i = 0; i < 5; i += 1) ready.push(device().create(await options(laptop, "register")));
      const race = await Promise.all(ready.map((credential) =>
        browser({ ...laptop.jar }).call("/api/auth/passkeys/register/verify", { json: { credential, name: "x" } })));
      assert.deepEqual(race.map(({ status }) => status).sort(), [201, 201, 409, 409, 409]);
      assert.equal(await Passkey.countDocuments({ userId: alice.id }), 10);
      expect(await laptop.call("/api/auth/passkeys/register/options"), 409, "PASSKEY_LIMIT");
    });

    test("nobody can see or change another user's passkey", async () => {
      const { body } = await save(withGoogle(alice));
      const { id } = body.data.passkey;
      const other = withGoogle(bob);
      assert.deepEqual((await other.call(LIST, { method: "GET" })).body.data.passkeys, []);
      expect(await other.call(`${LIST}/${id}`, { method: "PATCH", json: { name: "mine" } }), 404, "PASSKEY_NOT_FOUND");
      expect(await other.call(`${LIST}/${id}`, { method: "DELETE" }), 404, "PASSKEY_NOT_FOUND");
      assert.equal((await Passkey.findById(id)).name, "My phone");
      assert.equal((await browser().call(LIST, { method: "GET" })).status, 401);
    });

    test("rename and remove, and the removed passkey's sessions end", async () => {
      const laptop = withGoogle(alice);
      const { phone, body } = await save(laptop);
      const { id } = body.data.passkey;
      const renamed = await laptop.call(`${LIST}/${id}`, { method: "PATCH", json: { name: "  Work phone  " } });
      assert.equal(renamed.body.data.passkey.name, "Work phone");
      for (const name of ["", "   ", "a".repeat(51), "a\u202Eb", "a\u0000b", 5, { $ne: 1 }, undefined]) {
        assert.equal((await laptop.call(`${LIST}/${id}`, { method: "PATCH", json: { name } })).status, 400, JSON.stringify(name));
      }
      assert.equal((await laptop.call(`${LIST}/not-an-id`, { method: "DELETE" })).status, 400);

      const { who: visitor } = await signIn(phone);
      const list = (await visitor.call(LIST, { method: "GET" })).body.data;
      assert.deepEqual([list.passkeys.map(({ current }) => current), list.limit, list.confirmedForSeconds], [[true], 10, 0]);

      assert.equal((await laptop.call(`${LIST}/${id}`, { method: "DELETE" })).status, 200);
      assert.equal(await visitor.me(), null);
      assert.equal(await laptop.me(), alice.id);
      expect(await laptop.call(`${LIST}/${id}`, { method: "DELETE" }), 404, "PASSKEY_NOT_FOUND");
      expect(await signIn(phone), 401, "PASSKEY_REJECTED");
    });

    test("every change needs Google from the last ten minutes, checked each time", async () => {
      const laptop = withGoogle(alice);
      const { phone, body } = await save(laptop);
      const { id } = body.data.passkey;
      const { who: byPasskey } = await signIn(phone);
      const made = device().create(await options(laptop, "register"));
      const stale = {
        "old session": browser({ portfolio_session: alice.cookie.split("=")[1] }),
        "eleven minutes": withGoogle(alice, 660),
        "passkey session": byPasskey,
      };
      for (const [name, who] of Object.entries(stale)) {
        const tries = [
          await who.call("/api/auth/passkeys/register/options"),
          await who.call("/api/auth/passkeys/register/verify", { json: { credential: made, name: "x" } }),
          await who.call(`${LIST}/${id}`, { method: "PATCH", json: { name: "x" } }),
          await who.call(`${LIST}/${id}`, { method: "DELETE" }),
        ];
        for (const result of tries) assert.deepEqual([result.status, result.body.code], [403, "GOOGLE_CONFIRM_REQUIRED"], name);
        assert.equal((await who.call(LIST, { method: "GET" })).status, 200, "looking needs no confirmation");
      }
      assert.equal(await Passkey.countDocuments(), 1);
    });

    const googleCredential = async (who, owner, claims = {}) => {
      const { body } = await who.call("/api/auth/google/nonce");
      const { googleId, email } = await User.findById(owner.id);
      return jwt.sign({ sub: googleId, email, email_verified: true, name: "x", nonce: body.data.nonce, ...claims }, privateKey, {
        algorithm: "RS256", keyid: "k1", issuer: "https://accounts.google.com", audience: "fixture-client", expiresIn: 300,
      });
    };
    const confirm = (who, credential) => who.call("/api/auth/google/confirm", { json: { credential } });

    test("confirming with Google makes the session fresh, without a new sign-in", async () => {
      const { phone } = await save(withGoogle(alice));
      const { who } = await signIn(phone);
      await authController._test.waitForBackgroundTasks();
      emails.length = 0;
      const before = who.jar.portfolio_session;
      const users = await User.countDocuments();

      const credential = await googleCredential(who, alice);
      const result = await confirm(who, credential);
      assert.deepEqual([result.status, result.body.data], [200, { confirmedForSeconds: 600 }]);
      assert.equal(await who.me(), alice.id);
      assert.equal(await browser({ portfolio_session: before }).me(), null, "the old session ended");
      assert.ok((await who.call(LIST, { method: "GET" })).body.data.confirmedForSeconds > 590);
      assert.equal((await save(who)).status, 201);

      await authController._test.waitForBackgroundTasks();
      assert.equal(emails.length, 0);
      assert.equal(await User.countDocuments(), users);
      // Google's token works once.
      assert.equal((await confirm(who, credential)).status, 400);
    });

    test("another Google account can't confirm, and nothing changes", async () => {
      const who = withGoogle(alice, 3600);
      const before = who.jar.portfolio_session;
      expect(await confirm(who, await googleCredential(who, bob)), 403, "GOOGLE_ACCOUNT_MISMATCH");
      expect(await confirm(who, await googleCredential(who, alice, { sub: "nobody-yet", email: "new@example.test" })), 403, "GOOGLE_ACCOUNT_MISMATCH");
      assert.equal(await User.exists({ googleId: "nobody-yet" }), null);
      expect(await confirm(who, "not-a-token"), 400, "GOOGLE_CONFIRM_FAILED");
      expect(await confirm(who, await googleCredential(who, alice, { nonce: "x" })), 400, "AUTH_NONCE_INVALID");
      assert.equal(who.jar.portfolio_session, before);
      assert.equal(await who.me(), alice.id);
      assert.equal((await confirm(browser(), "x")).status, 401);
    });

    test("changing requests need the site's own origin and JSON", async () => {
      const laptop = withGoogle(alice);
      const { body } = await save(laptop);
      const changes = [
        ["POST", "/login/options"], ["POST", "/login/verify"], ["POST", "/register/options"], ["POST", "/register/verify"],
        ["PATCH", `/${body.data.passkey.id}`], ["DELETE", `/${body.data.passkey.id}`],
      ].map(([method, path]) => [method, LIST + path]).concat([["POST", "/api/auth/google/confirm"]]);
      for (const [method, path] of changes) {
        assert.equal((await laptop.call(path, { method, origin: "https://evil.example" })).status, 403, path);
        const plain = await laptop.call(path, { method, json: undefined, raw: "x=1", headers: { "Content-Type": "application/x-www-form-urlencoded" } });
        assert.equal(plain.status, 415, path);
      }
      assert.equal(await Passkey.countDocuments(), 1);
    });

    test("limits stop a flood without touching Google sign-in", async () => {
      const visitor = browser();
      const statuses = [];
      for (let i = 0; i < 21; i += 1) statuses.push((await visitor.call("/api/auth/passkeys/login/options")).status);
      assert.deepEqual([statuses[19], statuses[20]], [200, 429]);
      assert.equal((await visitor.call("/api/auth/google/nonce")).status, 200);
      assert.equal((await visitor.call("/api/auth/config", { method: "GET" })).status, 200);
    });

    test("with the switch off every route is closed and Google still works", async () => {
      const laptop = withGoogle(alice);
      process.env.PASSKEYS_ENABLED = "false";
      for (const [method, path] of [["POST", "/login/options"], ["POST", "/login/verify"], ["GET", ""], ["POST", "/register/options"]]) {
        expect(await laptop.call(LIST + path, { method }), 404, "PASSKEYS_OFF");
      }
      expect(await confirm(laptop, "x"), 404, "PASSKEYS_OFF");
      assert.equal(await laptop.me(), alice.id);
      assert.equal((await laptop.call("/api/auth/config", { method: "GET" })).body.data.passkeysEnabled, false);
    });

    test("a database failure is a 503 and keeps the session", async () => {
      const laptop = withGoogle(alice);
      const { phone } = await save(laptop);
      const { findOne, find } = Passkey;
      const down = () => { throw new Error("db down"); };
      Object.assign(Passkey, { findOne: down, find: down });
      try {
        const failed = await signIn(phone, { who: laptop });
        expect(failed, 503, "PASSKEY_UNAVAILABLE");
        assert.ok(!JSON.stringify(failed.body).includes("db down"));
        expect(await laptop.call(LIST, { method: "GET" }), 503, "PASSKEY_UNAVAILABLE");
      } finally {
        Object.assign(Passkey, { findOne, find });
      }
      assert.equal(await laptop.me(), alice.id);
    });
  });
};

run();
