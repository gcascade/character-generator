import { z } from 'zod';
import { createRandom } from './random';

/** How the match view plays by itself, remembered in this browser (maintainer feedback). */
export const PLAYBACK_KEY = 'arenaPlayback';

export const SPEEDS = ['slow', 'normal', 'fast'] as const;
export type Speed = (typeof SPEEDS)[number];

/** The narrator's voice (maintainer feedback: commentator mode). */
export const VOICES = ['classic', 'epic', 'sarcastic'] as const;
export type Voice = (typeof VOICES)[number];

/** A voice, or one drawn from each match's seed (the default). */
export const VOICE_CHOICES = ['random', ...VOICES] as const;
export type VoiceChoice = (typeof VOICE_CHOICES)[number];

/** The voice that tells a match: a random choice is drawn from its seed, so a replay keeps it. */
export const voiceFor = (choice: VoiceChoice, seed: string): Voice =>
  choice === 'random' ? createRandom(`${seed}:voice`).pick(VOICES) : choice;

export type Playback = {
  /** Autoplay starts as soon as a match starts. */
  autoStart: boolean;
  speed: Speed;
  voice: VoiceChoice;
};

/** Characters typed per tick, and the pause after each line, per speed. */
export const SPEED_STEPS: Record<Speed, { chars: number; pauseMs: number }> = {
  slow: { chars: 1, pauseMs: 1600 },
  normal: { chars: 2, pauseMs: 1000 },
  fast: { chars: 5, pauseMs: 400 },
};

// Version 1 stored the old default voice (classic) for everyone: it reads as random.
const playbackSchema = z.object({
  version: z.union([z.literal(1), z.literal(2)]),
  autoStart: z.boolean(),
  speed: z.enum(SPEEDS),
  voice: z.enum(VOICE_CHOICES).catch('random').default('random'),
});

export const defaultPlayback = (): Playback => ({
  autoStart: false,
  speed: 'normal',
  voice: 'random',
});

export const parseStoredPlayback = (raw: string | null): Playback => {
  if (!raw) return defaultPlayback();
  try {
    const parsed = playbackSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? {
          autoStart: parsed.data.autoStart,
          speed: parsed.data.speed,
          voice: parsed.data.version === 1 ? 'random' : parsed.data.voice,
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
      JSON.stringify({ version: 2, ...playback }),
    );
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
  }
};
