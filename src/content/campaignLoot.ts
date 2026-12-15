/**
 * Spec 022 stage 1 (rules ≥ 15): what a chest, a cache or a search gives on success — gold within the find's band,
 * or an item (now and then a rare one). Pure and seeded on `${seed}:loot:<index>`; a critical success draws one size
 * richer. Nothing here is a threshold: every part is a chance.
 */
import { CAMPAIGN, ARENA, STARTING_ITEMS } from './data';
import { createRandom } from './random';
import {
  LOOT_SIZES,
  type LootSize,
  type RolledOutcome,
} from '../types/campaign';

export type Loot = { size: LootSize; gold?: number; item?: string };

/** The size a find really is: one richer on a critical success. */
export const lootSize = (size: LootSize, outcome: RolledOutcome): LootSize =>
  outcome === 'critical-success'
    ? LOOT_SIZES[Math.min(LOOT_SIZES.length - 1, LOOT_SIZES.indexOf(size) + 1)]
    : size;

const RARE = ARENA.items.filter((i) => i.rarity === 'rare');

/** What the find holds: an item or gold (never nothing). */
export const lootOf = (
  seed: string,
  index: number,
  size: LootSize,
  outcome: RolledOutcome,
): Loot => {
  const real = lootSize(size, outcome);
  const tuning = CAMPAIGN.tuning.loot[real];
  const random = createRandom(`${seed}:loot:${index}`);
  if (random.next() < tuning.item) {
    const pool =
      RARE.length && random.next() < tuning.rare ? RARE : STARTING_ITEMS;
    return { size: real, item: random.pick(pool).id };
  }
  const [low, high] = tuning.gold;
  return { size: real, gold: low + random.int(high - low + 1) };
};
