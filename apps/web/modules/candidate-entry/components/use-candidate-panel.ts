'use client';
import { useState } from 'react';

/** Keep candidate entry inside the current dashboard shell. */
export function useCandidatePanel(initialOpen = false) {
  const [isOpen, setOpen] = useState(initialOpen);
  const [dirty, setDirty] = useState(false);
  function canLeave() { return !isOpen || !dirty || window.confirm('Discard unsaved candidate changes? Save for later first if you want to keep them.'); }
  function close() {
    setOpen(false); setDirty(false);
    const url = new URL(window.location.href);
    if (url.searchParams.has('panel')) { url.searchParams.delete('panel'); window.history.replaceState(null, '', `${url.pathname}${url.search}`); }
  }
  return { isOpen, setDirty, canLeave, close, show: () => setOpen(true) };
}
