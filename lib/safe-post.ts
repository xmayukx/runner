// Posts to an address a user typed in, so it must never reach our own network.
import axios from "axios";
import { lookup } from "dns";
import { Agent } from "https";
import { BlockList, isIP, type LookupFunction } from "net";

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) blocked.addSubnet(net, bits, "ipv4");

// for IPv6, allow only global unicast, minus the ranges that wrap or tunnel IPv4
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");
const blocked6 = new BlockList();
for (const [net, bits] of [["2001::", 32], ["2001:db8::", 32], ["2002::", 16]] as const) {
  blocked6.addSubnet(net, bits, "ipv6");
}

export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family === 6) return global6.check(address, "ipv6") && !blocked6.check(address, "ipv6");
  return false;
}

const refused = () => new Error("That address is not allowed");

// checked at connection time, so a name can't pass a check and then point elsewhere
const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error, "", 4);
    if (!addresses.length || !addresses.every((a) => isPublicAddress(a.address))) return callback(refused(), "", 4);
    if ((options as { all?: boolean }).all) (callback as any)(null, addresses);
    else callback(null, addresses[0].address, addresses[0].family);
  });
};

export async function safePost(address: string, body: unknown) {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new Error("That is not a web address");
  }
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("The address must start with https://");
  // a literal IP skips the lookup, so check it here
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) && !isPublicAddress(host)) throw refused();

  await axios.post(url.href, body, {
    httpsAgent: new Agent({ lookup: publicLookup }),
    maxRedirects: 0,
    timeout: 10_000,
    maxContentLength: 100_000,
    proxy: false,
  });
}
