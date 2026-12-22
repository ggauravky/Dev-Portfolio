// Payment state machine, order idempotency and webhook claims (D-191), over HTTP
// and a real MongoDB with a fake Razorpay SDK.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { after, before, beforeEach, describe, test } = require("node:test");
const { booking, mongoAvailable, provider, startApp } = require("./helpers/mongoApp");

const run = async () => {
  const skip = (await mongoAvailable()) ? false : "no loopback MongoDB (see tests/helpers/mongoApp.js)";

  describe("payment integrity", { skip }, () => {
    let app;
    let owner;
    const PaymentTransaction = require("../models/PaymentTransaction");
    const PaymentWebhookEvent = require("../models/PaymentWebhookEvent");
    const Booking = require("../models/Booking");
    const ActivityEvent = require("../models/ActivityEvent");

    before(async () => {
      app = await startApp();
      owner = await app.createUser("owner");
    });
    after(() => app?.stop());
    beforeEach(async () => {
      provider.reset();
      await app.resetLimits();
    });

    const post = (path, json, user = owner) =>
      app.request(`/api/payment${path}`, { method: "POST", json, cookie: user.cookie });
    const createOrder = async (overrides) => {
      const { status, body } = await post("/create-order", booking(overrides));
      assert.equal(status, 201, JSON.stringify(body));
      return body.data;
    };
    const stored = (id) => PaymentTransaction.findById(id).lean();
    const paidOrder = async () => {
      const order = await createOrder();
      const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
      const { status, body } = await post("/verify", app.signCheckout(order.transactionId, payment));
      assert.equal(status, 200, JSON.stringify(body));
      return { order, payment };
    };
    const refund = (payment, amount) => ({
      ...payment, status: amount >= payment.amount ? "refunded" : "captured",
      amount_refunded: amount, refund_status: amount >= payment.amount ? "full" : "partial",
    });

    // P0-01 ------------------------------------------------------------------

    test("a browser failure report racing a capture never leaves a paid order failed", async () => {
      for (let round = 0; round < 8; round += 1) {
        await app.resetLimits();
        const order = await createOrder();
        const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
        const calls = [post("/verify", app.signCheckout(order.transactionId, payment))];
        for (let i = 0; i < 4; i += 1) calls.push(post("/failure", { transactionId: order.transactionId, code: "X" }));
        await Promise.all(calls);
        assert.equal((await stored(order.transactionId)).status, "paid", `round ${round}`);
      }
    });

    test("a stale read can't overwrite a payment that was captured in between", async (t) => {
      const order = await createOrder();
      const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
      const original = PaymentTransaction.findOne;
      const interleaved = t.mock.method(PaymentTransaction, "findOne", async function interleave(...args) {
        const document = await original.apply(this, args);
        await PaymentTransaction.updateOne({ _id: document._id }, { $set: { status: "paid", razorpayPaymentId: payment.id } });
        return document;
      });
      await post("/failure", { transactionId: order.transactionId, code: "X" });
      interleaved.mock.restore();
      assert.equal((await stored(order.transactionId)).status, "paid");
    });

    test("a refunded payment is never turned back into paid by a replayed checkout or webhook", async () => {
      const { order, payment } = await paidOrder();
      await PaymentTransaction.updateOne({ _id: order.transactionId }, { $set: { status: "refunded" } });
      await post("/verify", app.signCheckout(order.transactionId, payment));
      assert.equal((await stored(order.transactionId)).status, "refunded");
      await app.webhook("payment.captured", { payment: { entity: payment } });
      assert.equal((await stored(order.transactionId)).status, "refunded");
      await post("/failure", { transactionId: order.transactionId, code: "X" });
      assert.equal((await stored(order.transactionId)).status, "refunded");
      await app.webhook("payment.failed", { payment: { entity: { ...payment, status: "failed", captured: false } } });
      assert.equal((await stored(order.transactionId)).status, "refunded");
    });

    test("a failed attempt followed by a late capture ends up paid", async () => {
      const order = await createOrder();
      const failed = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise }, { status: "failed", captured: false });
      assert.equal((await app.webhook("payment.failed", { payment: { entity: failed } })).status, 200);
      assert.equal((await stored(order.transactionId)).status, "failed");
      const captured = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
      assert.equal((await app.webhook("payment.captured", { payment: { entity: captured } })).status, 200);
      const final = await stored(order.transactionId);
      assert.equal(final.status, "paid");
      assert.equal(final.razorpayPaymentId, captured.id);
      assert.equal(final.failureCode, "");
    });

    test("a browser can't mark an authorized payment as failed", async () => {
      const order = await createOrder();
      const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise }, { status: "authorized", captured: false });
      assert.equal((await post("/verify", app.signCheckout(order.transactionId, payment))).status, 202);
      await post("/failure", { transactionId: order.transactionId, code: "X" });
      assert.equal((await stored(order.transactionId)).status, "authorized");
    });

    test("parallel verification and webhooks fulfil the order exactly once", async () => {
      for (let round = 0; round < 5; round += 1) {
        await app.resetLimits();
        const order = await createOrder();
        const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
        const signed = app.signCheckout(order.transactionId, payment);
        const results = await Promise.all([
          post("/verify", signed), post("/verify", signed), post("/verify", signed),
          app.webhook("payment.captured", { payment: { entity: payment } }),
          app.webhook("order.paid", { payment: { entity: payment }, order: { entity: { id: order.razorpayOrderId } } }),
        ]);
        assert.deepEqual(results.map((result) => result.status), [200, 200, 200, 200, 200]);
        assert.equal(await Booking.countDocuments({ orderId: order.razorpayOrderId }), 1);
        assert.equal(await ActivityEvent.countDocuments({ eventKey: `payment-success:${order.transactionId}` }), 1);
        const first = await stored(order.transactionId);
        await app.webhook("payment.captured", { payment: { entity: payment } });
        assert.equal(+(await stored(order.transactionId)).paidAt, +first.paidAt, "paidAt must not move");
      }
    });

    test("a wrong amount, currency, order or signature is refused and changes nothing", async () => {
      const order = await createOrder();
      const base = { razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise };
      for (const overrides of [{ amount: 100 }, { currency: "USD" }]) {
        const payment = provider.addPayment(base, overrides);
        assert.equal((await post("/verify", app.signCheckout(order.transactionId, payment))).status, 422);
      }
      const foreign = provider.addPayment({ razorpayOrderId: "order_someoneelse", amountPaise: order.amountPaise });
      assert.equal((await post("/verify", app.signCheckout(order.transactionId, foreign))).status, 422);
      const good = provider.addPayment(base);
      const forged = { ...app.signCheckout(order.transactionId, good), razorpay_signature: "0".repeat(64) };
      assert.equal((await post("/verify", forged)).status, 422);
      assert.equal((await stored(order.transactionId)).status, "pending");
    });

    // P0-02 ------------------------------------------------------------------

    test("parallel identical checkouts share one gateway order", async () => {
      const checkoutKey = crypto.randomUUID();
      provider.onCreateOrder = () => new Promise((resolve) => { setTimeout(resolve, 60); });
      const results = await Promise.all(Array.from({ length: 6 }, () => post("/create-order", booking({ checkoutKey }))));
      assert.equal(provider.orders.length, 1);
      assert.equal(results.filter((result) => result.status === 201).length, 1);
      assert.ok(results.every((result) => [200, 201, 409].includes(result.status)));
      for (const result of results.filter(({ status }) => status === 409)) {
        assert.equal(result.body.code, "CHECKOUT_IN_PROGRESS");
      }
      const again = await post("/create-order", booking({ checkoutKey }));
      assert.equal(again.status, 200);
      assert.equal(again.body.data.razorpayOrderId, provider.orders[0].id);
      assert.equal(await PaymentTransaction.countDocuments({ userId: owner.id, checkoutKey }), 1);
    });

    test("the same key with different details conflicts, and another user can't reach the order", async () => {
      const checkoutKey = crypto.randomUUID();
      const first = await createOrder({ checkoutKey });
      const changed = await post("/create-order", booking({ checkoutKey, serviceSlug: "fullstack-development" }));
      assert.equal(changed.status, 409);
      assert.equal(changed.body.code, "CHECKOUT_KEY_REUSED");
      const stranger = await app.createUser("stranger");
      const other = await post("/create-order", booking({ checkoutKey }), stranger);
      assert.equal(other.status, 201);
      assert.notEqual(other.body.data.razorpayOrderId, first.razorpayOrderId);
    });

    test("paying again with the key of a paid checkout is refused", async () => {
      const checkoutKey = crypto.randomUUID();
      const order = await createOrder({ checkoutKey });
      const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
      await post("/verify", app.signCheckout(order.transactionId, payment));
      const again = await post("/create-order", booking({ checkoutKey }));
      assert.equal(again.status, 409);
      assert.equal(again.body.code, "CHECKOUT_ALREADY_PAID");
      assert.equal(again.body.transactionId, order.transactionId);
      assert.equal(provider.orders.length, 1);
    });

    test("a gateway timeout can be retried with the same key, and a new key starts a new purchase", async () => {
      const checkoutKey = crypto.randomUUID();
      provider.onCreateOrder = () => { throw Object.assign(new Error("timeout"), { code: "ETIMEDOUT" }); };
      assert.equal((await post("/create-order", booking({ checkoutKey }))).status, 502);
      provider.onCreateOrder = null;
      const retried = await post("/create-order", booking({ checkoutKey }));
      assert.equal(retried.status, 201, JSON.stringify(retried.body));
      const transaction = await PaymentTransaction.findOne({ userId: owner.id, checkoutKey }).lean();
      assert.equal(transaction.status, "pending");
      assert.equal(transaction.failureCode, "");
      const fresh = await createOrder({ checkoutKey: crypto.randomUUID() });
      assert.notEqual(fresh.razorpayOrderId, retried.body.data.razorpayOrderId);
    });

    test("a claim abandoned by a crash is taken over by exactly one retry", async () => {
      const checkoutKey = crypto.randomUUID();
      provider.onCreateOrder = () => { throw new Error("crash"); };
      await post("/create-order", booking({ checkoutKey }));
      provider.onCreateOrder = null;
      provider.orders = [];
      const filter = { userId: owner.id, checkoutKey };
      await PaymentTransaction.updateOne(filter, { $set: { status: "created", orderClaimedAt: new Date() } });
      assert.equal((await post("/create-order", booking({ checkoutKey }))).body.code, "CHECKOUT_IN_PROGRESS");
      await PaymentTransaction.updateOne(filter, { $set: { orderClaimedAt: new Date(Date.now() - 10 * 60000) } });
      await Promise.all(Array.from({ length: 4 }, () => post("/create-order", booking({ checkoutKey }))));
      assert.equal(provider.orders.length, 1);
    });

    test("support checkouts are idempotent too, with server-checked amounts", async () => {
      const checkoutKey = crypto.randomUUID();
      const body = { name: "Kind Person", phone: "9876543210", amount: 250, message: "Thanks", checkoutKey };
      const first = await post("/create-support-order", body);
      const second = await post("/create-support-order", body);
      assert.deepEqual([first.status, second.status], [201, 200]);
      assert.equal(first.body.data.razorpayOrderId, second.body.data.razorpayOrderId);
      assert.equal((await post("/create-support-order", { ...body, amount: 251 })).body.code, "CHECKOUT_KEY_REUSED");
      assert.equal((await post("/create-support-order", { ...body, amount: 1, checkoutKey: crypto.randomUUID() })).status, 400);
    });

    // P0-03 ------------------------------------------------------------------

    test("a stale or failed webhook event is reclaimed by exactly one worker", async () => {
      const { claimWebhookEvent } = require("../controllers/paymentController")._test;
      for (const seed of [{ status: "failed" }, { status: "processing", updatedAt: new Date(Date.now() - 10 * 60000) }]) {
        const eventId = crypto.randomUUID();
        await PaymentWebhookEvent.collection.insertOne({ eventId, provider: "razorpay", eventType: "payment.captured", attempts: 1, updatedAt: new Date(), ...seed });
        const claims = await Promise.all(Array.from({ length: 12 }, () => claimWebhookEvent({ eventId, eventType: "payment.captured" })));
        assert.equal(claims.filter((claim) => !claim.duplicate).length, 1, seed.status);
        assert.equal((await PaymentWebhookEvent.findOne({ eventId }).lean()).attempts, 2);
      }
    });

    test("an event another worker is still processing is not acknowledged", async () => {
      const { order, payment } = await paidOrder();
      const eventId = crypto.randomUUID();
      await PaymentWebhookEvent.create({ eventId, eventType: "payment.captured", status: "processing" });
      // A 2xx would tell Razorpay to stop retrying, losing the event if that worker dies.
      assert.equal((await app.webhook("payment.captured", { payment: { entity: payment } }, { eventId })).status, 503);
      await PaymentWebhookEvent.collection.updateOne({ eventId }, { $set: { updatedAt: new Date(Date.now() - 10 * 60000) } });
      assert.equal((await app.webhook("payment.captured", { payment: { entity: payment } }, { eventId })).status, 200);
      assert.equal((await PaymentWebhookEvent.findOne({ eventId }).lean()).status, "processed");
      assert.equal(await Booking.countDocuments({ orderId: order.razorpayOrderId }), 1);
    });

    test("a webhook that fails part-way is retried to completion; duplicates and forgeries do nothing", async (t) => {
      const order = await createOrder();
      const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
      const eventId = crypto.randomUUID();
      const payload = { payment: { entity: payment } };
      assert.equal((await app.webhook("payment.captured", payload, { eventId, secret: "wrong" })).status, 401);
      const broken = t.mock.method(Booking, "findOneAndUpdate", async () => { throw new Error("database blip"); });
      assert.equal((await app.webhook("payment.captured", payload, { eventId })).status, 500);
      broken.mock.restore();
      assert.equal((await app.webhook("payment.captured", payload, { eventId })).status, 200);
      const replay = await app.webhook("payment.captured", payload, { eventId });
      assert.equal(replay.body.duplicate, true);
      assert.equal(await Booking.countDocuments({ orderId: order.razorpayOrderId }), 1);
      assert.equal((await stored(order.transactionId)).status, "paid");
    });

    test("full and partial refunds are recorded, in any order, and never shrink", async () => {
      const partial = await paidOrder();
      await app.webhook("refund.processed", { payment: { entity: refund(partial.payment, 5000) }, refund: { entity: { id: "rfnd_1", amount: 5000 } } });
      let state = await stored(partial.order.transactionId);
      assert.deepEqual([state.status, state.amountRefundedPaise], ["paid", 5000]);
      await app.webhook("refund.processed", { payment: { entity: refund(partial.payment, 2000) }, refund: { entity: { id: "rfnd_0", amount: 2000 } } });
      assert.equal((await stored(partial.order.transactionId)).amountRefundedPaise, 5000);
      await app.webhook("refund.processed", { payment: { entity: refund(partial.payment, partial.payment.amount) }, refund: { entity: { id: "rfnd_2" } } });
      state = await stored(partial.order.transactionId);
      assert.equal(state.status, "refunded");
      assert.ok(state.refundedAt instanceof Date);

      const order = await createOrder();
      const payment = provider.addPayment({ razorpayOrderId: order.razorpayOrderId, amountPaise: order.amountPaise });
      await app.webhook("refund.processed", { payment: { entity: refund(payment, payment.amount) }, refund: { entity: { id: "rfnd_3" } } });
      await app.webhook("payment.captured", { payment: { entity: payment } });
      assert.equal((await stored(order.transactionId)).status, "refunded");
      assert.equal(await Booking.countDocuments({ orderId: order.razorpayOrderId }), 0);
    });

    test("reconciliation finds missed captures and refunds, and a dry run writes nothing", async () => {
      const { reconcilePayments } = require("../services/payment/paymentReconciliationService");
      await PaymentTransaction.deleteMany({});
      const missed = await createOrder();
      provider.addPayment({ razorpayOrderId: missed.razorpayOrderId, amountPaise: missed.amountPaise });
      const abandoned = await createOrder();
      const { order: refunded, payment } = await paidOrder();
      provider.payments.set(payment.id, refund(payment, payment.amount));

      const dry = await reconcilePayments({ minAgeMinutes: 0 });
      assert.deepEqual([dry.captured, dry.refunded, dry.applied], [1, 1, false]);
      assert.equal((await stored(missed.transactionId)).status, "pending");

      await reconcilePayments({ minAgeMinutes: 0, apply: true });
      assert.equal((await stored(missed.transactionId)).status, "paid");
      assert.equal((await stored(refunded.transactionId)).status, "refunded");
      assert.equal((await stored(abandoned.transactionId)).status, "pending");
      assert.equal(await Booking.countDocuments({ orderId: missed.razorpayOrderId }), 1);
      const second = await reconcilePayments({ minAgeMinutes: 0, apply: true });
      assert.deepEqual([second.captured, second.refunded], [0, 0]);
    });

    // Ownership ----------------------------------------------------------------

    test("another account can't read, verify, fail or download someone's payment", async () => {
      const { order, payment } = await paidOrder();
      const stranger = await app.createUser("stranger");
      const get = (path, user) => app.request(`/api/payment${path}`, { cookie: user?.cookie });
      assert.equal((await get(`/transaction/${order.transactionId}`, stranger)).status, 404);
      assert.equal((await get(`/${order.transactionId}/receipt`, stranger)).status, 404);
      assert.equal((await post("/verify", app.signCheckout(order.transactionId, payment), stranger)).status, 404);
      assert.equal((await post("/failure", { transactionId: order.transactionId }, stranger)).status, 404);
      assert.equal((await get(`/transaction/${order.transactionId}`)).status, 401);
      assert.equal((await get(`/${order.transactionId}/receipt`)).status, 401);
      assert.equal((await get(`/${order.transactionId}/receipt`, owner)).status, 200);
    });
  });
};

run();
