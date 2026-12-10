import { act, renderHook } from '@testing-library/react';
import usePanels from './usePanels';

describe('usePanels (spec 020 stage 6)', () => {
  it('opens and closes a panel, the tab follows', () => {
    const { result } = renderHook(() => usePanels());
    expect(result.current.tab).toBe('tale');
    act(() => result.current.open({ kind: 'company', member: 'eira' }));
    expect(result.current.panel).toEqual({ kind: 'company', member: 'eira' });
    expect(result.current.tab).toBe('company');
    act(() => result.current.close());
    expect(result.current.panel).toBeUndefined();
  });

  it('selects tabs', () => {
    const { result } = renderHook(() => usePanels());
    act(() => result.current.select('map'));
    expect(result.current.panel).toEqual({ kind: 'map' });
    act(() => result.current.select('tale'));
    expect(result.current.tab).toBe('tale');
  });

  it('keeps news until the tab is opened', () => {
    const { result } = renderHook(() => usePanels());
    act(() => {
      result.current.tell(['journal', 'company']);
    });
    expect(result.current.news).toEqual({ journal: true, company: true });
    act(() => result.current.select('journal'));
    expect(result.current.news.journal).toBe(false);
    expect(result.current.news.company).toBe(true);
  });
});
