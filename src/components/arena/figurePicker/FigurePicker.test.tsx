import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { generateNpc } from '../../../content/npc';
import type { Figure } from '../../../types/arena';
import FigurePicker from './FigurePicker';

const mara: Figure = {
  firstName: 'Mara',
  gender: 'Female',
  occupation: 'Innkeeper',
  sourceId: 'npc-1',
};

const setup = (
  figures: Figure[] = [],
  saved = [{ ...generateNpc(), id: 'npc-2', firstName: 'Oswin' }],
) => {
  const onAdd = vi.fn();
  const onRemove = vi.fn();
  const onRandom = vi.fn();
  render(
    <FigurePicker
      figures={figures}
      saved={saved}
      onAdd={onAdd}
      onRemove={onRemove}
      onRandom={onRandom}
    />,
  );
  return { onAdd, onRemove, onRandom };
};

describe('FigurePicker (spec 015)', () => {
  it('lists the figures and removes one', async () => {
    const { onRemove } = setup([mara]);
    const section = screen.getByRole('region', {
      name: 'Figures of the arena',
    });
    const chip = within(section).getByRole('button', { name: /Mara/ });
    await userEvent.type(chip, '{Backspace}');
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it('adds a saved side character, or a random one', async () => {
    const { onAdd, onRandom } = setup();
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Add a side character' }),
    );
    await userEvent.click(screen.getByRole('option', { name: /^Oswin/ }));
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ firstName: 'Oswin', sourceId: 'npc-2' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'A random side character' }),
    );
    expect(onRandom).toHaveBeenCalled();
  });

  it('stops at six figures', () => {
    setup(
      Array.from({ length: 6 }, (_, i) => ({ ...mara, sourceId: `n${i}` })),
    );
    expect(
      screen.getByRole('button', { name: 'A random side character' }),
    ).toBeDisabled();
  });
});
