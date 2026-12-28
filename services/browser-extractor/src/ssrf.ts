import dns from "node:dns/promises";
import net from "node:net";

export class SSRFError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "SSRFError";
    this.code = code;
  }
}

const TRACKING_QUERY_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "mc_cid",
  "mc_eid",
  "ref",
]);

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "instance-data",
]);

export function normalizeUrl(rawUrl: string): {
  submittedUrl: string;
  canonicalUrl: string;
  domain: string;
  parsed: URL;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new SSRFError("INVALID_URL", "The provided URL is malformed.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SSRFError(
      "UNSUPPORTED_SCHEME",
      `Unsupported URL scheme "${parsed.protocol}". Only http and https are allowed.`
    );
  }

  if (parsed.username || parsed.password) {
    throw new SSRFError("CREDENTIALS_IN_URL", "URLs containing embedded credentials are not allowed.");
  }

  parsed.hostname = parsed.hostname.toLowerCase();
  parsed.hash = "";

  if ((parsed.protocol === "http:" && parsed.port === "80") || (parsed.protocol === "https:" && parsed.port === "443")) {
    parsed.port = "";
  }

  for (const key of Array.from(parsed.searchParams.keys())) {
    if (TRACKING_QUERY_PARAMS.has(key.toLowerCase())) {
      parsed.searchParams.delete(key);
    }
  }
  parsed.searchParams.sort();

  // Strip trailing slash except root
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }

  return {
    submittedUrl: rawUrl.trim(),
    canonicalUrl: parsed.toString(),
    domain: parsed.hostname,
    parsed,
  };
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
  return (((parts[0] ?? 0) << 24) | ((parts[1] ?? 0) << 16) | ((parts[2] ?? 0) << 8) | (parts[3] ?? 0)) >>> 0;
}

function inCidr4(ip: string, base: string, maskBits: number): boolean {
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
}

export function isRestrictedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase();
  if (net.isIPv4(ip)) {
    return (
      inCidr4(ip, "0.0.0.0", 8) || // Current network
      inCidr4(ip, "10.0.0.0", 8) || // RFC1918
      inCidr4(ip, "100.64.0.0", 10) || // CGNAT RFC6598
      inCidr4(ip, "127.0.0.0", 8) || // Loopback
      inCidr4(ip, "169.254.0.0", 16) || // Link-local & cloud metadata
      inCidr4(ip, "172.16.0.0", 12) || // RFC1918
      inCidr4(ip, "192.0.0.0", 24) || // IETF protocol assignments
      inCidr4(ip, "192.0.2.0", 24) || // TEST-NET-1
      inCidr4(ip, "192.168.0.0", 16) || // RFC1918
      inCidr4(ip, "198.18.0.0", 15) || // Benchmarking
      inCidr4(ip, "198.51.100.0", 24) || // TEST-NET-2
      inCidr4(ip, "203.0.113.0", 24) || // TEST-NET-3
      inCidr4(ip, "224.0.0.0", 4) || // Multicast
      inCidr4(ip, "240.0.0.0", 4) // Reserved
    );
  }

  if (net.isIPv6(ip)) {
    // Strip zone index if present
    const clean = ip.split("%")[0] ?? ip;
    if (clean === "::" || clean === "::1") return true;
    // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
    if (clean.startsWith("::ffff:")) {
      const mapped = clean.slice(7);
      if (net.isIPv4(mapped)) return isRestrictedIp(mapped);
    }
    // Unique local fc00::/7 (fc.. or fd..) & link-local fe80::/10 (fe8., fe9., fea., feb.) & multicast ff00::/8
    if (
      clean.startsWith("fc") ||
      clean.startsWith("fd") ||
      clean.startsWith("fe8") ||
      clean.startsWith("fe9") ||
      clean.startsWith("fea") ||
      clean.startsWith("feb") ||
      clean.startsWith("ff")
    ) {
      return true;
    }
    return false;
  }

  // Unrecognized IP format -> fail closed
  return true;
}

export interface AssertPublicUrlOptions {
  allowLoopbackForLocalTests?: boolean;
}

export async function assertSafePublicUrl(
  rawUrl: string,
  options: AssertPublicUrlOptions = {}
): Promise<{
  submittedUrl: string;
  canonicalUrl: string;
  domain: string;
  resolvedIps: string[];
}> {
  const { submittedUrl, canonicalUrl, domain, parsed } = normalizeUrl(rawUrl);

  if (!options.allowLoopbackForLocalTests) {
    if (BLOCKED_HOSTNAMES.has(domain) || domain.endsWith(".internal") || domain.endsWith(".local")) {
      throw new SSRFError("SSRF_BLOCKED_HOST", `Hostname "${domain}" is restricted.`);
    }

    if (net.isIP(domain)) {
      if (isRestrictedIp(domain)) {
        throw new SSRFError("SSRF_BLOCKED_IP", `Target IP "${domain}" is in a restricted network range.`);
      }
      return { submittedUrl, canonicalUrl, domain, resolvedIps: [domain] };
    }

    let records: Array<{ address: string; family: number }>;
    try {
      records = await dns.lookup(parsed.hostname, { all: true });
    } catch {
      throw new SSRFError("DNS_RESOLUTION_FAILED", `Could not resolve hostname "${parsed.hostname}".`);
    }

    if (records.length === 0) {
      throw new SSRFError("DNS_RESOLUTION_FAILED", `No DNS records found for "${parsed.hostname}".`);
    }

    for (const rec of records) {
      if (isRestrictedIp(rec.address)) {
        throw new SSRFError(
          "SSRF_BLOCKED_IP",
          `Hostname "${parsed.hostname}" resolves to restricted IP "${rec.address}".`
        );
      }
    }

    return {
      submittedUrl,
      canonicalUrl,
      domain,
      resolvedIps: records.map((r) => r.address),
    };
  }

  return { submittedUrl, canonicalUrl, domain, resolvedIps: ["127.0.0.1"] };
}
