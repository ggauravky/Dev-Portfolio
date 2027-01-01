// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Adding, renaming or removing a passkey needs a Google sign-in from the last ten
// minutes (D-256). A passkey sign-in never counts, and neither does a session from
// before this was recorded.

const RECENT_GOOGLE_SECONDS = 10 * 60;
const CLOCK_SKEW_SECONDS = 60; // another server's clock may run a little ahead

/** When the current Google confirmation runs out, in ms, or 0 if there is none. */
const googleFreshUntil = (session, now = Date.now()) => {
  const at = session?.googleAuthAt;
  if (!Number.isFinite(at) || session.passkeyId) return 0;
  const age = now / 1000 - at;
  return age >= -CLOCK_SKEW_SECONDS && age < RECENT_GOOGLE_SECONDS ? (at + RECENT_GOOGLE_SECONDS) * 1000 : 0;
};

/** Runs after requireAuth, which sets req.authSession. */
const requireRecentGoogle = (req, res, next) => {
  if (googleFreshUntil(req.authSession)) return next();
  return res.status(403).json({
    success: false,
    code: "GOOGLE_CONFIRM_REQUIRED",
    message: "Please confirm with Google first",
  });
};

module.exports = { RECENT_GOOGLE_SECONDS, googleFreshUntil, requireRecentGoogle };
