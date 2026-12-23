const assert = require("node:assert/strict");
const { test } = require("node:test");
const { requireSite } = require("../middleware/requireSite");
const { siteProxy } = require("../middleware/siteProxy");

const SECRET = "proxy-secret-with-more-than-32-characters";

const run = ({ headers = {}, env = {} } = {}) => {
  const saved = { ...process.env };
  Object.assign(process.env, { NODE_ENV: "production", SITE_PROXY_SECRET: SECRET }, env);
  try {
    let passed = false;
    const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    const req = { headers: { ...headers }, ip: "198.51.100.1" };
    siteProxy(req, res, () => requireSite(req, res, () => { passed = true; }));
    return { passed, status: res.code, code: res.body?.code };
  } finally {
    process.env.NODE_ENV = saved.NODE_ENV;
    process.env.SITE_PROXY_SECRET = saved.SITE_PROXY_SECRET;
    if (saved.NODE_ENV === undefined) delete process.env.NODE_ENV;
    if (saved.SITE_PROXY_SECRET === undefined) delete process.env.SITE_PROXY_SECRET;
  }
};
const site = { "x-site-client-ip": "203.0.113.9", "x-site-proxy-secret": SECRET };

test("a public form is accepted through the site and refused directly (D-200)", () => {
  assert.equal(run({ headers: site }).passed, true);
  for (const headers of [{}, { ...site, "x-site-proxy-secret": "wrong" }, { origin: "https://ggauravky.vercel.app" }]) {
    assert.deepEqual(run({ headers }), { passed: false, status: 403, code: "SITE_ONLY" });
  }
});

test("local servers, and production without the secret, keep working", () => {
  assert.equal(run({ env: { NODE_ENV: "development" } }).passed, true);
  assert.equal(run({ env: { SITE_PROXY_SECRET: "" } }).passed, true);
});

test("contact and sign-up use it; emailed links and the webhook don't", () => {
  const guarded = (router) => router.stack.filter((l) => l.route?.stack.some((s) => s.handle === requireSite)).map((l) => l.route.path);
  assert.deepEqual(guarded(require("../routes/contactRoutes")), ["/"]);
  assert.deepEqual(guarded(require("../routes/newsletterRoutes")), ["/subscribe"]);
  assert.deepEqual(guarded(require("../routes/paymentRoutes")), []);
  assert.deepEqual(guarded(require("../routes/authRoutes")), []);
});
