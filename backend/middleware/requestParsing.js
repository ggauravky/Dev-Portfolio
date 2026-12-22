const express = require("express");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");

/**
 * Body and cookie parsing, then NoSQL-operator sanitizing. Order matters:
 * the sanitizer only sees `req.body` once the parsers have filled it in.
 *
 * `req.rawBody` keeps the exact bytes received, which the Razorpay webhook
 * signature is computed over. It is a copy, so sanitizing never alters it.
 */
const requestParsing = [
  // 2 MB global limit - enough for base64 image uploads (~400 KB) with headroom.
  // Tighter per-route overrides are applied where smaller inputs are expected.
  express.json({
    limit: "2mb",
    verify: (req, res, buffer) => {
      if (buffer?.length) {
        req.rawBody = Buffer.from(buffer);
      }
    },
  }),
  express.urlencoded({ extended: true, limit: "2mb" }),
  cookieParser(),
  mongoSanitize(),
];

module.exports = { requestParsing };
