import { useCallback, useEffect, useRef, useState } from 'react';
import { guardPage } from '../../lib/leaveGuard';

/** Ask before a reload, a link or the Back button throws away unsaved changes. */
export default function useUnsavedChanges(dirty) {
  useEffect(() => (dirty ? guardPage() : undefined), [dirty]);
}

/**
 * Dirty tracking by comparison: the first value seen once `ready` is the saved one, and undoing
 * an edit makes the form clean again. Call `markSaved(value)` with what the database confirmed.
 */
export function useFormDirty(value, ready) {
  const current = JSON.stringify(value);
  const latest = useRef(current);
  latest.current = current;
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    setSaved(ready ? latest.current : null);
  }, [ready]);

  const markSaved = useCallback((savedValue) => setSaved(JSON.stringify(savedValue)), []);
  return [ready && saved !== null && current !== saved, markSaved];
}
