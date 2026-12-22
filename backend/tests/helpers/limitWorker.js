// A second "instance" for the shared-limit test: its own process, same database.
const mongoose = require("mongoose");
const { takeSharedLimit } = require("../../services/sharedLimitService");

const [uri, dbName, attempts] = process.argv.slice(2);
mongoose
  .connect(uri, { dbName })
  .then(() => Promise.all(Array.from({ length: Number(attempts) }, () =>
    takeSharedLimit({ name: "two-processes", subject: "same-client", windowMs: 3600 * 1000, limit: 10 }))))
  .then((results) => console.log(results.filter((result) => result.allowed).length))
  .finally(() => mongoose.disconnect());
