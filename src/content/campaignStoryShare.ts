/**
 * Spec 028: how often a new arc is given to an adversary whose story is written, while some have none (FR-009c). Kept
 * apart from the tuning so that tests about today's arcs can set it to 0 (`src/setupTests.ts`).
 */
export const storyShare = { first: 0.7, later: 0.5 };
