// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

/**
 * Accept only a JSON request body of a bounded size. A cross-site HTML form can't
 * send application/json, and asking for it forces a CORS preflight.
 * `req.rawBody` is set by the JSON parser in server.js.
 */
const requireJson = ({ maxBytes = 16 * 1024 } = {}) => (req, res, next) => {
  if (!req.is("application/json")) {
    return res.status(415).json({
      success: false,
      message: "Content-Type must be application/json",
    });
  }

  if ((req.rawBody?.length || 0) > maxBytes) {
    return res.status(413).json({ success: false, message: "Request body is too large" });
  }

  return next();
};

module.exports = { requireJson };
