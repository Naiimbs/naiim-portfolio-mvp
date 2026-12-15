const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;

// The booking page speaks French and English; Arabic visitors get French with an Arabic button.
const LABELS = {
  en: 'Book a call',
  fr: 'Réserver un appel',
  ar: 'احجز موعدًا',
};

export const MEET_BOOKING_COLOR = '#087f66';

export function isMeetBookingConfigured(config) {
  if (!config) return false;
  if (!SLUG.test(config.hostId || '') || !SLUG.test(config.eventSlug || '')) return false;
  try {
    return new URL(config.scriptUrl).protocol === 'https:';
  } catch {
    return false;
  }
}

export function meetBookingLanguage(language = 'en') {
  const code = String(language).slice(0, 2).toLowerCase();
  return code === 'fr' || code === 'ar' ? code : 'en';
}

/** Attributes for the <script> tag that loads the MHAF Meet booking widget. */
export function buildMeetBookingScriptAttributes(config, language) {
  if (!isMeetBookingConfigured(config)) return null;
  const lang = meetBookingLanguage(language);
  return {
    src: config.scriptUrl,
    'data-host': config.hostId,
    'data-event': config.eventSlug,
    'data-lang': lang === 'en' ? 'en' : 'fr',
    'data-label': LABELS[lang],
    'data-color': MEET_BOOKING_COLOR,
    'data-position': 'bottom-right',
  };
}
