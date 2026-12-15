import { useEffect } from 'react';
import { siteConfig } from '../../config/site';
import { buildMeetBookingScriptAttributes } from '../../lib/meetBooking';

/**
 * Loads the MHAF Meet booking widget once (it follows the site language by itself): a floating "Book a call" button
 * (bottom right; the accessibility widget is bottom left) that opens the
 * Meet booking page in a dialog. Visitors pick a slot, get a confirmation
 * email and reminders from Meet. Renders nothing while not configured.
 */
export default function MeetBookingWidget() {
  useEffect(() => {
    if (document.querySelector('script[data-meet-booking-widget]')) return;
    const attrs = buildMeetBookingScriptAttributes(siteConfig.meetBooking);
    if (!attrs) return;
    const script = document.createElement('script');
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'src') script.src = value;
      else script.setAttribute(key, value);
    });
    script.defer = true;
    script.setAttribute('data-meet-booking-widget', '');
    document.body.appendChild(script);
  }, []);

  return null;
}
