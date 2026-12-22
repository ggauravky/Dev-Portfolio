// Ownership, shared limits, browser-origin checks, sign-out, avatars, article
// registry and newsletter (D-191 to D-193), over HTTP and a real MongoDB.

const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const path = require("node:path");
const { promisify } = require("node:util");
const { after, before, beforeEach, describe, test } = require("node:test");
const { ORIGIN, TEST_URI, booking, mongoAvailable, mongoose, provider, startApp } = require("./helpers/mongoApp");

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const pngWith = ({ width = 1, height = 1, animated = false }) => {
  const image = Buffer.from(PNG);
  image.writeUInt32BE(width, 16);
  image.writeUInt32BE(height, 20);
  if (!animated) return image;
  const chunk = Buffer.alloc(20);
  chunk.writeUInt32BE(8, 0);
  chunk.write("acTL", 4, "latin1");
  return Buffer.concat([image.subarray(0, 33), chunk, image.subarray(33)]);
};

const run = async () => {
  const skip = (await mongoAvailable()) ? false : "no loopback MongoDB (see tests/helpers/mongoApp.js)";

  describe("access control", { skip }, () => {
    let app;
    let alice;
    let bob;
    const ActivityEvent = require("../models/ActivityEvent");
    const BlogPost = require("../models/BlogPost");
    const Contact = require("../models/Contact");
    const Newsletter = require("../models/Newsletter");
    const PaymentTransaction = require("../models/PaymentTransaction");
    const RateLimitCounter = require("../models/RateLimitCounter");
    const SpentAuthToken = require("../models/SpentAuthToken");
    const Support = require("../models/Support");
    const email = require("../utils/email");
    const { waitForBackgroundTasks } = require("../utils/backgroundTasks");
    const { issueNewsletterToken } = require("../services/newsletter/newsletterTokens");

    before(async () => {
      app = await startApp();
      [alice, bob] = await Promise.all([app.createUser("alice"), app.createUser("bob")]);
    });
    after(() => app?.stop());
    beforeEach(async () => {
      provider.reset();
      await app.resetLimits();
    });

    describe("activity ownership (P0-04)", () => {
      const history = (user, query = "") => app.request(`/api/activity/my${query}`, { cookie: user.cookie });

      test("records are matched by account ID, never by a shared or inherited email", async () => {
        await ActivityEvent.create([
          { eventKey: "own", actionType: "service_booking", userId: bob.id, userEmail: bob.user.email, title: "Bob's own" },
          { eventKey: "ownerless", actionType: "service_booking", userId: null, userEmail: bob.user.email, title: "Old owner of this address" },
          { eventKey: "foreign", actionType: "service_booking", userId: alice.id, userEmail: bob.user.email, title: "Alice's" },
        ]);
        const { status, body } = await history(bob);
        assert.equal(status, 200);
        const items = JSON.stringify(body);
        assert.match(items, /Bob's own/);
        assert.doesNotMatch(items, /Old owner|Alice's/);
        assert.equal((await app.request("/api/activity/my")).status, 401);
      });

      test("only safe metadata leaves the server", async () => {
        await ActivityEvent.create({
          eventKey: "meta", actionType: "service_booking", userId: alice.id, userEmail: alice.user.email, title: "Meta",
          metadata: { receiptNumber: "R-1", internalNote: "private", ipAddress: "203.0.113.9" },
        });
        const text = JSON.stringify((await history(alice)).body);
        assert.match(text, /R-1/);
        assert.doesNotMatch(text, /internalNote|203\.0\.113\.9/);
      });

      test("the cursor pages without gaps and rejects nonsense", async () => {
        const carol = await app.createUser("carol");
        await ActivityEvent.create([1, 2, 3].map((n) => ({
          eventKey: `page-${n}`, actionType: "service_booking", userId: carol.id, userEmail: carol.user.email, title: `Page ${n}`,
          createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, 0, n * 100)),
        })));
        const first = (await history(carol, "?limit=1")).body;
        const cursor = first.pagination?.nextCursor || first.data?.nextCursor || JSON.stringify(first).match(/"nextCursor":"([^"]+)"/)[1];
        const second = JSON.stringify((await history(carol, `?limit=1&cursor=${encodeURIComponent(cursor)}`)).body);
        assert.match(JSON.stringify(first), /Page 3/);
        assert.match(second, /Page 2/);
        assert.equal((await history(carol, "?cursor=not-a-date")).status, 400);
      });

      test("the backfill assigns only what a payment proves, and a dry run writes nothing", async () => {
        const { backfillActivityOwners } = require("../services/activityOwnershipService");
        await ActivityEvent.deleteMany({ userId: null });
        const order = await app.request("/api/payment/create-order", { method: "POST", json: booking(), cookie: alice.cookie });
        const transaction = await PaymentTransaction.findById(order.body.data.transactionId);
        await ActivityEvent.create([
          { eventKey: "provable", actionType: "service_booking", userEmail: bob.user.email, title: "x", orderId: transaction.razorpayOrderId },
          { eventKey: "unprovable", actionType: "service_booking", userEmail: bob.user.email, title: "y" },
        ]);
        assert.deepEqual(await backfillActivityOwners(), { applied: false, withoutOwner: 2, provable: 1, leftHidden: 1 });
        assert.equal((await ActivityEvent.findOne({ eventKey: "provable" })).userId ?? null, null);
        await backfillActivityOwners({ apply: true });
        assert.equal(String((await ActivityEvent.findOne({ eventKey: "provable" })).userId), alice.id);
        assert.equal((await ActivityEvent.findOne({ eventKey: "unprovable" })).userId ?? null, null);
      });
    });

    describe("shared limits (P1-05)", () => {
      test("two processes share one limit under concurrency", async () => {
        const worker = () => promisify(execFile)(process.execPath, [
          path.join(__dirname, "helpers/limitWorker.js"), TEST_URI, mongoose.connection.name, "25",
        ]);
        const allowed = (await Promise.all([worker(), worker()])).map(({ stdout }) => Number(stdout));
        assert.equal(allowed[0] + allowed[1], 10, `allowed ${allowed}`);
      });

      test("clearing the in-memory limits, as a restart does, doesn't clear the shared one", async () => {
        const { RateLimiter } = require("../middleware/rateLimiter");
        const statuses = [];
        for (let attempt = 0; attempt < 22; attempt += 1) {
          for (const limiter of RateLimiter.instances) limiter.ipHits.clear();
          const response = await app.request("/api/newsletter/confirm", { method: "POST", json: { token: "x" } });
          statuses.push(response.status);
          if (response.status === 429) assert.ok(Number(response.headers.get("retry-after")) > 0);
        }
        assert.deepEqual([statuses.filter((s) => s === 400).length, statuses.filter((s) => s === 429).length], [20, 2]);
      });

      test("a made-up X-Forwarded-For entry doesn't buy a new allowance", async () => {
        const statuses = [];
        for (let attempt = 0; attempt < 22; attempt += 1) {
          const { status } = await app.request("/api/newsletter/confirm", {
            method: "POST", json: { token: "x" }, headers: { "X-Forwarded-For": `198.51.100.${attempt}, 203.0.113.7` },
          });
          statuses.push(status);
        }
        assert.ok(statuses.includes(429));
      });

      test("counters hold no address and expire", async () => {
        await app.request("/api/newsletter/confirm", { method: "POST", json: { token: "x" } });
        const [counter] = await RateLimitCounter.find().lean();
        assert.doesNotMatch(JSON.stringify(counter), /127\.0\.0\.1/);
        assert.ok(counter.expiresAt > new Date());
        const indexes = await RateLimitCounter.collection.indexes();
        assert.ok(indexes.some((index) => index.expireAfterSeconds === 0));
      });

      test("a database error lets the request through to the in-memory limits", async (t) => {
        const { takeSharedLimit } = require("../services/sharedLimitService");
        t.mock.method(RateLimitCounter, "findOneAndUpdate", () => ({ lean: async () => { throw new Error("down"); } }));
        assert.equal((await takeSharedLimit({ name: "n", subject: "s", windowMs: 1000, limit: 0 })).allowed, true);
      });

      test("IPv6 clients are grouped by /64", () => {
        const { networkOf } = require("../utils/clientNetwork");
        assert.equal(networkOf("2001:db8:1:2:aaaa::1"), networkOf("2001:db8:1:2:bbbb:0:0:9"));
        assert.notEqual(networkOf("2001:db8:1:2::1"), networkOf("2001:db8:1:3::1"));
        assert.equal(networkOf("::ffff:203.0.113.7"), "203.0.113.7");
        assert.equal(networkOf("::1"), "0:0:0:0::/64");
        assert.equal(networkOf("junk"), "unknown");
      });
    });

    describe("browser mutations need a trusted origin and JSON (P1-07)", () => {
      const routes = [
        "/api/contact", "/api/newsletter/subscribe", "/api/newsletter/confirm", "/api/newsletter/unsubscribe", "/api/blog/support",
        "/api/payment/create-order", "/api/payment/create-support-order", "/api/payment/verify", "/api/payment/failure", "/api/auth/logout",
      ];
      for (const route of routes) {
        test(route, async (t) => {
          const { cookie } = await app.createUser("mallet");
          const send = (options) => app.request(route, { method: "POST", cookie, json: {}, ...options });
          // Development tools may leave Origin out; production may not.
          process.env.NODE_ENV = "production";
          t.after(() => { process.env.NODE_ENV = "test"; });
          process.env.AUTH_ALLOWED_ORIGINS = ORIGIN;
          assert.equal((await send({ origin: null })).status, 403, "missing origin");
          assert.equal((await send({ origin: "https://evil.example" })).status, 403, "foreign origin");
          assert.equal((await send({ origin: `${ORIGIN}.evil.example` })).status, 403, "look-alike origin");
          const form = await send({ json: undefined, raw: "a=1", headers: { "Content-Type": "application/x-www-form-urlencoded" } });
          assert.equal(form.status, 415, "form post");
        });
      }
    });

    describe("sign-out (P1-06)", () => {
      const logout = (cookie) => app.request("/api/auth/logout", { method: "POST", json: {}, cookie });
      const profile = async (cookie) => (await app.request("/api/auth/profile", { cookie })).status;

      test("a copied cookie stops working, and other sessions keep working", async () => {
        const session = await app.createUser("dana");
        const other = `portfolio_session=${require("../utils/authSession").issueSessionToken({ uid: session.id })}`;
        assert.equal(await profile(session.cookie), 200);
        const response = await logout(session.cookie);
        assert.equal(response.status, 200);
        assert.equal(response.body.data.revoked, true);
        assert.match(response.headers.get("set-cookie"), /portfolio_session=;/);
        assert.equal(await profile(session.cookie), 401);
        assert.equal(await profile(other), 200);
      });

      test("when the write fails, the answer says so and the session is refused at once", async (t) => {
        const session = await app.createUser("erin");
        const failing = t.mock.method(SpentAuthToken, "create", async () => { throw new Error("down"); });
        const response = await logout(session.cookie);
        assert.equal(response.status, 200);
        assert.equal(response.body.data.revoked, false);
        assert.match(response.headers.get("set-cookie"), /portfolio_session=;/);
        assert.equal(await profile(session.cookie), 401);
        failing.mock.restore();
      });

      test("the write is bounded in time and retried until it is stored", async () => {
        const { endSession } = require("../services/auth/sessionRevocationService");
        const { verifySessionToken } = require("../utils/authSession");
        const token = (await app.createUser("finn")).cookie.split("=")[1];
        let calls = 0;
        const Model = { create: (doc) => { calls += 1; return calls === 1 ? new Promise(() => {}) : SpentAuthToken.create(doc); } };
        assert.deepEqual(await endSession(token, { Model, attemptTimeoutMs: 40, retryDelaysMs: [20] }), { pending: true });
        await new Promise((resolve) => setTimeout(resolve, 200));
        assert.equal(calls, 2);
        assert.ok(await SpentAuthToken.exists({ _id: `session:${verifySessionToken(token).jti}` }));
      });
    });

    describe("avatars (P1-09)", () => {
      const { _test: profileTest } = require("../controllers/profileController");
      const upload = (buffer, type = "image/png", name = "a.png") => {
        const form = new FormData();
        form.append("avatar", new Blob([buffer], { type }), name);
        return app.request("/api/auth/profile/avatar", { method: "POST", raw: form, cookie: alice.cookie });
      };
      let uploads;
      let removed;
      beforeEach(() => {
        uploads = 0;
        removed = [];
        profileTest.setDependencies({
          uploadAvatar: async () => ({ url: `https://res.cloudinary.com/x/${++uploads}.png`, publicId: `p${uploads}` }),
          deleteAvatar: async (id) => { removed.push(id); },
        });
      });
      after(() => profileTest.resetDependencies());

      test("a real image is accepted", async () => {
        const response = await upload(PNG);
        assert.equal(response.status, 200, JSON.stringify(response.body));
        assert.equal(uploads, 1);
      });

      const rejected = {
        "HTML named as a PNG": [Buffer.from("<!doctype html><script>alert(1)</script>".padEnd(200)), "AVATAR_CONTENT_INVALID"],
        "SVG with a script": [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'.padEnd(200)), "AVATAR_CONTENT_INVALID"],
        "a PNG header with nothing after it": [Buffer.concat([PNG.subarray(0, 33), Buffer.alloc(100)]), "AVATAR_CONTENT_INVALID"],
        "a decompression bomb": [pngWith({ width: 11000, height: 11000 }), "AVATAR_DIMENSIONS_TOO_LARGE"],
        "an animated PNG": [pngWith({ animated: true }), "AVATAR_ANIMATED"],
      };
      for (const [name, [buffer, code]] of Object.entries(rejected)) {
        test(`${name} is rejected before it reaches Cloudinary`, async () => {
          const response = await upload(buffer);
          assert.equal(response.status, 400);
          assert.equal(response.body.code, code);
          assert.equal(uploads, 0);
        });
      }

      test("an image that couldn't be saved to the profile is removed again", async (t) => {
        const failing = t.mock.method(require("../models/User"), "findByIdAndUpdate", () => { throw new Error("down"); });
        const response = await upload(PNG);
        failing.mock.restore();
        assert.equal(response.status, 500);
        assert.deepEqual(removed, ["p1"]);
      });
    });

    describe("article support (P1-10)", () => {
      const registry = require("../data/blogRegistry.json");
      const slug = "uber-system-design";
      const support = (user, body) => app.request("/api/blog/support", { method: "POST", json: body, cookie: user.cookie });

      test("unknown articles are refused and create nothing", async () => {
        assert.equal((await support(alice, { slug: "made-up-article", title: "Spam", content: "x" })).status, 404);
        assert.equal((await support(alice, { slug: "constructor" })).status, 404);
        assert.equal(await BlogPost.countDocuments(), 0);
      });

      test("the first supporter can't choose the title, and parallel supports count once each", async () => {
        const responses = await Promise.all([
          ...Array.from({ length: 5 }, () => support(alice, { slug, title: "Defaced", content: "<script>" })),
          ...Array.from({ length: 5 }, () => support(bob, { slug, title: "Defaced" })),
        ]);
        assert.deepEqual([...new Set(responses.map((r) => r.status))], [200]);
        const posts = await BlogPost.find({ slug }).lean();
        assert.equal(posts.length, 1);
        assert.equal(posts[0].title, registry[slug]);
        assert.doesNotMatch(posts[0].content, /script/);
        assert.equal(posts[0].supportCount, 2);
        assert.equal(await Support.countDocuments({ blogPostId: posts[0]._id }), 2);
      });

      test("a count that drifted low repairs itself", async () => {
        await BlogPost.updateOne({ slug }, { $set: { supportCount: 0 } });
        await support(alice, { slug });
        assert.equal((await BlogPost.findOne({ slug })).supportCount, 2);
      });
    });

    describe("newsletter (P1-11)", () => {
      let sent;
      beforeEach(async (t) => {
        sent = [];
        await Newsletter.deleteMany({});
        t.mock?.reset?.();
      });
      const withEmail = (t) => {
        t.mock.method(email, "isEmailConfigured", () => true);
        t.mock.method(email, "sendNewsletterLinkEmail", async (mail) => { sent.push(mail); return { sent: true }; });
        t.mock.method(email, "sendNewsletterThankYouEmail", async (mail) => { sent.push({ ...mail, purpose: "welcome" }); return { sent: true }; });
      };
      const post = async (action, json) => {
        const response = await app.request(`/api/newsletter/${action}`, { method: "POST", json });
        await waitForBackgroundTasks();
        return response;
      };
      const tokenIn = (mail) => mail.url.split("=")[1];
      const reader = "reader@example.test";

      test("a third party can't subscribe or unsubscribe someone, and learns nothing", async (t) => {
        withEmail(t);
        await Newsletter.create({ email: "member@example.test", subscribed: true });
        const known = await post("subscribe", { email: "member@example.test" });
        const unknown = await post("subscribe", { email: reader });
        assert.deepEqual([known.status, known.body], [unknown.status, unknown.body]);
        assert.equal(await Newsletter.countDocuments({ email: reader }), 0);
        assert.deepEqual(sent.map((mail) => mail.email), [reader]);

        const leaveKnown = await post("unsubscribe", { email: "member@example.test" });
        const leaveUnknown = await post("unsubscribe", { email: "nobody@example.test" });
        assert.deepEqual([leaveKnown.status, leaveKnown.body], [leaveUnknown.status, leaveUnknown.body]);
        assert.equal((await Newsletter.findOne({ email: "member@example.test" })).subscribed, true);
        assert.deepEqual(sent.map((mail) => mail.email), [reader, "member@example.test"]);
      });

      test("confirm, replay, unsubscribe, and an old link can't resubscribe", async (t) => {
        withEmail(t);
        await post("subscribe", { email: reader });
        const token = tokenIn(sent[0]);
        assert.match(sent[0].url, /^http:\/\/localhost:5173\/blog#newsletter-confirm=/);
        const both = await Promise.all([post("confirm", { token }), post("confirm", { token })]);
        assert.deepEqual(both.map((r) => r.status), [200, 200]);
        assert.equal(await Newsletter.countDocuments({ email: reader, subscribed: true }), 1);
        assert.equal(sent.filter((mail) => mail.purpose === "welcome").length, 1);

        const leave = sent.find((mail) => mail.purpose === "welcome").unsubscribeUrl.split("=")[1];
        assert.equal((await post("unsubscribe", { token: leave })).status, 200);
        assert.equal((await Newsletter.findOne({ email: reader })).subscribed, false);
        assert.equal((await post("confirm", { token })).status, 400);
        assert.equal((await Newsletter.findOne({ email: reader })).subscribed, false);
      });

      test("tampered, expired, wrong-purpose and non-text tokens are refused", async () => {
        const good = issueNewsletterToken("confirm", reader);
        const forged = `${Buffer.from(JSON.stringify({ p: "confirm", e: "victim@example.test", i: 9e9 })).toString("base64url")}.${good.split(".")[1]}`;
        const bad = [
          forged, `${good}x`, "", null, { $gt: "" }, [good],
          issueNewsletterToken("confirm", reader, { now: Date.now() - 49 * 3600 * 1000 }),
          issueNewsletterToken("unsubscribe", reader),
        ];
        for (const token of bad) assert.equal((await post("confirm", { token })).status, 400, JSON.stringify(token));
        assert.equal((await post("unsubscribe", { token: good })).status, 400);
        assert.equal(await Newsletter.countDocuments(), 0);
      });

      test("one address gets at most three emails a day", async (t) => {
        withEmail(t);
        for (let attempt = 0; attempt < 5; attempt += 1) assert.equal((await post("subscribe", { email: reader })).status, 200);
        assert.equal(sent.length, 3);
      });

      test("without email it says so, and arrays aren't accepted as an address", async (t) => {
        assert.equal((await post("subscribe", { email: reader })).status, 503);
        withEmail(t);
        assert.equal((await post("subscribe", { email: [reader, "b@example.test"] })).status, 400);
        assert.equal(sent.length, 0);
      });
    });

    test("a contact message stores the proxy-verified address, not a claimed one", async () => {
      const response = await app.request("/api/contact", {
        method: "POST",
        headers: { "X-Forwarded-For": "1.2.3.4, 203.0.113.7" },
        json: { name: "Test Person", email: "person@example.test", subject: "A subject", message: "A message that is long enough." },
      });
      assert.equal(response.status, 201, JSON.stringify(response.body));
      assert.equal((await Contact.findOne().lean()).ipAddress, "203.0.113.7");
    });
  });
};

run();
