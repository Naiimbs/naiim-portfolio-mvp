import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { parseBoundedFormData, parseBoundedJson, readBoundedBody } from "./http-body.ts";

Deno.test("readBoundedBody accepts a body at the configured limit", async () => {
  const req = new Request("https://example.test", { method: "POST", body: "1234" });
  const result = await readBoundedBody(req, 4);
  assertEquals(result.ok, true);
  if (result.ok) assertEquals(new TextDecoder().decode(result.bytes), "1234");
});

Deno.test("readBoundedBody rejects a body larger than the configured limit", async () => {
  const req = new Request("https://example.test", { method: "POST", body: "12345" });
  const result = await readBoundedBody(req, 4);
  assertEquals(result, { ok: false, reason: "too_large" });
});

Deno.test("readBoundedBody rejects an oversized declared content length", async () => {
  const req = new Request("https://example.test", {
    method: "POST",
    headers: { "content-length": "100" },
    body: "small",
  });
  const result = await readBoundedBody(req, 4);
  assertEquals(result, { ok: false, reason: "too_large" });
});

Deno.test("parseBoundedJson rejects oversized streamed JSON without relying on Content-Length", async () => {
  const payload = JSON.stringify({ data: "x".repeat(128) });
  const req = new Request("https://example.test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: payload,
  });
  const result = await parseBoundedJson(req, 32);
  assertEquals(result, { ok: false, reason: "too_large" });
});

Deno.test("parseBoundedJson parses valid JSON and rejects invalid JSON", async () => {
  const valid = await parseBoundedJson(new Request("https://example.test", {
    method: "POST", body: JSON.stringify({ ok: true }),
  }), 100);
  assertEquals(valid.ok, true);
  if (valid.ok) assertEquals(valid.value, { ok: true });

  const invalid = await parseBoundedJson(new Request("https://example.test", {
    method: "POST", body: "{",
  }), 100);
  assertEquals(invalid, { ok: false, reason: "invalid_json" });
});

Deno.test("parseBoundedFormData parses urlencoded OAuth form bodies", async () => {
  const req = new Request("https://example.test", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=authorization_code&code_verifier=abc",
  });
  const result = await parseBoundedFormData(req, 100);
  assertEquals(result.ok, true);
  if (result.ok) {
    assertEquals(result.value.get("grant_type"), "authorization_code");
    assertEquals(result.value.get("code_verifier"), "abc");
  }
});
