import assert from 'node:assert/strict';
import { buildDemoUrl, buildMeetBookingUrl } from '../src/lib/meetBooking.js';

const config = { baseUrl: 'https://meet.naiimbsili.com', hostId: 'host_abc-123', eventSlug: '30min' };

assert.equal(buildMeetBookingUrl(config), 'https://meet.naiimbsili.com/book/host_abc-123/30min');
assert.equal(buildMeetBookingUrl({ ...config, hostId: '' }), '', 'empty host hides the button');
assert.equal(buildMeetBookingUrl({ ...config, eventSlug: '../x' }), '', 'bad slug hides the button');
assert.equal(buildMeetBookingUrl({ ...config, baseUrl: 'http://meet.naiimbsili.com' }), '', 'http refused');
assert.equal(buildMeetBookingUrl(undefined), '');

const base = 'https://ivioo.naiimbsili.com';
assert.equal(buildDemoUrl(base, 'ar'), `${base}/ar/agent.html`);
assert.equal(buildDemoUrl(base, 'fr-FR'), `${base}/fr/agent.html`);
assert.equal(buildDemoUrl(base, 'de'), `${base}/en/agent.html`, 'other languages open the English page');
assert.equal(buildDemoUrl(base, undefined), `${base}/en/agent.html`);
assert.equal(buildDemoUrl('', 'fr'), '', 'no address hides the button');

console.log('booking links: all checks passed');
