import assert from 'node:assert/strict';
import {
  buildMeetBookingScriptAttributes,
  isMeetBookingConfigured,
  meetBookingLanguage,
} from '../src/lib/meetBooking.js';

const config = { scriptUrl: 'https://meet.naiimbsili.com/embed/booking.js', hostId: 'host_abc-123', eventSlug: '30min' };

assert.equal(isMeetBookingConfigured(config), true);
assert.equal(isMeetBookingConfigured({ ...config, hostId: '' }), false, 'empty host hides the widget');
assert.equal(isMeetBookingConfigured({ ...config, eventSlug: '../x' }), false, 'bad slug hides the widget');
assert.equal(isMeetBookingConfigured({ ...config, scriptUrl: 'http://meet.naiimbsili.com/embed/booking.js' }), false, 'http script refused');
assert.equal(isMeetBookingConfigured(undefined), false);

assert.equal(meetBookingLanguage('fr-FR'), 'fr');
assert.equal(meetBookingLanguage('ar'), 'ar');
assert.equal(meetBookingLanguage('de'), 'en');

assert.deepEqual(buildMeetBookingScriptAttributes(config, 'en'), {
  src: config.scriptUrl,
  'data-host': 'host_abc-123',
  'data-event': '30min',
  'data-lang': 'en',
  'data-label': 'Book a call',
  'data-color': '#087f66',
  'data-position': 'bottom-right',
});
const ar = buildMeetBookingScriptAttributes(config, 'ar');
assert.equal(ar['data-lang'], 'fr', 'booking page has no Arabic yet: French');
assert.equal(ar['data-label'], 'احجز موعدًا');
assert.equal(buildMeetBookingScriptAttributes({ ...config, hostId: '' }, 'fr'), null);

console.log('meet booking widget: all checks passed');
