import { korvusBlackiron } from '@Test/stubs/Character.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import ExportMenu from './ExportMenu';

describe('ExportMenu (common)', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:chronicle');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('downloads the text or the page, giving the page a portrait for each character', async () => {
    const text = vi.fn(() => '# Tale');
    const page = vi.fn(
      (portrait: (c: typeof korvusBlackiron) => string | undefined) =>
        `<img src="${portrait(korvusBlackiron)}">`,
    );
    render(
      <ExportMenu
        labels={{ button: 'Export', page: 'Page', text: 'Text' }}
        file="tale"
        text={text}
        page={page}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Text' }));
    expect(text).toHaveBeenCalledTimes(1);
    expect(page).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Export' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Page' }));
    expect(page.mock.results[0].value).toMatch(/<img src="http/);
  });
});
