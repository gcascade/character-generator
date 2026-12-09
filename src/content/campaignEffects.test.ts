import { shownEffects } from './campaignEffects';
describe('shown effects (maintainer feedback)', () => {
  it('tells a side character’s double change as one move, from where they were', () => {
    const shown = shownEffects([
      { kind: 'attitude', cast: 'c0-1', value: 1, by: -1 },
      { kind: 'gold', value: 3 },
      { kind: 'attitude', cast: 'c0-1', value: 0, by: -1 },
    ]);
    expect(shown).toEqual([
      { kind: 'attitude', cast: 'c0-1', value: 0, by: -2 },
      { kind: 'gold', value: 3 },
    ]);
  });
});
