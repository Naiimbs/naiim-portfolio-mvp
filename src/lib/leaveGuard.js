// Asks before unsaved changes are lost. main.jsx imports this file before the router starts:
// browsers run popstate listeners in the order they were added, and this one has to come first.
export const LEAVE_MESSAGE = 'You have unsaved changes. Leave this page and lose them?';

// Every editor with unsaved changes on screen. One set of listeners serves them all, so the
// person is asked once even when a nested editor is dirty too.
const guards = new Set();
let guardedUrl = '';
let guardedPage = '';
let guardedState = null;
let restoring = false;

const pageOf = ({ pathname, search }) => `${pathname}${search}`;

function rememberLocation() {
  guardedUrl = window.location.href;
  guardedPage = pageOf(window.location);
  guardedState = window.history.state;
}

function onBeforeUnload(event) {
  event.preventDefault();
  event.returnValue = '';
}

// Runs before React Router's own link handler.
function onClick(event) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target?.closest?.('a[href]');
  if (!link || link.hasAttribute('download')) return;
  if (link.target && link.target !== '_self') return;
  const target = new URL(link.href, window.location.href);
  // Another site is a full page load: beforeunload already asks.
  if (target.origin !== window.location.origin) return;
  if (pageOf(target) === pageOf(window.location)) return;
  if (window.confirm(LEAVE_MESSAGE)) return;
  event.preventDefault();
  event.stopPropagation();
}

// Back and Forward. The URL has already changed when this runs, so "stay" has to put it back.
function onPopState(event) {
  if (restoring) {
    restoring = false;
    event.stopImmediatePropagation();
    return;
  }
  if (guards.size === 0) return;
  if (pageOf(window.location) === guardedPage) {
    rememberLocation();
    return;
  }
  if (window.confirm(LEAVE_MESSAGE)) return;
  event.stopImmediatePropagation();
  const delta = (guardedState?.idx ?? NaN) - (event.state?.idx ?? NaN);
  if (delta) {
    restoring = true;
    window.history.go(delta);
  } else {
    window.history.pushState(guardedState, '', guardedUrl);
  }
}

/** Start asking before the page is left. Returns the function that stops it. */
export function guardPage() {
  const guard = {};
  if (guards.size === 0) {
    rememberLocation();
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, { capture: true });
  }
  guards.add(guard);

  return () => {
    if (!guards.delete(guard) || guards.size > 0) return;
    window.removeEventListener('beforeunload', onBeforeUnload);
    document.removeEventListener('click', onClick, { capture: true });
  };
}

/** For buttons that navigate in code (Cancel, Log out): true when it is fine to leave. */
export function confirmLeave() {
  return guards.size === 0 || window.confirm(LEAVE_MESSAGE);
}

window.addEventListener('popstate', onPopState);
