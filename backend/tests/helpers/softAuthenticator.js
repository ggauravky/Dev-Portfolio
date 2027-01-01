// A passkey device in software: makes real ES256 keys and signs what a browser and
// its authenticator would, with every field open to tampering.

const crypto = require("node:crypto");
const { isoCBOR } = require("@simplewebauthn/server/helpers");

const sha256 = (data) => crypto.createHash("sha256").update(data).digest();
const b64 = (data) => Buffer.from(data).toString("base64url");
const FLAGS = { up: 0x01, uv: 0x04, be: 0x08, bs: 0x10, at: 0x40 };

const createDevice = ({ origin, rpID, synced = true }) => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" });
  const credentialId = crypto.randomBytes(32);
  const device = { id: b64(credentialId), counter: 0, userHandle: "" };

  const clientData = (type, challenge, at) => Buffer.from(JSON.stringify({ type, challenge, origin: at, crossOrigin: false }));
  const authData = ({ flags, rp, counter, attested }) => {
    const count = Buffer.alloc(4);
    count.writeUInt32BE(counter);
    return Buffer.concat([sha256(rp), Buffer.from([flags]), count, attested || Buffer.alloc(0)]);
  };
  const baseFlags = (uv) => FLAGS.up | (uv ? FLAGS.uv : 0) | (synced ? FLAGS.be | FLAGS.bs : 0);

  device.create = (options, change = {}) => {
    device.userHandle = options.user.id;
    const cose = isoCBOR.encode(new Map([
      [1, 2], [3, -7], [-1, 1],
      [-2, new Uint8Array(Buffer.from(jwk.x, "base64url"))],
      [-3, new Uint8Array(Buffer.from(jwk.y, "base64url"))],
    ]));
    const length = Buffer.alloc(2);
    length.writeUInt16BE(credentialId.length);
    const data = authData({
      flags: baseFlags(change.uv ?? true) | FLAGS.at,
      rp: change.rpID || rpID,
      counter: device.counter,
      attested: Buffer.concat([Buffer.alloc(16), length, credentialId, cose]),
    });
    return {
      id: device.id,
      rawId: device.id,
      type: "public-key",
      response: {
        clientDataJSON: b64(clientData(change.type || "webauthn.create", change.challenge || options.challenge, change.origin || origin)),
        attestationObject: b64(isoCBOR.encode(new Map([
          ["fmt", change.fmt || "none"],
          ["attStmt", change.attStmt || new Map()],
          ["authData", new Uint8Array(data)],
        ]))),
        transports: change.transports || ["internal", "hybrid"],
      },
      clientExtensionResults: {},
    };
  };

  device.get = (options, change = {}) => {
    const client = clientData(change.type || "webauthn.get", change.challenge || options.challenge, change.origin || origin);
    const data = authData({
      flags: change.flags ?? baseFlags(change.uv ?? true),
      rp: change.rpID || rpID,
      counter: change.counter ?? device.counter,
    });
    const signature = crypto.sign("sha256", Buffer.concat([data, sha256(client)]), change.key || privateKey);
    return {
      id: change.id || device.id,
      rawId: change.id || device.id,
      type: "public-key",
      response: {
        clientDataJSON: b64(client),
        authenticatorData: b64(data),
        signature: b64(signature),
        userHandle: change.userHandle ?? device.userHandle,
      },
      clientExtensionResults: {},
    };
  };
  return device;
};

module.exports = { createDevice };
