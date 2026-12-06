export function validateRedirectUris(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 10) return null;
  const uris: string[] = [];
  const blockedProtocols = new Set(["javascript:", "data:", "file:", "about:", "vbscript:", "blob:", "filesystem:", "ftp:", "mailto:", "ws:", "wss:"]);
  for (const item of value) {
    if (typeof item !== "string" || item.length > 2048 || item.includes("*")) return null;
    try {
      const parsed = new URL(item);
      if (item.includes("#") || !parsed.protocol || parsed.username || parsed.password || blockedProtocols.has(parsed.protocol)) return null;
      if (parsed.protocol === "https:") {
        if (!parsed.hostname) return null;
      } else if (parsed.protocol === "http:") {
        const host = parsed.hostname.toLowerCase();
        if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) return null;
      } else if (!/^[a-z][a-z0-9+.-]*:$/.test(parsed.protocol)) {
        return null;
      }
      if (uris.includes(item)) return null;
      uris.push(item);
    } catch { return null; }
  }
  return uris;
}

export function isValidPkce(challenge: string, method: string): boolean {
  return method === "S256" && /^[A-Za-z0-9_-]{43}$/.test(challenge);
}

export function isValidPkceVerifier(verifier: string): boolean {
  return typeof verifier === "string" && /^[A-Za-z0-9._~-]{43,128}$/.test(verifier);
}

export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    switch (char) {
      case "&": return "&amp;";
      case "<": return "&lt;";
      case ">": return "&gt;";
      case '"': return "&quot;";
      case "'": return "&#39;";
      default: return char;
    }
  });
}
