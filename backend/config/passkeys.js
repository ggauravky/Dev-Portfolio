// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Passkey settings (D-256). Who the passkeys belong to comes from FRONTEND_URL
// only, never from the request: a passkey made for one site address must not be
// accepted for another. Changing that address ends every saved passkey.

const { isIP } = require("node:net");
const { toBoolean } = require("./env");
const { normalizeOrigin } = require("./trustedOrigins");

const RP_NAME = "Gaurav Kumar Yadav";

/** { rpID, rpName, origin }, or null when FRONTEND_URL can't hold passkeys. */
const getRelyingParty = () => {
  const origin = normalizeOrigin(process.env.FRONTEND_URL);
  if (!origin || origin === "null") return null;
  const { hostname, protocol } = new URL(origin);
  const isLocal = hostname === "localhost";
  // Browsers refuse passkeys on plain http and on IP addresses.
  if (isIP(hostname.replace(/^\[|\]$/g, "")) || (protocol !== "https:" && !(isLocal && protocol === "http:"))) return null;
  return { rpID: hostname, rpName: RP_NAME, origin };
};

const passkeysWanted = () => toBoolean(process.env.PASSKEYS_ENABLED, false);

/** Off also ends sessions that a passkey opened, so it works as a kill switch. */
const arePasskeysEnabled = () => passkeysWanted() && Boolean(getRelyingParty());

module.exports = { arePasskeysEnabled, getRelyingParty, passkeysWanted };
