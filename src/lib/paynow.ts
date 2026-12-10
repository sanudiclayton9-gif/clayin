import { createHash, timingSafeEqual } from "node:crypto";

export type PaynowFields = Record<string, string>;

export function paynowHash(values: string[], integrationKey: string) {
  return createHash("sha512").update(values.join("") + integrationKey, "utf8").digest("hex").toUpperCase();
}

export function verifyPaynowFields(params: URLSearchParams, integrationKey: string) {
  const supplied = params.get("hash");
  if (!supplied || !/^[a-f0-9]{128}$/i.test(supplied)) return false;
  const values: string[] = [];
  params.forEach((value, key) => {
    if (key.toLowerCase() !== "hash") values.push(value);
  });
  const expected = paynowHash(values, integrationKey);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(supplied.toUpperCase(), "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function fieldsToParams(fields: PaynowFields) {
  const params = new URLSearchParams();
  Object.entries(fields).forEach(([key, value]) => params.append(key, value));
  return params;
}

export function isTrustedPaynowPollUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.port === "" && !url.username && !url.password &&
      (url.hostname === "paynow.co.zw" || url.hostname.endsWith(".paynow.co.zw"));
  } catch {
    return false;
  }
}

export function validAppCallbackUrl(value: string, appUrl: string, expectedPath: string) {
  try {
    const candidate = new URL(value);
    const app = new URL(appUrl);
    return candidate.protocol === "https:" &&
      candidate.origin === app.origin &&
      candidate.pathname === expectedPath;
  } catch {
    return false;
  }
}
