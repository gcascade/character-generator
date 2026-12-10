import { useEffect, useRef } from 'react';

export type CampaignKeys = {
  /** The n-th available card (0-based). */
  onChoose: (n: number) => void;
  onJournal: VoidFunction;
  onMap: VoidFunction;
  onCompany: VoidFunction;
  onClose: VoidFunction;
  /** False while the tale is typing or the dice roll. */
  enabled: boolean;
  /** A panel or dialog is open: only Escape works. */
  panelOpen?: boolean;
};

/** Typing in a field never plays a key. */
const typing = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    target.closest('[contenteditable="true"]') !== null
  );
};

/** Some other dialog (rename, share, menus) is open on top of the page. */
const dialogOpen = () =>
  document.querySelector('[role="dialog"], [role="menu"]') !== null;

/**
 * Spec 020 stage 6: play a scene with the keyboard. 1–9 choose a card, J/M/C open the journal, the map and the
 * company, Escape closes. No modifier keys; case does not matter.
 */
const useCampaignKeys = (keys: CampaignKeys) => {
  const latest = useRef(keys);
  useEffect(() => {
    latest.current = keys;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const k = latest.current;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.defaultPrevented || typing(event.target)) return;
      if (event.key === 'Escape') {
        if (k.panelOpen) k.onClose();
        return;
      }
      if (k.panelOpen || dialogOpen()) return;
      const key = event.key.toLowerCase();
      if (/^[1-9]$/.test(key)) {
        if (!k.enabled) return;
        event.preventDefault();
        k.onChoose(Number(key) - 1);
      } else if (key === 'j') k.onJournal();
      else if (key === 'm') k.onMap();
      else if (key === 'c') k.onCompany();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
};

export default useCampaignKeys;
