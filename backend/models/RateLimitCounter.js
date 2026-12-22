const mongoose = require("mongoose");

// One document per limit, client and time window. The _id carries a keyed hash
// of the client, never an address or email. TTL removes it after the window.
const rateLimitCounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { versionKey: false }
);

module.exports = mongoose.model("RateLimitCounter", rateLimitCounterSchema);
