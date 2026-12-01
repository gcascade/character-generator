import { z } from 'zod';

/** How the match view plays by itself, remembered in this browser (maintainer feedback). */
export const PLAYBACK_KEY = 'arenaPlayback';

export const SPEEDS = ['slow', 'normal', 'fast'] as const;
export type Speed = (typeof SPEEDS)[number];

/** The narrator's voice (maintainer feedback: commentator mode). */
export const VOICES = ['classic', 'epic', 'sarcastic'] as const;
export type Voice = (typeof VOICES)[number];

export type Playback = {
  /** Autoplay starts as soon as a match starts. */
  autoStart: boolean;
  speed: Speed;
  voice: Voice;
};

/** Characters typed per tick, and the pause after each line, per speed. */
export const SPEED_STEPS: Record<Speed, { chars: number; pauseMs: number }> = {
  slow: { chars: 1, pauseMs: 1600 },
  normal: { chars: 2, pauseMs: 1000 },
  fast: { chars: 5, pauseMs: 400 },
};

const playbackSchema = z.object({
  version: z.literal(1),
  autoStart: z.boolean(),
  speed: z.enum(SPEEDS),
  voice: z.enum(VOICES).catch('classic').default('classic'),
});

export const defaultPlayback = (): Playback => ({
  autoStart: false,
  speed: 'normal',
  voice: 'classic',
});

export const parseStoredPlayback = (raw: string | null): Playback => {
  if (!raw) return defaultPlayback();
  try {
    const parsed = playbackSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? {
          autoStart: parsed.data.autoStart,
          speed: parsed.data.speed,
          voice: parsed.data.voice,
        }
      : defaultPlayback();
  } catch {
    return defaultPlayback();
  }
};

export const savePlayback = (playback: Playback) => {
  try {
    localStorage.setItem(
      PLAYBACK_KEY,
      JSON.stringify({ version: 1, ...playback }),
    );
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
  }
};
