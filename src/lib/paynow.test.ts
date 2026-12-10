import { describe, expect, it } from "vitest";
import { isTrustedPaynowPollUrl, paynowHash, validAppCallbackUrl, verifyPaynowFields } from "./paynow";

describe("Paynow signing and URL validation", () => {
  it("verifies a signed form using decoded field values in form order", () => {
    const key = "integration-secret-for-test-only";
    const fields: [string, string][] = [["reference", "D2L-ABC123"], ["amount", "12.50"], ["status", "Paid"]];
    const params = new URLSearchParams();
    fields.forEach(([name, value]) => params.append(name, value));
    params.append("hash", paynowHash(fields.map(([, value]) => value), key));
    expect(verifyPaynowFields(params, key)).toBe(true);
    params.set("amount", "125.00");
    expect(verifyPaynowFields(params, key)).toBe(false);
  });

  it("accepts only HTTPS Paynow poll URLs", () => {
    expect(isTrustedPaynowPollUrl("https://www.paynow.co.zw/interface/poll")).toBe(true);
    expect(isTrustedPaynowPollUrl("http://www.paynow.co.zw/interface/poll")).toBe(false);
    expect(isTrustedPaynowPollUrl("https://attacker.example/poll")).toBe(false);
  });

  it("requires the callback URL to match the configured Clayin origin and path", () => {
    expect(validAppCallbackUrl(
      "https://clayin.co.zw/api/payments/paynow/result",
      "https://clayin.co.zw",
      "/api/payments/paynow/result"
    )).toBe(true);
    expect(validAppCallbackUrl(
      "https://attacker.example/api/payments/paynow/result",
      "https://clayin.co.zw",
      "/api/payments/paynow/result"
    )).toBe(false);
  });
});
