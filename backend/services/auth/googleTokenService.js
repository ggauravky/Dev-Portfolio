// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

const { OAuth2Client } = require("google-auth-library");

const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

let client = null;
let clientIdForClient = "";

const getClient = (clientId) => {
  if (!client || clientIdForClient !== clientId) {
    client = new OAuth2Client(clientId);
    clientIdForClient = clientId;
  }
  return client;
};

const reject = (reason) => {
  const error = new Error(`Google ID token rejected: ${reason}`);
  error.code = "GOOGLE_TOKEN_REJECTED";
  throw error;
};

/**
 * google-auth-library checks the signature, issuer, audience and expiry. The
 * claims are checked again here so a library or option change can't loosen them.
 */
const verifyGoogleCredential = async (credential, clientId, { oauthClient = getClient(clientId) } = {}) => {
  const ticket = await oauthClient.verifyIdToken({ idToken: credential, audience: clientId });
  const payload = ticket.getPayload();

  if (!payload || !GOOGLE_ISSUERS.has(payload.iss)) reject("issuer");
  if (payload.aud !== clientId) reject("audience");
  // azp names the client the token was issued to; ours is the only one allowed.
  if (payload.azp && payload.azp !== clientId) reject("authorized party");
  if (!(Number(payload.exp) * 1000 > Date.now())) reject("expired");

  return payload;
};

module.exports = { verifyGoogleCredential };
