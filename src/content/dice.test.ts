import { percentileDice, tensFace } from './dice';

describe('percentile dice (d100 on two d10)', () => {
  it('reads every roll from 1 to 100 on exactly one pair of faces', () => {
    const seen = new Set<string>();
    for (let roll = 1; roll <= 100; roll++) {
      const { tens, units } = percentileDice(roll);
      expect(tens % 10).toBe(0);
      expect(tens).toBeLessThanOrEqual(90);
      expect(units).toBeLessThanOrEqual(9);
      expect(tens + units || 100).toBe(roll);
      seen.add(`${tens}:${units}`);
    }
    // 100 face pairs, 100 rolls: "00" + "0" is the only way to make 100.
    expect(seen.size).toBe(100);
    expect(percentileDice(100)).toEqual({ tens: 0, units: 0 });
    expect(percentileDice(5)).toEqual({ tens: 0, units: 5 });
    expect(percentileDice(30)).toEqual({ tens: 30, units: 0 });
  });

  it('never makes a 0', () => {
    expect(() => percentileDice(0)).toThrow(RangeError);
    expect(() => percentileDice(101)).toThrow(RangeError);
  });

  it('shows tens faces on two digits', () => {
    expect(tensFace(0)).toBe('00');
    expect(tensFace(30)).toBe('30');
  });
});
