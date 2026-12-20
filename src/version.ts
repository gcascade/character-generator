/** The running build: its date and short commit (empty outside a Vite build or test). */
export const BUILD: { date: string; commit: string } =
  typeof __APP_BUILD__ !== 'undefined' && __APP_BUILD__
    ? __APP_BUILD__
    : { date: '', commit: '' };

/** Where the commit can be read on GitHub. */
export const commitUrl = (commit: string) =>
  `https://github.com/gcascade/character-generator/commit/${commit}`;
