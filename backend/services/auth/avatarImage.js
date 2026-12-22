// What an avatar upload really is, read from its bytes. The browser's MIME type
// is only a claim. Cloudinary still decodes and re-encodes the image; this stops
// anything else, and oversized or animated images, before they are sent there.

const MAX_AVATAR_SIDE = 12000;
const MAX_AVATAR_PIXELS = 40 * 1000 * 1000;

const ascii = (buffer, start, end) => buffer.toString("latin1", start, end);

const readPng = (buffer) => {
  if (ascii(buffer, 12, 16) !== "IHDR") return null;
  let animated = false;
  let hasPixels = false;
  for (let at = 8; at + 12 <= buffer.length; at += 12 + buffer.readUInt32BE(at)) {
    const type = ascii(buffer, at + 4, at + 8);
    if (type === "acTL") animated = true;
    if (type === "IDAT") { hasPixels = true; break; }
  }
  return hasPixels ? { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), animated } : null;
};

const readJpeg = (buffer) => {
  let at = 2;
  while (at + 9 <= buffer.length) {
    if (buffer[at] !== 0xff) return null;
    const marker = buffer[at + 1];
    if (marker === 0xff) { at += 1; continue; }
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) return { width: buffer.readUInt16BE(at + 7), height: buffer.readUInt16BE(at + 5), animated: false };
    if (marker === 0xd9 || marker === 0xda) return null;
    at += 2 + Math.max(2, buffer.readUInt16BE(at + 2));
  }
  return null;
};

const readWebp = (buffer) => {
  const kind = ascii(buffer, 12, 16);
  if (kind === "VP8X") {
    return { width: 1 + buffer.readUIntLE(24, 3), height: 1 + buffer.readUIntLE(27, 3), animated: Boolean(buffer[20] & 0x02) };
  }
  if (kind === "VP8L" && buffer[20] === 0x2f) {
    const bits = buffer.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff), animated: false };
  }
  if (kind === "VP8 " && buffer.readUIntBE(23, 3) === 0x9d012a) {
    return { width: buffer.readUInt16LE(26) & 0x3fff, height: buffer.readUInt16LE(28) & 0x3fff, animated: false };
  }
  return null;
};

const inspectImage = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 32) return null;
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return readPng(buffer);
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return readJpeg(buffer);
  if (ascii(buffer, 0, 4) === "RIFF" && ascii(buffer, 8, 12) === "WEBP") return readWebp(buffer);
  return null;
};

/** Returns null when the image is fine, else { code, message }. */
const findAvatarProblem = (buffer) => {
  const image = inspectImage(buffer);
  if (!image || !image.width || !image.height) {
    return { code: "AVATAR_CONTENT_INVALID", message: "That file isn't a readable JPEG, PNG, or WebP image" };
  }
  if (image.animated) return { code: "AVATAR_ANIMATED", message: "Choose a still image, not an animated one" };
  if (Math.max(image.width, image.height) > MAX_AVATAR_SIDE || image.width * image.height > MAX_AVATAR_PIXELS) {
    return { code: "AVATAR_DIMENSIONS_TOO_LARGE", message: "Choose an image smaller than 40 megapixels" };
  }
  return null;
};

module.exports = { MAX_AVATAR_PIXELS, findAvatarProblem, inspectImage };
