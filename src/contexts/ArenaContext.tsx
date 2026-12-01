import React, {
  FC,
  ReactNode,
  createContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  configOf,
  parseStoredPresets,
  PRESETS_KEY,
  savePresets,
  withConfig,
  type ArenaConfig,
  type Preset,
} from '../content/arenaConfig';
import {
  addCharacter,
  addParty,
  addRandom,
  emptySetup,
  type FillShape,
  fillRoster,
  randomLoadouts,
  removeContestant,
  setItems,
  setPerks,
} from '../content/arena';
import { newSeed } from '../content/random';
import { ARENA_KEY, parseStoredArena, saveArena } from '../content/storedArena';
import {
  parseStoredPlayback,
  type Playback,
  PLAYBACK_KEY,
  savePlayback,
} from '../content/storedPlayback';
import {
  addMatch,
  type ArenaRecord,
  type ArenaStats,
  parseStoredRecords,
  RECORDS_KEY,
  saveRecords,
} from '../content/storedRecords';
import type { Locale } from '../i18n';
import {
  type ArenaSetup,
  type Figure,
  type Match,
  MAX_FIGURES,
} from '../types/arena';
import type { Character } from '../types/character';
import type { Party } from '../types/party';

export type ArenaContextType = {
  setup: ArenaSetup;
  addCharacter: (character: Character, sourceId?: string) => void;
  addParty: (party: Party, locale: Locale) => void;
  addRandom: (count: number) => void;
  fill: (target: number, shape: FillShape, locale: Locale) => void;
  remove: (id: string) => void;
  clear: VoidFunction;
  setPerks: (id: string, perks: string[]) => void;
  setItems: (id: string, items: string[]) => void;
  randomLoadouts: VoidFunction;
  /** Shows rounds of the match (0 = back to the roster). */
  showRounds: (count: number) => void;
  /** Same roster and choices, a new draw: new skills and a new story. */
  newDraw: VoidFunction;
  /** Replaces the whole setup (a shared match). */
  replace: (setup: ArenaSetup) => void;
  /** Arena results of a saved character (spec 014). */
  recordOf: (sourceId: string) => ArenaRecord | undefined;
  /** Statistics over all one's finished matches (maintainer feedback). */
  stats: ArenaStats;
  /** Counts a finished match for the saved characters in it, once. */
  recordMatch: (setup: ArenaSetup, match: Match) => void;
  /** Side characters around the arena (spec 015). */
  addFigure: (figure: Figure) => void;
  removeFigure: (index: number) => void;
  /** Arena, season, format and narrator (maintainer feedback: presets). */
  config: ArenaConfig;
  setConfig: (config: ArenaConfig) => void;
  /** The next match of the tournament, from its first round. */
  nextMatch: VoidFunction;
  /** Presets saved in this browser. */
  presets: Preset[];
  savePreset: (name: string) => void;
  deletePreset: (id: string) => void;
  /** Autoplay choices, remembered in this browser. */
  playback: Playback;
  setPlayback: (playback: Playback) => void;
};

export const ArenaContext = createContext<ArenaContextType | undefined>(
  undefined,
);

export const ArenaProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [setup, setSetup] = useState(() =>
    parseStoredArena(localStorage.getItem(ARENA_KEY)),
  );

  useEffect(() => saveArena(setup), [setup]);

  const [records, setRecords] = useState(() =>
    parseStoredRecords(localStorage.getItem(RECORDS_KEY)),
  );

  useEffect(() => saveRecords(records), [records]);

  const [playback, setPlayback] = useState(() =>
    parseStoredPlayback(localStorage.getItem(PLAYBACK_KEY)),
  );

  useEffect(() => savePlayback(playback), [playback]);

  const [presets, setPresets] = useState(() =>
    parseStoredPresets(localStorage.getItem(PRESETS_KEY)),
  );

  useEffect(() => savePresets(presets), [presets]);

  const value = useMemo<ArenaContextType>(
    () => ({
      setup,
      addCharacter: (character, sourceId) =>
        setSetup((s) => addCharacter(s, character, sourceId)),
      addParty: (party, locale) => setSetup((s) => addParty(s, party, locale)),
      addRandom: (count) => setSetup((s) => addRandom(s, count)),
      fill: (target, shape, locale) =>
        setSetup((s) => fillRoster(s, target, shape, locale)),
      remove: (id) => setSetup((s) => removeContestant(s, id)),
      clear: () => setSetup(emptySetup()),
      setPerks: (id, perks) => setSetup((s) => setPerks(s, id, perks)),
      setItems: (id, items) => setSetup((s) => setItems(s, id, items)),
      randomLoadouts: () => setSetup((s) => randomLoadouts(s)),
      showRounds: (count) =>
        setSetup((s) => ({ ...s, shownRounds: Math.max(0, count) })),
      newDraw: () =>
        setSetup((s) => ({
          ...s,
          seed: newSeed(),
          shownRounds: 1,
          ...(s.tournament && { tournament: { ...s.tournament, current: 0 } }),
        })),
      replace: (next) => setSetup(next),
      recordOf: (sourceId) => records.records[sourceId],
      stats: records.stats,
      recordMatch: (played, match) =>
        setRecords((r) => addMatch(r, played, match)),
      playback,
      setPlayback,
      addFigure: (figure) =>
        setSetup((s) => {
          const figures = s.figures ?? [];
          if (figures.length >= MAX_FIGURES) return s;
          if (
            figure.sourceId &&
            figures.some((f) => f.sourceId === figure.sourceId)
          )
            return s;
          return { ...s, figures: [...figures, figure], shownRounds: 0 };
        }),
      config: configOf(setup, playback.voice),
      setConfig: (config) => {
        setSetup((s) => withConfig(s, config));
        setPlayback((p) => ({ ...p, voice: config.voice }));
      },
      presets,
      savePreset: (name) =>
        setPresets((list) => [
          {
            id: crypto.randomUUID(),
            name: name.trim().slice(0, 60),
            config: configOf(setup, playback.voice),
          },
          ...list,
        ]),
      deletePreset: (id) =>
        setPresets((list) => list.filter((p) => p.id !== id)),
      nextMatch: () =>
        setSetup((s) =>
          s.tournament && s.tournament.current < s.tournament.matches - 1
            ? {
                ...s,
                tournament: {
                  ...s.tournament,
                  current: s.tournament.current + 1,
                },
                shownRounds: 1,
              }
            : s,
        ),
      removeFigure: (index) =>
        setSetup((s) => ({
          ...s,
          figures: (s.figures ?? []).filter((_, i) => i !== index),
          shownRounds: 0,
        })),
    }),
    [setup, records, playback, presets],
  );

  return (
    <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>
  );
};
