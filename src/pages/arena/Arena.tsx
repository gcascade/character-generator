import {
  ArrowBack as BackIcon,
  Pause as PauseIcon,
  PlayCircle as PlayIcon,
  Casino as AgainIcon,
  ExpandMore as ExpandIcon,
  FastForward as SkipIcon,
  PlayArrow as StartIcon,
  Replay as ReplayIcon,
  Share as ShareIcon,
  SkipNext as NextIcon,
  SystemUpdateAlt as UseIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, {
  FC,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import ShareDialog from '../../components/common/share/ShareDialog';
import ContestantCard from '../../components/arena/contestantCard/ContestantCard';
import LoadoutPicker from '../../components/arena/loadoutPicker/LoadoutPicker';
import RosterBuilder from '../../components/arena/rosterBuilder/RosterBuilder';
import FigurePicker from '../../components/arena/figurePicker/FigurePicker';
import ThemePicker from '../../components/arena/themePicker/ThemePicker';
import StatsPanel from '../../components/arena/statsPanel/StatsPanel';
import ArenaGuide from '../../components/arena/arenaGuide/ArenaGuide';
import FormatPicker from '../../components/arena/formatPicker/FormatPicker';
import SeasonPicker from '../../components/arena/seasonPicker/SeasonPicker';
import NarratorPicker from '../../components/arena/narratorPicker/NarratorPicker';
import PresetPicker from '../../components/arena/presetPicker/PresetPicker';
import TournamentStandings from '../../components/arena/tournamentStandings/TournamentStandings';
import { NpcContext } from '../../contexts/NpcContext';
import { generateNpc } from '../../content/npc';
import ContestantStatus from '../../components/arena/contestantStatus/ContestantStatus';
import MatchSummary from '../../components/arena/matchSummary/MatchSummary';
import RoundView from '../../components/arena/roundView/RoundView';
import HighlightReel from '../../components/arena/highlightReel/HighlightReel';
import ExportMenu from '../../components/arena/exportMenu/ExportMenu';
import {
  canStart,
  contestantSkills,
  figureOf,
  playedSetup,
  tournamentStandings,
  matchSetup,
  simulate,
  summarize,
} from '../../content/arena';
import { renderRoundTitle } from '../../content/arenaText';
import { ARENA_TEXTS } from '../../content/data';
import { ARENA_PREFIX, arenaUrl, decodeArena } from '../../content/share';
import { CharacterContext } from '../../contexts/CharacterContext';
import { DataContext } from '../../contexts/DataContext';
import useArena from '../../hooks/useArena';
import useParty from '../../hooks/useParty';
import useShare from '../../hooks/useShare';
import { useLocale, useT } from '../../i18n';
import type { ArenaSetup, Match, Round } from '../../types/arena';
import {
  SPEED_STEPS,
  SPEEDS,
  type Speed,
  voiceFor,
} from '../../content/storedPlayback';

const Roster: FC<{ setup: ArenaSetup }> = ({ setup }) => {
  const t = useT();
  const arena = useArena();
  if (!setup.contestants.length) {
    return (
      <Typography sx={{ color: 'text.secondary' }}>
        {t('arena.empty')}
      </Typography>
    );
  }
  const grid = {
    display: 'grid',
    gap: 2,
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
  };
  const card = (contestant: ArenaSetup['contestants'][number]) => (
    <ContestantCard
      key={contestant.id}
      contestant={contestant}
      skills={contestantSkills(setup, contestant.id)}
      record={
        contestant.sourceId ? arena.recordOf(contestant.sourceId) : undefined
      }
      onRemove={() => arena.remove(contestant.id)}
    >
      <LoadoutPicker
        id={contestant.id}
        name={contestant.character.firstName}
        perks={contestant.perks}
        items={contestant.items}
        onPerks={(perks) => arena.setPerks(contestant.id, perks)}
        onItems={(items) => arena.setItems(contestant.id, items)}
      />
    </ContestantCard>
  );
  const teams = setup.sides.filter((side) => side.kind === 'team');
  const solos = setup.contestants.filter(
    (c) => setup.sides.find((side) => side.id === c.sideId)?.kind !== 'team',
  );
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {teams.map((side) => (
        <Box component="section" key={side.id} aria-label={side.name}>
          <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
            {t('arena.team')} · {side.name}
          </Typography>
          <Box sx={grid}>
            {setup.contestants.filter((c) => c.sideId === side.id).map(card)}
          </Box>
        </Box>
      ))}
      {solos.length > 0 && (
        <Box component="section" aria-label={t('arena.solo')}>
          {teams.length > 0 && (
            <Typography variant="h5" component="h2" sx={{ mb: 1 }}>
              {t('arena.solo')}
            </Typography>
          )}
          <Box sx={grid}>{solos.map(card)}</Box>
        </Box>
      )}
    </Box>
  );
};

/** Everyone's state before the first round (for the panel during autoplay). */
const startState = (setup: ArenaSetup): Round['after'] =>
  Object.fromEntries(
    setup.contestants.map((c) => {
      const { hp } = contestantSkills(setup, c.id);
      return [
        c.id,
        {
          hp,
          maxHp: hp,
          items: [...c.items],
          standing: true,
          sideId: c.sideId,
          defeats: 0,
        },
      ];
    }),
  );

const isFinale = (events: { eventId: string }[]) =>
  events.some((e) => e.eventId.startsWith('event-finale'));

type MatchViewProps = {
  setup: ArenaSetup;
  /** Rounds revealed; more than the match has shows the summary. */
  shownRounds: number;
  onShow: (rounds: number) => void;
  /** A new draw with the same roster (own matches only). */
  onPlayAgain?: VoidFunction;
  onBack?: VoidFunction;
  /** Takes a shared roster as one's own. */
  onUseRoster?: VoidFunction;
  /** The summary is shown: own matches count for the records (spec 014). */
  onFinished?: (match: Match) => void;
  /** Shown under the summary (a tournament's standings). */
  afterSummary?: ReactNode;
};

/** The match told round by round, up to the rounds the player has revealed. */
const MatchView: FC<MatchViewProps> = ({
  setup,
  shownRounds,
  onShow,
  onPlayAgain,
  onBack,
  onUseRoster,
  onFinished,
  afterSummary,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const [showRolls, setShowRolls] = useState(true);
  const { playback, setPlayback } = useArena();
  const speed = SPEED_STEPS[playback.speed];
  // A match that just started plays by itself when asked to (maintainer feedback).
  const autoStart = playback.autoStart && shownRounds === 1;
  // Autoplay (maintainer feedback): events appear one by one in the last round.
  const [playing, setPlaying] = useState(autoStart);
  const [partial, setPartial] = useState<number | undefined>(
    autoStart ? 1 : undefined,
  );
  // The line that has finished typing itself ("round:events").
  const [typed, setTyped] = useState<string>();
  const { share, fallbackUrl, closeFallback } = useShare();
  // Everything that changes the match, and nothing else (shown rounds).
  const { contestants, sides, seed, figures, theme: arena, season } = setup;
  const match = useMemo(
    () =>
      simulate({
        contestants,
        sides,
        seed,
        shownRounds: 0,
        ...(figures && { figures }),
        ...(arena && { theme: arena }),
        ...(season && { season }),
      }),
    [contestants, sides, seed, figures, arena, season],
  );
  const total = match.rounds.length;
  const shown = Math.min(shownRounds, total);
  const typingKey = partial === undefined ? undefined : `${shown}:${partial}`;
  const finished = shownRounds > total;
  const summary = useMemo(() => summarize(setup, match), [setup, match]);
  const [highlights, setHighlights] = useState(false);
  useEffect(() => {
    if (finished) onFinished?.(match);
  }, [finished, match, onFinished]);
  // With the guests who entered (spec 013), for texts, cards and the summary.
  const full = useMemo(() => matchSetup(setup, match), [setup, match]);
  // A random narrator is drawn from the match's seed, so a replay keeps the same voice.
  const voice = voiceFor(playback.voice, seed);
  const standingAfter = match.rounds.map(
    (round) => Object.values(round.after).filter((f) => f.standing).length,
  );
  const onShare = async () =>
    share({
      title: t('arena.title'),
      url: await arenaUrl(setup),
      copied: 'arena.shared',
    });

  useEffect(() => {
    if (!playing) return;
    // Wait until the line being shown has typed itself.
    if (typingKey !== undefined && typed !== typingKey) return;
    const timer = setTimeout(() => {
      const round = match.rounds[shown - 1];
      const count = partial ?? round?.events.length ?? 0;
      if (round && count < round.events.length) {
        setPartial(count + 1);
      } else if (shownRounds < total) {
        onShow(shownRounds + 1);
        setPartial(1);
      } else {
        onShow(total + 1);
        setPartial(undefined);
        setPlaying(false);
      }
    }, speed.pauseMs);
    return () => clearTimeout(timer);
  }, [
    playing,
    partial,
    shown,
    shownRounds,
    total,
    match,
    onShow,
    typed,
    typingKey,
    speed,
  ]);

  useEffect(() => {
    if (!playing) return;
    const reduced = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    const latest = [...document.querySelectorAll('[data-latest="true"]')].at(
      -1,
    );
    latest?.scrollIntoView?.({
      block: 'center',
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [playing, partial, shown]);

  const showRound = (count: number) => {
    setPlaying(false);
    setPartial(undefined);
    onShow(count);
  };

  const lastShown = match.rounds[shown - 1];
  // While playing, the panel follows the events shown so far.
  const visibleState = useMemo(() => {
    if (!lastShown) return undefined;
    if (partial === undefined) return lastShown.after;
    const start = match.rounds[shown - 2]?.after ?? startState(setup);
    return lastShown.events
      .slice(0, partial)
      .reduce((acc, e) => ({ ...acc, ...e.after }), { ...start });
  }, [lastShown, partial, match, shown, setup]);
  const status = lastShown && visibleState && (
    <ContestantStatus
      setup={full}
      state={visibleState}
      moment={t('arena.statusAfter', {
        round: renderRoundTitle(lastShown, locale, isFinale(lastShown.events)),
      })}
    />
  );

  const story = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}
      >
        <FormControlLabel
          control={
            <Switch
              checked={showRolls}
              onChange={(_, value) => setShowRolls(value)}
            />
          }
          label={t('arena.showRolls')}
        />
        <FormControlLabel
          control={
            <Switch
              checked={playback.autoStart}
              onChange={(_, autoStart) =>
                setPlayback({ ...playback, autoStart })
              }
            />
          }
          label={t('arena.autoStart')}
        />
        <ToggleButtonGroup
          size="small"
          exclusive
          value={playback.speed}
          aria-label={t('arena.speed')}
          onChange={(_, value: Speed | null) =>
            value && setPlayback({ ...playback, speed: value })
          }
        >
          {SPEEDS.map((value) => (
            <ToggleButton key={value} value={value}>
              {t(`arena.speed.${value}`)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>
      {match.rounds.slice(0, shown).map((round, index) => (
        <RoundView
          key={round.number}
          round={round}
          setup={full}
          finale={isFinale(round.events)}
          standing={standingAfter[index]}
          showRolls={showRolls}
          visible={index === shown - 1 ? partial : undefined}
          typing={playing && index === shown - 1 && partial !== undefined}
          onTyped={() => setTyped(typingKey)}
          typeStep={speed.chars}
          voice={voice}
        />
      ))}
      {finished && (
        <MatchSummary
          setup={full}
          summary={summary}
          onWatchMoments={() => setHighlights(true)}
          momentsView={
            highlights ? (
              <HighlightReel
                setup={full}
                moments={summary.moments}
                typeStep={speed.chars}
                embedded
              />
            ) : undefined
          }
        />
      )}
      {finished && afterSummary}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {!finished && (
          <>
            <Button
              variant="contained"
              startIcon={<NextIcon />}
              onClick={() => showRound(shownRounds + 1)}
            >
              {t('arena.nextRound')}
            </Button>
            <Button
              startIcon={playing ? <PauseIcon /> : <PlayIcon />}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? t('arena.pause') : t('arena.autoplay')}
            </Button>
            <Button
              startIcon={<SkipIcon />}
              onClick={() => showRound(total + 1)}
            >
              {t('arena.skip')}
            </Button>
          </>
        )}
        {finished && (
          <Button
            variant="contained"
            startIcon={<ReplayIcon />}
            onClick={() => showRound(1)}
          >
            {t('arena.replay')}
          </Button>
        )}
        {finished && onPlayAgain && (
          <Button startIcon={<AgainIcon />} onClick={onPlayAgain}>
            {t('arena.playAgain')}
          </Button>
        )}
        <Button startIcon={<ShareIcon />} onClick={() => void onShare()}>
          {t('arena.share')}
        </Button>
        {finished && <ExportMenu setup={setup} match={match} voice={voice} />}
        {onUseRoster && (
          <Button startIcon={<UseIcon />} onClick={onUseRoster}>
            {t('arena.useRoster')}
          </Button>
        )}
        {onBack && (
          <Button startIcon={<BackIcon />} onClick={onBack}>
            {t('arena.backToSetup')}
          </Button>
        )}
      </Box>
      <ShareDialog url={fallbackUrl} onClose={closeFallback} />
    </Box>
  );

  if (!wide) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {status && (
          <Accordion disableGutters>
            <AccordionSummary expandIcon={<ExpandIcon />}>
              {t('arena.status')}
            </AccordionSummary>
            <AccordionDetails>{status}</AccordionDetails>
          </Accordion>
        )}
        {story}
      </Box>
    );
  }
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 320px',
        gap: 4,
        alignItems: 'start',
      }}
    >
      {story}
      <Box
        sx={{
          position: 'sticky',
          top: 16,
          maxHeight: 'calc(100vh - 32px)',
          overflowY: 'auto',
          pr: 1,
        }}
      >
        {status}
      </Box>
    </Box>
  );
};

type Shared = 'loading' | 'unreadable' | ArenaSetup | undefined;

/** A match opened from an `#a1.` link (spec 012 US5): read-only, with its own progress. */
const SharedMatch: FC<{ shared: ArenaSetup }> = ({ shared }) => {
  const t = useT();
  const arena = useArena();
  const navigate = useNavigate();
  const [shownRounds, setShownRounds] = useState(1);
  return (
    <MatchView
      setup={shared}
      shownRounds={shownRounds}
      onShow={setShownRounds}
      onUseRoster={() => {
        if (!window.confirm(t('arena.useRosterConfirm'))) return;
        arena.replace({ ...shared, shownRounds: 0 });
        void navigate('/arena', { replace: true });
      }}
    />
  );
};

const useSharedMatch = (): Shared => {
  const { hash } = useLocation();
  const data = hash.startsWith(`#${ARENA_PREFIX}`)
    ? hash.slice(ARENA_PREFIX.length + 1)
    : undefined;
  const [result, setResult] = useState<{ data: string; setup: Shared }>();
  useEffect(() => {
    if (!data) return;
    let active = true;
    void decodeArena(data).then((setup) => {
      if (active) setResult({ data, setup: setup ?? 'unreadable' });
    });
    return () => {
      active = false;
    };
  }, [data]);
  if (!data) return undefined;
  return result?.data === data ? result.setup : 'loading';
};

/** The arena (spec 012): build a roster, then watch the match. */
const Arena: FC = () => {
  const t = useT();
  const { locale } = useLocale();
  const arena = useArena();
  const { setup } = arena;
  const current = useContext(CharacterContext)?.character;
  const saved = useContext(DataContext)?.characters ?? [];
  // Optional: the page also works without side characters (tests, stories).
  const npcs = useContext(NpcContext);
  const { party, savedParties } = useParty();
  const start = canStart(setup);
  const watching = setup.shownRounds > 0 && start.ok;
  // In a tournament, each match has its own seed (spec 016).
  const { tournament } = setup;
  const played = playedSetup(setup);
  // What was drawn for this match, when asked to (maintainer feedback).
  const drawn = [
    (setup.randomTheme || tournament?.randomArena) &&
      (played.theme
        ? ARENA_TEXTS[locale].themes[played.theme]?.name
        : t('arena.themeClassic')),
    setup.randomSeason &&
      (played.season
        ? ARENA_TEXTS[locale].seasons[played.season]?.name
        : t('arena.seasonNone')),
  ].filter((x): x is string => !!x);
  // Several whole matches to replay: only when the setup changes.
  const { contestants, sides, seed, theme, figures, season } = setup;
  const { randomTheme, randomSeason } = setup;
  const matchIndex = tournament?.current;
  const randomArena = tournament?.randomArena;
  const matches = tournament?.matches ?? 3;
  const standings = useMemo(
    () =>
      matchIndex === undefined
        ? undefined
        : tournamentStandings(
            {
              contestants,
              sides,
              seed,
              theme,
              figures,
              season,
              randomTheme,
              randomSeason,
              tournament: { matches, current: 0, randomArena },
              shownRounds: 0,
            },
            matchIndex,
          ),
    [
      contestants,
      sides,
      seed,
      theme,
      figures,
      season,
      randomTheme,
      randomSeason,
      matches,
      randomArena,
      matchIndex,
    ],
  );
  const shared = useSharedMatch();

  if (shared) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          maxWidth: 1240,
          mx: 'auto',
        }}
      >
        <Typography variant="h3" component="h1">
          {t('arena.sharedTitle')}
        </Typography>
        {shared === 'loading' && (
          <CircularProgress aria-label={t('arena.sharedTitle')} />
        )}
        {shared === 'unreadable' && (
          <Alert severity="error">{t('arena.unreadable')}</Alert>
        )}
        {typeof shared === 'object' && <SharedMatch shared={shared} />}
      </Box>
    );
  }

  if (watching) {
    return (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          maxWidth: 1240,
          mx: 'auto',
        }}
      >
        <Typography variant="h3" component="h1">
          {t('arena.title')}
        </Typography>
        {(tournament || drawn.length > 0) && (
          <Typography
            variant="h5"
            component="p"
            sx={{ color: 'text.secondary' }}
          >
            {[
              tournament &&
                t('arena.matchOf', {
                  current: tournament.current + 1,
                  total: tournament.matches,
                }),
              ...drawn,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Typography>
        )}
        <MatchView
          key={played.seed}
          setup={played}
          shownRounds={setup.shownRounds}
          onShow={arena.showRounds}
          onPlayAgain={arena.newDraw}
          onBack={() => arena.showRounds(0)}
          onFinished={(match) => arena.recordMatch(played, match)}
          afterSummary={
            tournament && (
              <>
                <TournamentStandings
                  setup={setup}
                  standings={standings ?? []}
                  played={tournament.current + 1}
                  total={tournament.matches}
                />
                {tournament.current < tournament.matches - 1 && (
                  <Box>
                    <Button
                      variant="contained"
                      startIcon={<NextIcon />}
                      onClick={arena.nextMatch}
                    >
                      {t('arena.nextMatch')}
                    </Button>
                  </Box>
                )}
              </>
            )
          }
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        maxWidth: 1200,
        mx: 'auto',
      }}
    >
      <Box>
        <Typography variant="h3" component="h1">
          {t('arena.title')}
        </Typography>
        <Typography sx={{ color: 'text.secondary' }}>
          {t('arena.intro')}
        </Typography>
      </Box>
      <RosterBuilder
        count={setup.contestants.length}
        current={current}
        saved={saved.filter((c) => c.id)}
        party={party}
        savedParties={savedParties}
        onAddCharacter={arena.addCharacter}
        onAddParty={(p) => arena.addParty(p, locale)}
        onAddRandom={arena.addRandom}
        onFill={(target, shape) => arena.fill(target, shape, locale)}
        onRandomLoadouts={arena.randomLoadouts}
        onClear={arena.clear}
      />
      <Box component="section" aria-labelledby="arena-settings">
        <Typography
          id="arena-settings"
          variant="h5"
          component="h2"
          sx={{ mb: 2 }}
        >
          {t('arena.settings')}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 2,
            alignItems: 'flex-start',
            // One choice per line on a phone, all the same width.
            '& > *': { flex: { xs: '1 1 100%', sm: '0 1 auto' } },
            '& .MuiFormControl-root': { width: { xs: '100%', sm: 'auto' } },
          }}
        >
          <PresetPicker
            config={arena.config}
            saved={arena.presets}
            onApply={arena.setConfig}
            onSave={arena.savePreset}
            onDelete={arena.deletePreset}
          />
          <ThemePicker
            theme={arena.config.theme}
            onChange={(value) =>
              arena.setConfig({ ...arena.config, theme: value })
            }
          />
          <SeasonPicker
            season={arena.config.season}
            onChange={(value) =>
              arena.setConfig({ ...arena.config, season: value })
            }
          />
          <FormatPicker
            matches={arena.config.matches}
            onChange={(value) =>
              arena.setConfig({ ...arena.config, matches: value })
            }
          />
          <NarratorPicker
            voice={arena.config.voice}
            onChange={(voice) => arena.setConfig({ ...arena.config, voice })}
          />
        </Box>
      </Box>
      <FigurePicker
        figures={setup.figures ?? []}
        saved={npcs?.savedNpcs ?? []}
        onAdd={arena.addFigure}
        onRemove={arena.removeFigure}
        onRandom={() => arena.addFigure(figureOf(generateNpc()))}
      />
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}
      >
        <Button
          variant="contained"
          size="large"
          startIcon={<StartIcon />}
          disabled={!start.ok}
          onClick={() => arena.showRounds(1)}
        >
          {t('arena.start')}
        </Button>
        {!start.ok && setup.contestants.length > 0 && (
          <Alert severity="info" sx={{ flexGrow: 1 }}>
            {t('arena.tooFew')}
          </Alert>
        )}
      </Box>
      <Typography variant="h5" component="h2">
        {t('arena.roster')}
      </Typography>
      <Roster setup={setup} />
      <ArenaGuide />
      <StatsPanel stats={arena.stats} />
    </Box>
  );
};

export default Arena;
