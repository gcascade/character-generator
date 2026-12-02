import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { simulate, summarize } from './arena';
import { chronicleHtml, chronicleOf, chronicleText } from './arenaChronicle';

describe('arena chronicle (maintainer feedback)', () => {
  const match = simulate(arenaSetup);

  it('tells every round, the contestants and the end', () => {
    const chronicle = chronicleOf(arenaSetup, match, 'fr', 'epic');
    expect(chronicle.title).toBe("Chronique de l'arène");
    expect(chronicle.rounds).toHaveLength(match.rounds.length);
    expect(chronicle.rounds.flatMap((r) => r.lines)).toHaveLength(
      match.rounds.reduce((n, r) => n + r.events.length, 0),
    );
    expect(chronicle.sides.flatMap((s) => s.members)).toHaveLength(
      arenaSetup.contestants.length,
    );
    expect(chronicle.rows).toHaveLength(
      summarize(arenaSetup, match).rows.length,
    );
    const text = chronicleText(chronicle);
    expect(text).not.toMatch(/[{}]/);
    expect(text).toContain(chronicle.verdict.names);
    expect(chronicle.facts[0]).toBe(`Périodes\u202f: ${match.rounds.length}`);
    expect(text).toContain('## Le match en chiffres');
  });

  it('escapes names in the page', () => {
    const chronicle = chronicleOf(arenaSetup, match, 'en');
    const page = chronicleHtml(
      {
        ...chronicle,
        sides: [
          {
            name: '<b>Team</b>',
            members: [{ id: 'x', name: 'A & B', detail: 'elf' }],
          },
        ],
      },
      () => 'data:image/webp;base64,AAA"',
    );
    expect(page).toContain('&lt;b&gt;Team&lt;/b&gt;');
    expect(page).toContain('A &amp; B');
    expect(page).toContain('src="data:image/webp;base64,AAA&quot;"');
    expect(page).not.toContain('<b>Team');
  });
});
