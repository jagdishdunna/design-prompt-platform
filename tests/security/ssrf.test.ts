import { describe, expect, it } from "vitest";
import { SSRFError, assertSafePublicUrl, isRestrictedIp, normalizeUrl } from "@dpp/browser-extractor";

describe("AT-P1-01: SSRF Protection & URL Normalization", () => {
  it("blocks non-http/https schemes and embedded credentials", async () => {
    await expect(assertSafePublicUrl("file:///etc/passwd")).rejects.toThrow(SSRFError);
    await expect(assertSafePublicUrl("ftp://example.com/file")).rejects.toThrow(SSRFError);
    await expect(assertSafePublicUrl("https://user:pass@example.com")).rejects.toThrow(SSRFError);
  });

  it("blocks loopback, private RFC1918, link-local, metadata, and IPv6 ULA addresses", async () => {
    const blocked = [
      "http://127.0.0.1:8000",
      "http://localhost:3000",
      "http://169.254.169.254/latest/meta-data/",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://10.0.0.5/admin",
      "http://172.16.4.10/",
      "http://192.168.1.1/",
      "http://[::1]:8080/",
    ];
    for (const url of blocked) {
      await expect(assertSafePublicUrl(url)).rejects.toThrow(SSRFError);
    }

    expect(isRestrictedIp("100.64.0.1")).toBe(true);
    expect(isRestrictedIp("fc00::1")).toBe(true);
    expect(isRestrictedIp("fe80::1")).toBe(true);
    expect(isRestrictedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isRestrictedIp("93.184.216.34")).toBe(false);
  });

  it("normalizes canonical URLs and strips tracking params", () => {
    const res = normalizeUrl("HTTPS://Example.COM:443/designs/?utm_source=twitter&b=2&a=1#hero");
    expect(res.canonicalUrl).toBe("https://example.com/designs?a=1&b=2");
    expect(res.domain).toBe("example.com");
  });
});
