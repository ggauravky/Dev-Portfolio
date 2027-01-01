// Real MongoDB + the real routers, for tests that mocks can't answer (races,
// unique indexes, atomic claims). Razorpay, email and Cloudinary are faked.
//
// It only ever connects to a loopback test server. Start one with:
//   mongod --dbpath <empty dir> --port 39173 --bind_ip 127.0.0.1
// Without a server these tests skip, unless REQUIRE_TEST_MONGO=1 (CI sets it).

const crypto = require("node:crypto");
const { once } = require("node:events");

const TEST_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:39173";
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(TEST_URI)) {
  throw new Error("Tests only run against a loopback MongoDB");
}

const ORIGIN = process.env.TEST_SITE_ORIGIN || "http://localhost:5173";
const KEY_SECRET = "fixture-key-secret";
const WEBHOOK_SECRET = "fixture-webhook-secret";

Object.assign(process.env, {
  NODE_ENV: "test",
  LOG_LEVEL: "silent",
  AUTH_JWT_SECRET: "fixture-auth-secret-0123456789-abcdef",
  GOOGLE_CLIENT_ID: "fixture-client",
  FRONTEND_URL: ORIGIN,
  RAZORPAY_ENABLED: "true",
  RAZORPAY_KEY_ID: "rzp_test_fixture",
  RAZORPAY_KEY_SECRET: KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET: WEBHOOK_SECRET,
  EMAIL_ENABLED: "false",
});

// A stand-in for the Razorpay SDK, installed before anything requires it.
const provider = {
  orders: [],
  payments: new Map(),
  onCreateOrder: null,
  onFetchPayment: null,
  onFetchOrderPayments: null,
  reset() {
    this.orders = [];
    this.payments = new Map();
    this.onCreateOrder = null;
    this.onFetchPayment = null;
    this.onFetchOrderPayments = null;
  },
  addPayment(order, overrides = {}) {
    const payment = {
      id: `pay_${crypto.randomBytes(8).toString("hex")}`,
      entity: "payment",
      order_id: order.id || order.razorpayOrderId,
      amount: order.amount && order.id ? order.amount : order.amountPaise,
      currency: "INR",
      status: "captured",
      captured: true,
      amount_refunded: 0,
      refund_status: null,
      ...overrides,
    };
    this.payments.set(payment.id, payment);
    return payment;
  },
};

class FakeRazorpay {
  constructor() {
    this.orders = {
      create: async (input) => {
        const order = { id: `order_${crypto.randomBytes(8).toString("hex")}`, ...input };
        provider.orders.push(order);
        await provider.onCreateOrder?.(order);
        return order;
      },
      fetchPayments: async (orderId) => {
        await provider.onFetchOrderPayments?.(orderId);
        return { items: [...provider.payments.values()].filter((payment) => payment.order_id === orderId) };
      },
    };
    this.payments = {
      fetch: async (id) => {
        await provider.onFetchPayment?.(id);
        const payment = provider.payments.get(id);
        if (!payment) throw Object.assign(new Error("not found"), { statusCode: 400 });
        return { ...payment };
      },
    };
  }
}
const razorpayPath = require.resolve("razorpay");
require.cache[razorpayPath] = { id: razorpayPath, filename: razorpayPath, loaded: true, exports: FakeRazorpay };

const mongoose = require("mongoose");

let availability;
const mongoAvailable = async () => {
  availability ??= (async () => {
    const client = new mongoose.mongo.MongoClient(TEST_URI, { serverSelectionTimeoutMS: 1500 });
    try {
      await client.connect();
      return true;
    } catch (error) {
      if (process.env.REQUIRE_TEST_MONGO === "1") throw error;
      return false;
    } finally {
      await client.close();
    }
  })();
  return availability;
};

/** Connect to a throwaway database and serve the real routers. */
const startApp = async () => {
  const express = require("express");
  const { RateLimiter } = require("../../middleware/rateLimiter");
  const { requestParsing } = require("../../middleware/requestParsing");
  const { corsOrigin } = require("../../config/trustedOrigins");
  const dbName = `portfolio_test_${crypto.randomBytes(6).toString("hex")}`;
  await mongoose.connect(TEST_URI, { dbName, serverSelectionTimeoutMS: 4000 });

  const app = express();
  app.use(require("cors")({ origin: corsOrigin, credentials: true }));
  app.use(requestParsing);
  app.set("trust proxy", 1);
  app.use("/api/contact", require("../../routes/contactRoutes"));
  app.use("/api/newsletter", require("../../routes/newsletterRoutes"));
  app.use("/api/auth", require("../../routes/authRoutes"));
  app.use("/api/blog", require("../../routes/blogSupportRoutes"));
  app.use("/api/activity", require("../../routes/activityRoutes"));
  app.use("/api/payment", require("../../routes/paymentRoutes"));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    return res.status(error.status || 500).json({ success: false, message: error.message });
  });
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;

  const request = async (path, { method = "GET", json, raw, cookie, origin = ORIGIN, headers = {} } = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(origin ? { Origin: origin } : {}),
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : raw,
    });
    const text = await response.text();
    let body = null;
    try { body = JSON.parse(text); } catch { body = text; }
    return { status: response.status, body, headers: response.headers };
  };

  const createUser = async (name = "user") => {
    const User = require("../../models/User");
    const { issueSessionToken } = require("../../utils/authSession");
    const id = crypto.randomBytes(5).toString("hex");
    const user = await User.create({
      googleId: `google-${id}`, email: `${name}-${id}@example.test`, name, displayName: name, emailVerified: true,
    });
    return { user, id: String(user._id), cookie: `portfolio_session=${issueSessionToken({ uid: String(user._id) })}` };
  };

  const webhook = (event, payload, { eventId = crypto.randomUUID(), secret = WEBHOOK_SECRET } = {}) => {
    const raw = JSON.stringify({ event, payload });
    return request("/api/payment/webhook/razorpay", {
      method: "POST",
      raw,
      origin: null,
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-event-id": eventId,
        "x-razorpay-signature": crypto.createHmac("sha256", secret).update(raw).digest("hex"),
      },
    });
  };

  const signCheckout = (transactionId, payment) => ({
    transactionId,
    razorpay_order_id: payment.order_id,
    razorpay_payment_id: payment.id,
    razorpay_signature: crypto.createHmac("sha256", KEY_SECRET).update(`${payment.order_id}|${payment.id}`).digest("hex"),
  });

  return {
    base,
    request,
    createUser,
    webhook,
    signCheckout,
    base,
    async resetLimits() {
      for (const limiter of RateLimiter.instances) limiter.ipHits.clear();
      await require("../../models/RateLimitCounter").deleteMany({});
    },
    async stop() {
      const { waitForBackgroundTasks } = require("../../utils/backgroundTasks");
      await waitForBackgroundTasks();
      await new Promise((resolve) => server.close(resolve));
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    },
  };
};

const booking = (overrides = {}) => ({
  serviceSlug: "frontend-development",
  name: "Test User",
  phone: "9876543210",
  preferredDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
  preferredTime: "10:00",
  projectBrief: "A small site.",
  ...overrides,
});

module.exports = { ORIGIN, TEST_URI, booking, mongoAvailable, mongoose, provider, startApp };
