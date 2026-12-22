const { isIP } = require("node:net");

/**
 * The network an address belongs to: an IPv4 address, or an IPv6 /64. One
 * subscriber usually has a whole /64, so rotating inside it is still one client.
 */
const networkOf = (address) => {
  const ip = String(address || "").trim().replace(/%.*$/, "").replace(/^::ffff:(?=\d{1,3}\.)/i, "");
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) !== 6) return "unknown";

  const [head, tail] = new URL(`http://[${ip}]`).hostname.slice(1, -1).split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const end = tail ? tail.split(":") : [];
    groups.push(...Array(8 - groups.length - end.length).fill("0"), ...end);
  }
  return `${groups.slice(0, 4).join(":")}::/64`;
};

module.exports = { networkOf };
