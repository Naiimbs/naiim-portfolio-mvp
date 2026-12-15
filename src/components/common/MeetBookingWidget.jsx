import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { siteConfig } from '../../config/site';
import { buildMeetBookingScriptAttributes } from '../../lib/meetBooking';

/**
 * Loads the MHAF Meet booking widget once: a floating "Book a call" button
 * (bottom right; the accessibility widget is bottom left) that opens the
 * Meet booking page in a dialog. Visitors pick a slot, get a confirmation
 * email and reminders from Meet. Renders nothing while not configured.
 */
export default function MeetBookingWidget() {
  const { i18n } = useTranslation();

  useEffect(() => {
    if (document.querySelector('script[data-meet-booking-widget]')) return;
    // The script loads once, so take the language from the URL (/fr, /ar) first:
    // i18next may still report its fallback language on the first render.
    const fromPath = window.location.pathname.match(/^\/(fr|ar)(\/|$)/)?.[1];
    const attrs = buildMeetBookingScriptAttributes(siteConfig.meetBooking, fromPath || i18n.resolvedLanguage || i18n.language);
    if (!attrs) return;
    const script = document.createElement('script');
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'src') script.src = value;
      else script.setAttribute(key, value);
    });
    script.defer = true;
    script.setAttribute('data-meet-booking-widget', '');
    document.body.appendChild(script);
  }, [i18n.language]);

  return null;
}
