export type DemoBooking = {
  start: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  lang: "fr" | "en" | "ar";
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Reads the visitor's booking. Returns null when anything required is missing or malformed. */
export function parseDemoBooking(raw: string): DemoBooking | null {
  if (raw.length > 8_000) return null;
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const text = (key: string, max: number) => typeof body[key] === "string" ? (body[key] as string).trim().slice(0, max) : "";
  const start = new Date(text("start", 40));
  const email = text("email", 255).toLowerCase();
  if (Number.isNaN(start.getTime()) || !EMAIL_PATTERN.test(email)) return null;
  const lang = text("lang", 2);
  return {
    start: start.toISOString(),
    email,
    phone: text("phone", 40),
    company: text("company", 255),
    message: text("message", 4000),
    lang: lang === "ar" || lang === "en" ? lang : "fr",
  };
}
