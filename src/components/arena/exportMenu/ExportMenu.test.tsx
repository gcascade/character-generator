import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { simulate } from '../../../content/arena';
import ExportMenu from './ExportMenu';

const read = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsText(blob);
  });

describe('ExportMenu (maintainer feedback)', () => {
  const blobs: Blob[] = [];
  beforeEach(() => {
    blobs.length = 0;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:chronicle';
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('downloads the match as text and as an illustrated page', async () => {
    const match = simulate(arenaSetup);
    render(<ExportMenu setup={arenaSetup} match={match} />);
    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Text (Markdown)' }),
    );
    const text = await read(blobs[0]);
    expect(text).toMatch(/^# Chronicle of the arena/);
    expect(text).toContain('## Day 1');
    expect(text).toContain('## The end of the match');

    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    await userEvent.click(
      screen.getByRole('menuitem', { name: /Illustrated chronicle/ }),
    );
    const page = await read(blobs[1]);
    expect(page).toMatch(/^<!doctype html>/);
    expect(page).toContain('<img src="http');
    expect(page).toContain(arenaSetup.contestants[0].character.firstName);
  });
});
