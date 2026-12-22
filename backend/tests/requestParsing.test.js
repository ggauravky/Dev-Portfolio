const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const express = require("express");

const { requestParsing } = require("../middleware/requestParsing");
const { verifyWebhookSignature } = require("../services/payment/razorpayGateway");

const SECRET = "webhook-secret";

const withServer = async (t) => {
  const app = express();
  app.use(requestParsing);
  app.post("/echo", (req, res) => res.json({ body: req.body, query: req.query }));
  app.post("/webhook", (req, res) =>
    res.json({
      verified: verifyWebhookSignature({
        rawBody: req.rawBody,
        signature: req.headers["x-razorpay-signature"],
        secret: SECRET,
      }),
      body: req.body,
    })
  );
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  return `http://127.0.0.1:${server.address().port}`;
};

const post = async (url, body, headers) =>
  (await fetch(url, { method: "POST", body, headers })).json();

test("Mongo operators are stripped from JSON bodies, urlencoded bodies and queries", async (t) => {
  const base = await withServer(t);

  const json = await post(
    `${base}/echo?email[$ne]=x&page=1`,
    JSON.stringify({ email: { $gt: "" }, "a.b": 1, list: [{ $where: "1" }], name: "Asha $5.00" }),
    { "content-type": "application/json" }
  );
  assert.deepEqual(json.body, { email: {}, list: [{}], name: "Asha $5.00" });
  assert.deepEqual(json.query, { email: {}, page: "1" });

  const form = await post(`${base}/echo`, "email[$ne]=x&name=Asha", {
    "content-type": "application/x-www-form-urlencoded",
  });
  assert.deepEqual(form.body, { email: {}, name: "Asha" });
});

test("a Razorpay webhook signature still verifies when sanitizing changes the parsed body", async (t) => {
  const base = await withServer(t);
  // Odd spacing plus keys the sanitizer removes: only the original bytes match the signature.
  const raw = '{ "event":"payment.captured",  "payload":{"payment":{"entity":{"id":"pay_1","notes":{"a.b":"x","$k":"y"}}}} }';
  const sign = (value) => crypto.createHmac("sha256", SECRET).update(value).digest("hex");
  const send = (body) =>
    post(`${base}/webhook`, body, { "content-type": "application/json", "x-razorpay-signature": sign(raw) });

  const genuine = await send(raw);
  assert.equal(genuine.verified, true);
  assert.equal(genuine.body.event, "payment.captured");
  assert.deepEqual(genuine.body.payload.payment.entity, { id: "pay_1", notes: {} });

  assert.equal((await send(raw.replace("pay_1", "pay_2"))).verified, false);
});

test("server.js mounts the shared parsing chain before the API routes", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
  const parsing = source.indexOf("app.use(requestParsing)");
  assert.ok(parsing > 0);
  assert.ok(parsing < source.indexOf('app.use("/api/'));
  assert.doesNotMatch(source, /mongoSanitize\(|express\.json\(/);
});
