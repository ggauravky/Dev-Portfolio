// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

const mongoose = require("mongoose");

const MAX_PASSKEYS_PER_USER = 10;

// One saved passkey (D-256). It lives apart from User, so nothing here can get in
// the way of Google sign-in. Sessions opened with a passkey name its _id, and
// deleting the record ends them.
const passkeySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // base64url. WebAuthn allows up to 1023 bytes.
    credentialId: { type: String, required: true, maxlength: 1364, unique: true },
    publicKey: { type: Buffer, required: true },
    // Synced passkeys always report 0.
    counter: { type: Number, required: true, min: 0, default: 0 },
    transports: { type: [String], default: [] },
    deviceType: { type: String, enum: ["singleDevice", "multiDevice"], required: true },
    backedUp: { type: Boolean, required: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    // A seat from 0 to 9. The unique index below makes the limit hold even when
    // two tabs add a passkey at the same moment.
    slot: {
      type: Number,
      required: true,
      min: 0,
      max: MAX_PASSKEYS_PER_USER - 1,
      validate: Number.isInteger,
    },
    createdAt: { type: Date, default: Date.now },
    lastUsedAt: { type: Date, default: null },
  },
  { versionKey: false }
);

passkeySchema.index({ userId: 1, slot: 1 }, { unique: true });

module.exports = mongoose.model("Passkey", passkeySchema);
module.exports.MAX_PASSKEYS_PER_USER = MAX_PASSKEYS_PER_USER;
