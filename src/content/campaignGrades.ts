/**
 * Graded rules (rules ≥ 12, maintainer feedback after spec 021 stage 5): nothing happens at a count the player can
 * feel. A value (a regard, an attitude, days of hunger, failures in a row…) raises a chance under a hidden ceiling,
 * never 1, and each draw has its own seeded stream. Replayed, never stored, never shown.
 */
import type { GradesTuning, Rising } from '../types/campaign';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

export const G = (): GradesTuning => CAMPAIGN.tuning.grades;

/** `step × (value − from)^power`, 0 at or below `from`, never above `ceiling`. */
export const rising = (value: number, curve: Rising) => {
  const over = value - (curve.from ?? 0);
  if (over <= 0) return 0;
  return Math.min(curve.ceiling, curve.step * over ** (curve.power ?? 1));
};

/** One seeded draw in [0, 1). */
export const drawOf = (key: string) => createRandom(key).next();

/** Whether a draw on `key` falls under the chance `value` gives on `curve`. */
export const happens = (key: string, value: number, curve: Rising) => {
  const chance = rising(value, curve);
  return chance > 0 && drawOf(key) < chance;
};

const drawnThresholds = new Map<
  string,
  { base: readonly number[]; low: number; high: number; out: number[] }
>();

/** Thresholds scaled per arc between two factors, kept rising (`${key}`); cached, they never change for a key. */
export const jittered = (
  key: string,
  base: readonly number[],
  [low, high]: [number, number],
) => {
  const known = drawnThresholds.get(key);
  if (known?.base === base && known.low === low && known.high === high)
    return known.out;
  const random = createRandom(key);
  const out: number[] = [];
  for (const value of base) {
    const scaled = Math.round(value * (low + (high - low) * random.next()));
    out.push(Math.max(scaled, (out.at(-1) ?? 0) + 1));
  }
  if (drawnThresholds.size > 5000) drawnThresholds.clear();
  drawnThresholds.set(key, { base, low, high, out });
  return out;
};
