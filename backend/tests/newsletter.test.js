const assert = require("node:assert/strict");
const { test } = require("node:test");
const Newsletter = require("../models/Newsletter");
const { unsubscribe } = require("../controllers/newsletterController");
const { issueNewsletterToken } = require("../services/newsletter/newsletterTokens");

process.env.AUTH_JWT_SECRET ||= "newsletter-test-secret-with-more-than-32-characters";

const call = async (t, token) => {
  const writes = [];
  t.mock.method(Newsletter, "updateOne", async (...args) => { writes.push(args); });
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
  await unsubscribe({ body: { token } }, res);
  return { code: res.code, writes };
};

test("an unsubscribe link from an old email still works (D-207)", async (t) => {
  const token = issueNewsletterToken("unsubscribe", "reader@example.test", { now: Date.now() - 400 * 24 * 3600 * 1000 });
  const { code, writes } = await call(t, token);
  assert.equal(code, 200);
  assert.deepEqual(writes[0][0], { email: "reader@example.test", subscribed: true });
  assert.equal(writes[0][1].$set.subscribed, false);
});

test("a changed, wrong-purpose or missing token changes nothing", async (t) => {
  const good = issueNewsletterToken("unsubscribe", "reader@example.test");
  for (const token of [`${good}x`, "", null, undefined, { $gt: "" }, [good], issueNewsletterToken("confirm", "reader@example.test")]) {
    assert.deepEqual(await call(t, token), { code: 400, writes: [] }, JSON.stringify(token));
  }
});

test("only unsubscribing is open: no sign-up, no contact form", () => {
  const open = (router) => router.stack.filter((l) => l.route).flatMap((l) => Object.keys(l.route.methods).map((m) => `${m} ${l.route.path}`));
  assert.deepEqual(open(require("../routes/newsletterRoutes")), ["post /unsubscribe", "get /stats"]);
  assert.deepEqual(open(require("../routes/contactRoutes")), ["get /", "get /stats"]);
});
