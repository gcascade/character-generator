import { useCallback, useState } from 'react';

export type Panel =
  { kind: 'journal' } | { kind: 'map' } | { kind: 'company'; member?: string };

export type Tab = 'tale' | 'journal' | 'company' | 'map';

/**
 * Spec 020 stage 6: which panel is open (journal, map, a member's sheet) and, on phone, which tab is active.
 * `news` marks tabs with something new until they are opened; nothing is stored.
 */
const usePanels = () => {
  const [panel, setPanel] = useState<Panel>();
  const [news, setNews] = useState<Partial<Record<Tab, boolean>>>({});

  const seen = useCallback(
    (tab: Tab) => setNews((n) => (n[tab] ? { ...n, [tab]: false } : n)),
    [],
  );
  const open = useCallback(
    (next: Panel) => {
      setPanel(next);
      seen(next.kind);
    },
    [seen],
  );
  const close = useCallback(() => setPanel(undefined), []);
  const tell = useCallback((tabs: Tab[]) => {
    if (!tabs.length) return;
    setNews((n) => ({
      ...n,
      ...Object.fromEntries(tabs.map((tab) => [tab, true])),
    }));
  }, []);
  const tab: Tab = panel?.kind ?? 'tale';
  const select = useCallback(
    (next: Tab) => (next === 'tale' ? close() : open({ kind: next })),
    [close, open],
  );

  return { panel, tab, news, open, close, select, tell };
};

export default usePanels;
