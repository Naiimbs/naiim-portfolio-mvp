const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const DEMO_LANGUAGES = ['en', 'fr', 'ar'];

const isHttps = (value) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/** Public MHAF Meet booking page (video call), or '' while not configured. */
export function buildMeetBookingUrl(config) {
  if (!config || !isHttps(config.baseUrl)) return '';
  if (!SLUG.test(config.hostId || '') || !SLUG.test(config.eventSlug || '')) return '';
  return new URL(`/book/${config.hostId}/${config.eventSlug}`, config.baseUrl).href;
}

/** Guided "which AI agent?" page with demo booking, in the page language (English otherwise). */
export function buildDemoUrl(base, language) {
  if (!isHttps(base)) return '';
  const lang = String(language || '').slice(0, 2).toLowerCase();
  return new URL(`/${DEMO_LANGUAGES.includes(lang) ? lang : 'en'}/agent.html`, base).href;
}
