// Counts activity records without an owner, and how many can be assigned from
// their own payment or booking. Dry run by default; --apply writes userId only.
// Take a backup first. node scripts/backfillActivityOwners.js [--apply]

const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const connectDatabase = require("../config/database");
const { backfillActivityOwners } = require("../services/activityOwnershipService");

const main = async () => {
  if (!(await connectDatabase(0))) throw new Error("MongoDB is unavailable");
  console.log(JSON.stringify(await backfillActivityOwners({ apply: process.argv.includes("--apply") }), null, 2));
};

main()
  .catch((error) => {
    console.error(`Backfill failed: ${error.code || error.name}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
