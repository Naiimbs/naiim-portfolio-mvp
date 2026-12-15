import assert from 'node:assert/strict';
import {
  buildMeetBookingScriptAttributes,
  isMeetBookingConfigured,
} from '../src/lib/meetBooking.js';

const config = { scriptUrl: 'https://meet.naiimbsili.com/embed/booking.js', hostId: 'host_abc-123', eventSlug: '30min' };

assert.equal(isMeetBookingConfigured(config), true);
assert.equal(isMeetBookingConfigured({ ...config, hostId: '' }), false, 'empty host hides the widget');
assert.equal(isMeetBookingConfigured({ ...config, eventSlug: '../x' }), false, 'bad slug hides the widget');
assert.equal(isMeetBookingConfigured({ ...config, scriptUrl: 'http://meet.naiimbsili.com/embed/booking.js' }), false, 'http script refused');
assert.equal(isMeetBookingConfigured(undefined), false);

assert.deepEqual(buildMeetBookingScriptAttributes(config), {
  src: config.scriptUrl,
  'data-host': 'host_abc-123',
  'data-event': '30min',
  'data-color': '#087f66',
  'data-position': 'bottom-right',
});
assert.equal('data-lang' in buildMeetBookingScriptAttributes(config), false, 'widget follows <html lang> by itself');
assert.equal(buildMeetBookingScriptAttributes({ ...config, hostId: '' }), null);

console.log('meet booking widget: all checks passed');
