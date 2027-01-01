// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio

// Saving, using and managing passkeys (D-256). A passkey only signs in to an
// account that Google already created.

const {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} = require("@simplewebauthn/server");
const { decodeAttestationObject, isoBase64URL } = require("@simplewebauthn/server/helpers");
const { getRelyingParty } = require("../../config/passkeys");
const Passkey = require("../../models/Passkey");
const User = require("../../models/User");
const { PROFILE_SELECT } = require("./userProfileService");
const { consumeChallenge, issueChallenge } = require("./passkeyChallengeService");

const { MAX_PASSKEYS_PER_USER } = Passkey;
const PROMPT_TIMEOUT_MS = 2 * 60 * 1000;
// ES256, EdDSA, RS256. Fixed here because the library's own list grows with the Node
// version, and a key saved under a newer Node could not be checked by an older one.
const ALGORITHMS = [-7, -8, -257];
const TRANSPORTS = new Set(["ble", "cable", "hybrid", "internal", "nfc", "smart-card", "usb"]);
const BASE64URL = /^[A-Za-z0-9_-]+$/;
const MAX_CREDENTIAL_ID = 1364;
const MAX_FIELD = 12 * 1024;

class PasskeyError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "PasskeyError";
    this.status = status;
    this.code = code;
  }
}

// One answer for an unknown passkey, a bad signature and a deleted account, so the
// reply never says whether an account exists. `reason` is for our log only.
const refuseSignIn = (reason) =>
  Object.assign(
    new PasskeyError(401, "PASSKEY_REJECTED", "This passkey can't sign you in. It may have been removed. Use Google instead"),
    { reason }
  );
const refuseSaving = () =>
  new PasskeyError(400, "PASSKEY_INVALID", "This passkey could not be checked. Please try again");
const limitReached = () =>
  new PasskeyError(409, "PASSKEY_LIMIT", `You can save up to ${MAX_PASSKEYS_PER_USER} passkeys. Remove one to add another`);
const alreadySaved = () => new PasskeyError(409, "PASSKEY_EXISTS", "This passkey is already saved");
const notFound = () => new PasskeyError(404, "PASSKEY_NOT_FOUND", "This passkey no longer exists");

const text = (value, max = MAX_FIELD) =>
  typeof value === "string" && value.length <= max && BASE64URL.test(value) ? value : "";

/** Copies only the fields the checks need out of the browser's answer, or returns null. */
const readCredential = (input, fields) => {
  const id = text(input?.id, MAX_CREDENTIAL_ID);
  const response = {};
  for (const field of fields) response[field] = text(input?.response?.[field]);
  if (!id || input.rawId !== id || input.type !== "public-key" || !Object.values(response).every(Boolean)) return null;
  return { id, rawId: id, type: "public-key", response, clientExtensionResults: {} };
};

const readChallenge = (clientDataJSON) => {
  try {
    return JSON.parse(Buffer.from(clientDataJSON, "base64url").toString("utf8"))?.challenge;
  } catch {
    return undefined;
  }
};

// The WebAuthn user ID: the 12 bytes of our own random _id, so it says nothing about the person.
const toUserHandle = (userId) => new Uint8Array(Buffer.from(String(userId), "hex"));

const view = (passkey, currentId = "") => ({
  id: String(passkey._id),
  credentialId: passkey.credentialId,
  name: passkey.name,
  synced: passkey.backedUp,
  createdAt: passkey.createdAt,
  lastUsedAt: passkey.lastUsedAt,
  current: String(passkey._id) === currentId,
});

const listPasskeys = async (userId, currentId) => {
  const passkeys = await Passkey.find({ userId }).sort({ createdAt: 1, _id: 1 }).lean();
  return passkeys.map((passkey) => view(passkey, currentId));
};

// The limit and "one owner per passkey" live in the unique indexes, so nothing is
// saved until they exist. A failed build is tried again on the next request.
let indexes = null;
const ensureIndexes = () => {
  indexes ??= Passkey.createIndexes().catch((error) => {
    indexes = null;
    throw error;
  });
  return indexes;
};

const beginSignIn = async (req, res) => {
  const { challenge, expiresInSeconds } = issueChallenge(req, res, { purpose: "login" });
  const options = await generateAuthenticationOptions({
    rpID: getRelyingParty().rpID,
    challenge,
    timeout: PROMPT_TIMEOUT_MS,
    userVerification: "required",
    allowCredentials: [], // the device offers its own list, so no email is asked for
  });
  return { options, expiresInSeconds };
};

