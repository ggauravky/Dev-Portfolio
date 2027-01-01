// Passkey storage and sessions (D-256) against a real MongoDB: unique indexes,
// racing requests, and sessions that end with their passkey.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { after, before, beforeEach, describe, test } = require("node:test");
const { mongoAvailable, startApp } = require("./helpers/mongoApp");

const run = async () => {
  const skip = (await mongoAvailable()) ? false : "no loopback MongoDB (see tests/helpers/mongoApp.js)";

  describe("passkey storage and sessions", { skip }, () => {
    const Passkey = require("../models/Passkey");
    const User = require("../models/User");
    const { consumeChallenge, issueChallenge } = require("../services/auth/passkeyChallengeService");
    const { issueSessionToken } = require("../utils/authSession");
    let app;
    let alice;
    let bob;

    before(async () => { app = await startApp(); });
    after(() => app.stop());
    beforeEach(async () => {
      process.env.PASSKEYS_ENABLED = "true";
      await Passkey.deleteMany({});
      alice = await app.createUser("alice");
      bob = await app.createUser("bob");
    });

    const save = (owner, overrides = {}) => Passkey.create({
      userId: owner.id,
      credentialId: crypto.randomBytes(24).toString("base64url"),
      publicKey: crypto.randomBytes(77),
      deviceType: "multiDevice",
      backedUp: true,
      name: "My laptop",
      slot: 0,
      ...overrides,
    });
    const openedWith = (owner, passkey) =>
      `portfolio_session=${issueSessionToken({ uid: owner.id, passkeyId: passkey._id })}`;
    const whoAmI = async (cookie) => {
      const { status, body } = await app.request("/api/auth/me", { cookie });
      return status === 200 ? body.data.user?.id || null : status;
    };
    const duplicate = (error) => error.code === 11000;

    test("a credential belongs to one user, and a seat to one passkey", async () => {
      const first = await save(alice);
      await assert.rejects(save(bob, { credentialId: first.credentialId }), duplicate);
      await assert.rejects(save(alice), duplicate);
      await save(bob);
      await assert.rejects(save(alice, { slot: 10 }), /validation/i);
      await assert.rejects(save(alice, { slot: 1.5 }), /validation/i);

      const race = await Promise.allSettled([1, 2, 3, 4].map(() => save(alice, { slot: 9 })));
      assert.equal(race.filter(({ status }) => status === "fulfilled").length, 1);
    });

    test("only the agreed fields are stored, and the key comes back unchanged", async () => {
      const publicKey = crypto.randomBytes(300);
      const { _id } = await save(alice, { publicKey, aaguid: "x", ip: "127.0.0.1" });
      const stored = await Passkey.collection.findOne({ _id });
      assert.deepEqual(Object.keys(stored).sort(), [
        "_id", "backedUp", "counter", "createdAt", "credentialId", "deviceType", "lastUsedAt",
        "name", "publicKey", "slot", "transports", "userId",
      ]);
      assert.deepEqual(Buffer.from((await Passkey.findById(_id)).publicKey), publicKey);
      assert.equal(stored.counter, 0);
    });

    test("one challenge, several requests at once: the database lets one through", async () => {
      const cookies = {};
      const { challenge } = issueChallenge({ cookies }, { cookie: (name, value) => { cookies[name] = value; } }, { purpose: "login" });
      const encoded = Buffer.from(challenge).toString("base64url");
      const results = await Promise.allSettled(
        Array.from({ length: 6 }, () => consumeChallenge({ cookies }, encoded, { purpose: "login" }))
      );
      assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
      assert.ok(results.every(({ reason }) => !reason || reason.code === "PASSKEY_CHALLENGE_USED"));
    });

    test("removing a passkey ends the sessions it opened, and no others", async () => {
      const laptop = await save(alice);
      const phone = await save(alice, { slot: 1 });
      const byLaptop = openedWith(alice, laptop);
      const byPhone = openedWith(alice, phone);
      assert.deepEqual([await whoAmI(byLaptop), await whoAmI(byPhone)], [alice.id, alice.id]);

      await Passkey.deleteOne({ _id: laptop._id });
      assert.deepEqual([await whoAmI(byLaptop), await whoAmI(byPhone), await whoAmI(alice.cookie)], [null, alice.id, alice.id]);
      assert.equal((await app.request("/api/auth/profile", { cookie: byLaptop })).status, 401);

      // A new passkey in the freed seat must not bring the old session back.
      await save(alice);
      assert.equal(await whoAmI(byLaptop), null);
    });

    test("a passkey session needs its own user's passkey, a live user and the switch on", async () => {
      const passkey = await save(alice);
      assert.equal(await whoAmI(openedWith(bob, passkey)), null);

      const cookie = openedWith(alice, passkey);
      process.env.PASSKEYS_ENABLED = "false";
      assert.deepEqual([await whoAmI(cookie), await whoAmI(alice.cookie)], [null, alice.id]);
      process.env.PASSKEYS_ENABLED = "true";

      await User.deleteOne({ _id: alice.id });
      assert.equal(await whoAmI(cookie), null);
    });

    test("when passkeys can't be looked up, the visitor is not signed out", async () => {
      const cookie = openedWith(alice, await save(alice));
      const { exists } = Passkey;
      Passkey.exists = async () => { throw new Error("db down"); };
      try {
        const answer = await app.request("/api/auth/me", { cookie });
        assert.equal(answer.status, 503);
        assert.equal(answer.headers.get("set-cookie"), null);
        assert.equal(await whoAmI(alice.cookie), alice.id, "Google sessions never ask about passkeys");
      } finally {
        Passkey.exists = exists;
      }
    });
  });
};

run();
