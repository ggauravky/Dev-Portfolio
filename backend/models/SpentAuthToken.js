// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

const mongoose = require("mongoose");

// One-way ledger of auth identifiers that must never be accepted again:
//   nonce:<sha256>  a Google sign-in nonce that has been used
//   session:<jti>   a session that was signed out before it expired
// The identifier is the _id, so uniqueness is atomic and needs no extra index.
// The TTL index only cleans up entries whose token has expired anyway.
const spentAuthTokenSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true, maxlength: 120 },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { versionKey: false }
);

module.exports = mongoose.model("SpentAuthToken", spentAuthTokenSchema);
