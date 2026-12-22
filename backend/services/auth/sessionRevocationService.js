// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

const SpentAuthToken = require("../../models/SpentAuthToken");
const { verifySessionToken } = require("../../utils/authSession");

// Session JWTs are stateless, so signing out also records the token's jti.
// Without this, a copied cookie would keep working until it expired.

const revokeSessionToken = async (token, { Model = SpentAuthToken } = {}) => {
  let payload;
  try {
    payload = verifySessionToken(token);
  } catch {
    return false; // Missing, forged or expired: there is nothing left to revoke.
  }

  try {
    await Model.create({
      _id: `session:${payload.jti}`,
      expiresAt: new Date(payload.exp * 1000 + 60 * 1000),
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;
  }
  return true;
};

const isSessionRevoked = async (jti, { Model = SpentAuthToken } = {}) =>
  Boolean(await Model.exists({ _id: `session:${jti}` }));

module.exports = { isSessionRevoked, revokeSessionToken };
