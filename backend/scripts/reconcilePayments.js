// Compares recent transactions with Razorpay and repairs missed captures,
// bookings and refunds. It reads Razorpay and MongoDB, so it needs real
// credentials. Dry run by default; add --apply to write (this also sends the
// receipt emails of payments it completes).
//
//   node scripts/reconcilePayments.js [--apply] [--days=30]

const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const connectDatabase = require("../config/database");
const { reconcilePayments } = require("../services/payment/paymentReconciliationService");
const { waitForBackgroundTasks } = require("../utils/backgroundTasks");

const main = async () => {
  const days = Number(process.argv.find((arg) => arg.startsWith("--days="))?.slice(7)) || 30;
  if (!(await connectDatabase(0))) throw new Error("MongoDB is unavailable");
  const report = await reconcilePayments({ apply: process.argv.includes("--apply"), sinceDays: days });
  await waitForBackgroundTasks({ timeoutMs: 60000 });
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length) process.exitCode = 1;
};

main()
  .catch((error) => {
    console.error(`Reconciliation failed: ${error.code || error.name}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
