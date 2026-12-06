export type BoundedReadResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; reason: "too_large" | "read_error" };

export async function readBoundedBody(req: Request, maxBytes: number): Promise<BoundedReadResult> {
  const declaredLength = req.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > maxBytes) {
    try { await req.body?.cancel(); } catch { /* already consumed */ }
    return { ok: false, reason: "too_large" };
  }

  if (!req.body) return { ok: true, bytes: new Uint8Array() };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    try { await reader.cancel(); } catch { /* already closed */ }
    return { ok: false, reason: "read_error" };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}

export async function parseBoundedJson(
  req: Request,
  maxBytes: number,
): Promise<{ ok: true; value: unknown } | { ok: false; reason: "too_large" | "read_error" | "invalid_json" }> {
  const read = await readBoundedBody(req, maxBytes);
  if (!read.ok) return read;
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(read.bytes)) };
  } catch {
    return { ok: false, reason: "invalid_json" };
  }
}

export async function parseBoundedFormData(
  req: Request,
  maxBytes: number,
): Promise<{ ok: true; value: FormData } | { ok: false; reason: "too_large" | "read_error" | "invalid_form" }> {
  const read = await readBoundedBody(req, maxBytes);
  if (!read.ok) return read;
  try {
    const contentType = req.headers.get("content-type") || "";
    const value = await new Response(new TextDecoder().decode(read.bytes), {
      headers: { "Content-Type": contentType },
    }).formData();
    return { ok: true, value };
  } catch {
    return { ok: false, reason: "invalid_form" };
  }
}
