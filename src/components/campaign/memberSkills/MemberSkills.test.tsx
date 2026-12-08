import { splitCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { SKILLS } from '../../../types/arena';
import MemberSkills from './MemberSkills';

describe('MemberSkills (maintainer feedback)', () => {
  const { state } = splitCampaign();
  const member = state.members[state.order[0]];

  it('lists the thirteen skills in words, marking those that grew', () => {
    render(
      <MemberSkills name="Korvus" member={member} open onClose={vi.fn()} />,
    );
    const dialog = screen.getByRole('dialog', { name: "Korvus's skills" });
    expect(within(dialog).getAllByRole('term')).toHaveLength(SKILLS.length);
    const grown = SKILLS.filter(
      (s) => member.skills.values[s] > (member.base?.[s] ?? 100),
    );
    expect(within(dialog).queryAllByTitle('grown since joining')).toHaveLength(
      grown.length,
    );
    expect(dialog).not.toHaveTextContent(/\d/);
  });

  it('closes', async () => {
    const onClose = vi.fn();
    render(
      <MemberSkills name="Korvus" member={member} open onClose={onClose} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});
