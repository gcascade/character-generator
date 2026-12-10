import { fireEvent, renderHook } from '@testing-library/react';
import useCampaignKeys, { type CampaignKeys } from './useCampaignKeys';

const setup = (props: Partial<CampaignKeys> = {}) => {
  const keys = {
    onChoose: vi.fn(),
    onJournal: vi.fn(),
    onMap: vi.fn(),
    onCompany: vi.fn(),
    onClose: vi.fn(),
    enabled: true,
    ...props,
  };
  const view = renderHook((p: CampaignKeys) => useCampaignKeys(p), {
    initialProps: keys,
  });
  return { keys, view };
};

describe('useCampaignKeys (spec 020 stage 6)', () => {
  it('chooses the n-th card with 1 to 9', () => {
    const { keys } = setup();
    fireEvent.keyDown(window, { key: '2' });
    expect(keys.onChoose).toHaveBeenCalledWith(1);
  });

  it('opens panels with J, M and C, in any case', () => {
    const { keys } = setup();
    fireEvent.keyDown(window, { key: 'j' });
    fireEvent.keyDown(window, { key: 'M' });
    fireEvent.keyDown(window, { key: 'c' });
    expect(keys.onJournal).toHaveBeenCalledTimes(1);
    expect(keys.onMap).toHaveBeenCalledTimes(1);
    expect(keys.onCompany).toHaveBeenCalledTimes(1);
  });

  it('chooses nothing while the scene is told', () => {
    const { keys } = setup({ enabled: false });
    fireEvent.keyDown(window, { key: '1' });
    expect(keys.onChoose).not.toHaveBeenCalled();
  });

  it('ignores keys with a modifier or typed in a field', () => {
    const { keys } = setup();
    fireEvent.keyDown(window, { key: '1', ctrlKey: true });
    const input = document.createElement('input');
    document.body.append(input);
    fireEvent.keyDown(input, { key: '1' });
    fireEvent.keyDown(input, { key: 'j' });
    input.remove();
    expect(keys.onChoose).not.toHaveBeenCalled();
    expect(keys.onJournal).not.toHaveBeenCalled();
  });

  it('only closes while a panel is open', () => {
    const { keys } = setup({ panelOpen: true });
    fireEvent.keyDown(window, { key: '1' });
    fireEvent.keyDown(window, { key: 'm' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(keys.onChoose).not.toHaveBeenCalled();
    expect(keys.onMap).not.toHaveBeenCalled();
    expect(keys.onClose).toHaveBeenCalledTimes(1);
  });

  it('follows new props', () => {
    const { keys, view } = setup({ enabled: false });
    view.rerender({ ...keys, enabled: true });
    fireEvent.keyDown(window, { key: '3' });
    expect(keys.onChoose).toHaveBeenCalledWith(2);
  });
});
