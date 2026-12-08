/**
 * A d100 roll (1–100) read on two percentile dice, as at the table: a tens die (00–90) and a units die (0–9).
 * Their sum is the roll, except "00" and "0" together, which make 100. A roll of 0 cannot happen.
 */
export const percentileDice = (roll: number) => {
  if (!Number.isInteger(roll) || roll < 1 || roll > 100) {
    throw new RangeError(`Not a d100 roll: ${roll}`);
  }
  if (roll === 100) return { tens: 0, units: 0 };
  return { tens: Math.floor(roll / 10) * 10, units: roll % 10 };
};

/** How a tens die shows its face: 00, 10 … 90. */
export const tensFace = (tens: number) => String(tens).padStart(2, '0');
