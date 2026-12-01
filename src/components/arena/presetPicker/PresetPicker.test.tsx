import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import PresetPicker from './PresetPicker';

describe('PresetPicker (maintainer feedback)', () => {
  const handlers = () => ({
    onApply: vi.fn(),
    onSave: vi.fn(),
    onDelete: vi.fn(),
  });

  it('applies a ready-made setup', async () => {
    const h = handlers();
    render(<PresetPicker config={{ voice: 'classic' }} saved={[]} {...h} />);
    const select = screen.getByRole('combobox', { name: 'Setup' });
    expect(select).toHaveTextContent('Classic match');
    await userEvent.click(select);
    await userEvent.click(
      screen.getByRole('option', { name: /^Grand tournament/ }),
    );
    expect(h.onApply).toHaveBeenCalledWith({
      theme: 'random',
      season: 'random',
      matches: 5,
      voice: 'epic',
    });
  });

  it('shows a custom setup, saves it, and deletes a saved one', async () => {
    const h = handlers();
    const config = { theme: 'ruins', voice: 'epic' as const };
    const { unmount } = render(
      <PresetPicker config={config} saved={[]} {...h} />,
    );
    expect(screen.getByRole('combobox', { name: 'Setup' })).toHaveTextContent(
      'Custom',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Save this setup' }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Name of the setup' }),
      'Epic ruins{Enter}',
    );
    expect(h.onSave).toHaveBeenCalledWith('Epic ruins');
    unmount();
    render(
      <PresetPicker
        config={config}
        saved={[{ id: 'p1', name: 'Epic ruins', config }]}
        {...h}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Setup' })).toHaveTextContent(
      'Epic ruins',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Delete this setup' }),
    );
    expect(h.onDelete).toHaveBeenCalledWith('p1');
  });
});
