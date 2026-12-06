/**
 * Read the client address supplied by the hosted Cloudflare ingress.
 * Do not trust the first X-Forwarded-For entry: callers can prepend values.
 * Missing/invalid trusted metadata must fail closed at the caller.
 */
export function getTrustedClientIp(req: Request): string | null {
  const value = req.headers.get("cf-connecting-ip")?.trim();
  if (!value || value.length > 64 || /[\\s,]/.test(value)) return null;
  return value;
}

export async function hashRateLimitIdentifier(secret: string, value: string): Promise<string> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(value));
  return Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