/** Returns { user, passkeyId, challenge } for a good passkey, or throws. */
const finishSignIn = async (req, input) => {
  const credential = readCredential(input, ["authenticatorData", "clientDataJSON", "signature", "userHandle"]);
  if (!credential) throw refuseSignIn("malformed");

  // Spent first, so one challenge never gets a second try.
  const challenge = readChallenge(credential.response.clientDataJSON);
  await consumeChallenge(req, challenge, { purpose: "login" });

  const passkey = await Passkey.findOne({ credentialId: credential.id });
  if (!passkey) throw refuseSignIn("unknown_passkey");
  const handle = Buffer.from(credential.response.userHandle, "base64url").toString("hex");
  if (handle !== String(passkey.userId)) throw refuseSignIn("wrong_user");

  const { origin, rpID } = getRelyingParty();
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports: passkey.transports,
      },
    });
  } catch {
    throw refuseSignIn("check_failed");
  }
  const { newCounter, credentialBackedUp, credentialDeviceType } = verification.authenticationInfo;
  // Whether a passkey can sync is fixed when it is made.
  if (!verification.verified || credentialDeviceType !== passkey.deviceType) throw refuseSignIn("check_failed");

  // The counter moves only forward, even when two requests race. Synced passkeys stay at 0.
  const updated = await Passkey.updateOne(
    { _id: passkey._id, counter: newCounter > 0 ? { $lt: newCounter } : 0 },
    { $set: { counter: newCounter, backedUp: credentialBackedUp, lastUsedAt: new Date() } }
  );
  if (!updated.matchedCount) throw refuseSignIn("counter_or_removed");

  const user = await User.findByIdAndUpdate(
    passkey.userId,
    { $set: { lastLoginAt: new Date() } },
    { returnDocument: "after", fields: PROFILE_SELECT }
  );
  if (!user) throw refuseSignIn("no_user");
  return { user, passkeyId: String(passkey._id), challenge };
};

const beginSaving = async (req, res) => {
  const { authUser } = req;
  const saved = await Passkey.find({ userId: authUser.id }).select("credentialId transports").lean();
  if (saved.length >= MAX_PASSKEYS_PER_USER) throw limitReached();

  const { rpID, rpName } = getRelyingParty();
  const { challenge, expiresInSeconds } = issueChallenge(req, res, { purpose: "register", userId: authUser.id });
  const options = await generateRegistrationOptions({
    rpID,
    rpName,
    userID: toUserHandle(authUser.id),
    userName: authUser.email,
    userDisplayName: authUser.name,
    challenge,
    timeout: PROMPT_TIMEOUT_MS,
    attestationType: "none",
    excludeCredentials: saved.map(({ credentialId, transports }) => ({ id: credentialId, transports })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
    supportedAlgorithmIDs: ALGORITHMS,
  });
  return { options, expiresInSeconds };
};

// We ask for no attestation. One that carries certificates is refused unread: checking
// it can make the server fetch addresses that the sender wrote into the certificate.
const hasPlainAttestation = (attestationObject) => {
  const decoded = decodeAttestationObject(isoBase64URL.toBuffer(attestationObject));
  const format = decoded.get("fmt");
  return format === "none" || (format === "packed" && !decoded.get("attStmt").get("x5c"));
};

const savePasskey = async (fields) => {
  await ensureIndexes();
  for (let attempt = 0; attempt <= MAX_PASSKEYS_PER_USER; attempt += 1) {
    const taken = new Set(await Passkey.find({ userId: fields.userId }).distinct("slot"));
    const slot = Array.from({ length: MAX_PASSKEYS_PER_USER }, (_, seat) => seat).find((seat) => !taken.has(seat));
    if (slot === undefined) break;
    try {
      return await Passkey.create({ ...fields, slot });
    } catch (error) {
      if (error?.code !== 11000) throw error;
      if (error.keyPattern?.credentialId) throw alreadySaved();
      // Another tab took this seat first: look again.
    }
  }
  throw limitReached();
};

const finishSaving = async (req, { credential: input, name }) => {
  const userId = req.authUser.id;
  const credential = readCredential(input, ["attestationObject", "clientDataJSON"]);
  if (!credential) throw refuseSaving();

  const challenge = readChallenge(credential.response.clientDataJSON);
  await consumeChallenge(req, challenge, { purpose: "register", userId });

  const { origin, rpID } = getRelyingParty();
  let info;
  try {
    if (!hasPlainAttestation(credential.response.attestationObject)) throw refuseSaving();
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      supportedAlgorithmIDs: ALGORITHMS,
    });
    if (!verified || registrationInfo.credential.id !== credential.id) throw refuseSaving();
    info = registrationInfo;
  } catch {
    throw refuseSaving();
  }

  const transports = Array.isArray(input.response.transports) ? input.response.transports : [];
  const passkey = await savePasskey({
    userId,
    credentialId: info.credential.id,
    publicKey: Buffer.from(info.credential.publicKey),
    counter: info.credential.counter,
    transports: [...new Set(transports.filter((item) => TRANSPORTS.has(item)))],
    deviceType: info.credentialDeviceType,
    backedUp: info.credentialBackedUp,
    name,
  });
  return view(passkey);
};

// Every query names the owner, so another user's passkey is simply "not found".
const renamePasskey = async (userId, id, name) => {
  const passkey = await Passkey.findOneAndUpdate(
    { _id: id, userId },
    { $set: { name } },
    { returnDocument: "after", runValidators: true }
  ).lean();
  if (!passkey) throw notFound();
  return view(passkey);
};

/** Deleting the record also ends the sessions this passkey opened (middleware/auth.js). */
const removePasskey = async (userId, id) => {
  const { deletedCount } = await Passkey.deleteOne({ _id: id, userId });
  if (!deletedCount) throw notFound();
};

module.exports = {
  PasskeyError,
  beginSaving,
  beginSignIn,
  finishSaving,
  finishSignIn,
  listPasskeys,
  removePasskey,
  renamePasskey,
};
