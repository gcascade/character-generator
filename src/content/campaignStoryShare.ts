/**
 * Spec 028: which arcs a new one may be. `ordinary: false` (maintainer's call, 2026-12-23): only written stories are
 * played; the arcs of the adversaries without a story, and the last arc against the hidden hand, are put away, not
 * removed: `true` brings them back, a story then coming with the chances `first` and `later` (FR-009c). Arcs already
 * begun are told to their end either way. Kept apart from the tuning so that tests and stories about ordinary arcs can
 * turn them back on (`src/setupTests.ts`, `.storybook/preview.tsx`).
 */
export const storyShare = { first: 0.7, later: 0.5, ordinary: false };
