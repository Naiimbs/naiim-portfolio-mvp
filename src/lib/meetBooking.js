const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;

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

/**
 * Attributes for the <script> tag that loads the MHAF Meet booking widget.
 * No data-lang: the widget follows <html lang> (set by src/i18n on every
 * language switch), in French, Arabic or English, and switches live.
 */
export function buildMeetBookingScriptAttributes(config) {
  if (!isMeetBookingConfigured(config)) return null;
  return {
    src: config.scriptUrl,
    'data-host': config.hostId,
    'data-event': config.eventSlug,
    'data-color': MEET_BOOKING_COLOR,
    'data-position': 'bottom-right',
  };
}
