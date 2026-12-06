import { assertEquals, assertNotEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { escapeHtml, isValidPkce, isValidPkceVerifier, validateRedirectUris } from "./oauth-security.ts";

Deno.test("redirect URI validation accepts HTTPS and native loopback URIs", () => {
  assertEquals(validateRedirectUris(["https://manus.example/callback"]), ["https://manus.example/callback"]);
  assertEquals(validateRedirectUris(["http://127.0.0.1:43123/callback"]), ["http://127.0.0.1:43123/callback"]);
  assertEquals(validateRedirectUris(["com.example.app:/oauth/callback"]), ["com.example.app:/oauth/callback"]);
});

Deno.test("redirect URI validation rejects unsafe or ambiguous destinations", () => {
  for (const uri of [
    "http://example.com/callback",
    "https://example.com/callback#fragment",
    "https://example.com/callback#",
    "https://user:pass@example.com/callback",
    "javascript:alert(1)",
    "blob:https://example.com/id",
    "https://*.example.com/callback",
  ]) assertEquals(validateRedirectUris([uri]), null, uri);
  assertEquals(validateRedirectUris(["https://example.com/callback", "https://example.com/callback"]), null);
});

Deno.test("PKCE requires S256 and a 43-character base64url challenge", () => {
  const challenge = "A".repeat(43);
  assertEquals(isValidPkce(challenge, "S256"), true);
  assertEquals(isValidPkce(challenge, "plain"), false);
  assertEquals(isValidPkce("short", "S256"), false);
  assertEquals(isValidPkce("", "S256"), false);
});

Deno.test("PKCE verifier follows RFC 7636 length and character constraints", () => {
  assertEquals(isValidPkceVerifier("a".repeat(43)), true);
  assertEquals(isValidPkceVerifier("a".repeat(128)), true);
  assertEquals(isValidPkceVerifier("a".repeat(42)), false);
  assertEquals(isValidPkceVerifier("a".repeat(129)), false);
  assertEquals(isValidPkceVerifier("a".repeat(42) + " "), false);
});

Deno.test("HTML escaping protects text and attributes", () => {
  assertEquals(escapeHtml(`"><script>alert(1)</script>&'`), "&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;&amp;&#39;");
  assertNotEquals(escapeHtml("safe"), "<script>");
});
