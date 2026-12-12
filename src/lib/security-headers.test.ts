import { describe, expect, it } from "vitest";
import { securityHeaders } from "./security-headers";

describe("securityHeaders", () => {
  it("blocks framing and content sniffing", () => {
    expect(securityHeaders).toContainEqual({
      key: "X-Frame-Options",
      value: "DENY",
    });
    expect(securityHeaders).toContainEqual({
      key: "X-Content-Type-Options",
      value: "nosniff",
    });
  });

  it("defines a restrictive content security policy", () => {
    const csp = securityHeaders.find(
      (header) => header.key === "Content-Security-Policy",
    );
    expect(csp?.value).toContain("frame-ancestors 'none'");
    expect(csp?.value).toContain("object-src 'none'");
  });
});
