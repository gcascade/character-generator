import {
  Add as NewIcon,
  ArrowBack as BackIcon,
  MenuBook as BookIcon,
} from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import NarratorPicker from '../../components/arena/narratorPicker/NarratorPicker';
import CampaignList from '../../components/campaign/campaignList/CampaignList';
import ClosedBook from '../../components/campaign/closedBook/ClosedBook';
import CharacterSheet from '../../components/campaign/characterSheet/CharacterSheet';
import DecisionPanel from '../../components/campaign/decisionPanel/DecisionPanel';
import DiceRoll from '../../components/campaign/diceRoll/DiceRoll';
import GameBar from '../../components/campaign/gameBar/GameBar';
import MiniMap, { MapDialog } from '../../components/campaign/miniMap/MiniMap';
import OutcomeView from '../../components/campaign/outcomeView/OutcomeView';
import PartyComposer from '../../components/campaign/partyComposer/PartyComposer';
import PartyFrames from '../../components/campaign/partyFrames/PartyFrames';
import QuestJournal from '../../components/campaign/questJournal/QuestJournal';
import ScenePage from '../../components/campaign/scenePage/ScenePage';
import SharedArc from '../../components/campaign/sharedArc/SharedArc';
import TabBar, {
  TAB_BAR_HEIGHT,
} from '../../components/campaign/tabBar/TabBar';
import IntroCards from '../../components/campaign/introCards/IntroCards';
import TaleView, {
  type TaleLine,
} from '../../components/campaign/taleView/TaleView';
import Trail from '../../components/campaign/trail/Trail';
import ExportMenu from '../../components/common/exportMenu/ExportMenu';
import PageTitle from '../../components/common/pageTitle/PageTitle';
import ShareDialog from '../../components/common/share/ShareDialog';
import {
  castMember,
  characterOf,
  storiesWaiting,
} from '../../content/campaign';
import {
  chronicleHtml,
  chronicleOf,
  chronicleText,
} from '../../content/campaignChronicle';
import { closingAt } from '../../content/campaignClosing';
import EpilogueView from '../../components/campaign/epilogueView/EpilogueView';
import { isLetterNews } from '../../content/campaignFinale';
import { questOf } from '../../content/campaignQuest';
import {
  endLine,
  endTitleKey,
  exitOf,
  fateLine,
  goalOf,
  leavingLine,
  narratorLine,
  openingLines,
  pendingSetting,
  refusedLine,
  renderDecision,
  renderEntry,
  talkReply,
  villainOf,
  type DialogueLine,
} from '../../content/campaignText';
import type { SpokenLine } from '../../components/campaign/dialogueView/DialogueView';
import { keyedOptions, newsOf, type News } from '../../content/campaignView';
import { traceOf } from '../../content/campaignLegacy';
import { meetingsOf, type Meeting } from '../../content/campaignIntros';
import { pendingBeats } from '../../content/campaignBeats';
import { renderParty } from '../../content/party';
import {
  CAMPAIGN_PREFIX,
  campaignArcUrl,
  decodeCampaignArc,
} from '../../content/share';
import { SPEED_STEPS, voiceFor } from '../../content/storedPlayback';
import useArena from '../../hooks/useArena';
import useCampaign from '../../hooks/useCampaign';
import useCampaignKeys from '../../hooks/useCampaignKeys';
import useParty from '../../hooks/useParty';
import usePanels from '../../hooks/usePanels';
import useShare from '../../hooks/useShare';
import { reducedMotion } from '../../hooks/useTypewriter';
import { useLocale, useT } from '../../i18n';
import type {
  Campaign as CampaignData,
  CampaignState,
  Entry,
} from '../../types/campaign';
import type { Character } from '../../types/character';

/** The last decision taken (a situation's choice or a road), and what the narrator told after it. */
const lastDecision = (state: CampaignState) => {
  const announced: Entry[] = [];
  for (let i = state.history.length - 1; i >= 0; i--) {
    const entry = state.history[i];
    if (entry.kind !== 'announcement') {
      return { entry, at: i, announced: announced.reverse() };
    }
    announced.push(entry);
  }
  return { entry: undefined, at: -1, announced: announced.reverse() };
};

/** Spec 026: the last evening opens on its own words: what was decided before it is not told again. */
const sinceClosing = (
  state: CampaignState,
  last: ReturnType<typeof lastDecision>,
): ReturnType<typeof lastDecision> => {
  const from = closingAt(state);
  if (!state.closing || last.at > from) return last;
  return { entry: undefined, at: -1, announced: state.history.slice(from) };
};

/** The dice take longer when the tale is told slowly. */
const DICE_PACE = { slow: 1.3, normal: 1, fast: 0.6 } as const;

/** Spec 022 stage 2: the reply made in a conversation, with the face of who said it. */
const spokenReply = (
  entry: Entry,
  state: CampaignState,
  campaign: CampaignData,
  locale: ReturnType<typeof useLocale>['locale'],
): SpokenLine | undefined => {
  const line = talkReply(entry, state, campaign, locale);
  return (
    line && {
      ...line,
      ...(line.member && { character: characterOf(campaign, line.member) }),
    }
  );
};

/** The narrator's lines and the scene, for the decision now waiting. */
const taleLines = (
  campaign: CampaignData,
  state: CampaignState,
  voice: ReturnType<typeof voiceFor>,
  locale: ReturnType<typeof useLocale>['locale'],
  scene: string,
  /** Spec 020 stage 4: the scene told as speech, when it is a dialogue. */
  dialogue?: DialogueLine[],
): TaleLine[] => {
  const say = (
    line: Parameters<typeof narratorLine>[0],
    actor?: string,
  ): TaleLine => ({
    narrator: true,
    text: narratorLine(
      line,
      voice,
      locale,
      campaign,
      state.arc,
      `${state.index}:${line}`,
      actor,
    ),
  });
  const lines: TaleLine[] = [];
  const {
    entry: last,
    at,
    announced,
  } = sinceClosing(state, lastDecision(state));
  if (last?.kind === 'situation' || last?.kind === 'crossroads') {
    const death = last.effects.find((e) => e.kind === 'death');
    if (death && 'member' in death) lines.push(say('death', death.member));
    else if (last.effects.some((e) => e.kind === 'dire' && e.escalated)) {
      lines.push(say('escalation', last.actor));
    } else if (last.effects.some((e) => e.kind === 'dire')) {
      lines.push(say('dire', last.actor));
    }
  }
  // Spec 020 stage 3: the company leaves the scene that just ended, before what comes next.
  const leaving = at >= 0 && leavingLine(campaign, state, at, locale);
  if (leaving) lines.push({ text: leaving, leaving: true });
  // The campaign or the arc opens: the season, the place, the company (maintainer feedback); an adversary who comes
  // back is announced right after (spec 020 stage 4).
  if (!state.closing && state.log.every((e) => e.kind === 'announcement')) {
    for (const text of openingLines(campaign, state, locale))
      lines.push({ text });
    lines.push(say('opening'));
  }
  // Time told by the narrator: the season, hunger, the adversary's advance (stage 2).
  // Spec 029: what the letters say comes after the arc's last words.
  const over = state.pending?.kind === 'arcEnd';
  const tell = (entry: Entry): TaleLine => ({
    narrator: true,
    text: renderEntry(entry, state, campaign, locale, state.arc, voice),
  });
  for (const entry of announced)
    if (!over || !isLetterNews(entry)) lines.push(tell(entry));
  if (state.ending) {
    lines.push(say(state.ending));
    // What became of everyone comes after, as chapters (`EpilogueView`).
    return lines;
  }
  if (state.pending?.kind === 'arcEnd') {
    lines.push(say(endLine(state, state.arc, state.pending.ending, locale)));
    // Spec 027: what becomes of what the adversary was doing.
    const fate = fateLine(state, campaign, state.arc, locale);
    if (fate) lines.push({ text: fate });
    lines.push(...announced.filter(isLetterNews).map(tell));
    return lines;
  }
  // In town, the streets and a building are described once, not after every purchase (stage 3).
  const inTown = last?.kind === 'town' || last?.kind === 'service';
  const told =
    (state.pending?.kind === 'town' && inTown) ||
    (state.pending?.kind === 'service' && last?.kind === 'service');
  // Spec 020 stage 5: a barred town says so on arrival.
  const refused = !told && refusedLine(campaign, state, locale);
  if (refused) lines.push({ text: refused });
  if (scene && !told) {
    // Spec 020 stage 3: a new scene opens on its sky and its place.
    const setting = pendingSetting(campaign, state, locale);
    // Spec 024 stage 3: a member reacts in character; what is at stake is said after the scene.
    const beats = pendingBeats(campaign, state, locale);
    const opening = [setting, beats.reaction].filter(Boolean).join(' ');
    if (opening) lines.push({ text: opening });
    if (dialogue) {
      // The scene's first sentence sets the stage; then the people speak. Screen readers keep the whole text.
      const stage = scene.split(/(?<=[.!?])\s+/)[0];
      lines.push({ text: stage });
      lines.push({
        text: scene,
        dialogue: dialogue.map((line) => ({
          ...line,
          ...(line.member && { character: characterOf(campaign, line.member) }),
          ...(line.cast && { npc: castMember(campaign, line.cast)?.npc }),
          ...(line.trace && {
            character: traceOf(campaign, line.trace)?.member,
          }),
        })),
      });
    } else for (const text of scene.split('\n\n')) lines.push({ text });
    if (beats.stake) lines.push({ text: beats.stake });
  }
  return lines;
};

const hidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

const NO_NEWS: News = {
  clues: [],
  hurt: [],
  members: false,
  leads: false,
};

/**
 * What changed with the last choice made here (spec 020 stage 6, US9): never on opening a campaign, so nothing
 * replays on reload.
 */
const useNews = (state: CampaignState | undefined, chose: boolean) => {
  const [seen, setSeen] = useState<{ state?: CampaignState; news: News }>({
    news: NO_NEWS,
  });
  if (state !== seen.state) {
    const news =
      chose && seen.state && state && seen.state.index !== state.index
        ? newsOf(seen.state, state)
        : NO_NEWS;
    setSeen({ state, news });
    return news;
  }
  return seen.news;
};

const Play: FC<{ id: string }> = ({ id }) => {
  const t = useT();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const { current, open, choose, retire, rename, campaigns } = useCampaign();
  const { playback, setPlayback } = useArena();
  const { share, fallbackUrl, closeFallback } = useShare();
  const [readyAt, setReadyAt] = useState(-1);
  // The dice are rolled with suspense after a choice made here, not when a campaign is opened again.
  const [choseAt, setChoseAt] = useState<number>();
  const [rolledAt, setRolledAt] = useState(-1);
  // The state as it was before the last choice: what surrounds the scene shows it while the dice roll, so that
  // nothing (gold, standing, frames, seals) tells the outcome before the dice do.
  const [before, setBefore] = useState<CampaignState>();
  const panels = usePanels();
  /** Spec 026 stage 3: the epilogue has been read here, and the book closed. */
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (current?.campaign.id !== id) open(id);
  }, [id, current?.campaign.id, open]);

  const playing = current?.campaign.id === id ? current : undefined;
  const voice = voiceFor(playback.voice, playing?.campaign.seed ?? '');
  const view = useMemo(() => {
    if (!playing) return undefined;
    const { campaign, state } = playing;
    const decision = renderDecision(state, campaign, locale);
    const last = state.log.at(-1);
    const { entry: decided, at } = sinceClosing(state, lastDecision(state));
    const shownOutcome = decided?.kind !== 'arcEnd' ? decided : undefined;
    return {
      decision,
      outcome: shownOutcome && {
        entry: shownOutcome,
        // Spec 022 stage 2: a reply in a conversation is shown as a bubble, not in the text.
        text: renderEntry(
          shownOutcome,
          state,
          campaign,
          locale,
          state.arc,
          'classic',
          false,
        ),
        said: spokenReply(shownOutcome, state, campaign, locale),
        exit: exitOf(state, campaign, at, locale),
      },
      lines: taleLines(
        campaign,
        state,
        voice,
        locale,
        decision?.text ?? '',
        decision?.dialogue,
      ),
      last,
    };
  }, [playing, locale, voice]);

  const state = playing?.state;
  const ready = !!state && readyAt === state.index;
  const rolling =
    !!state &&
    choseAt !== undefined &&
    choseAt !== state.index &&
    rolledAt !== state.index &&
    view?.outcome?.entry.roll !== undefined &&
    // Only a roll this choice made: leaving a shop shows the scene before it again, without its dice.
    view.outcome.entry.index >= choseAt &&
    !reducedMotion();
  /** What surrounds the scene: the state before the choice while the dice roll, else the current one. */
  const around = rolling && before ? before : state;
  const news = useNews(around, choseAt !== undefined);
  // Spec 024 stage 2: the cards of people met since the last choice (on opening: those of the scene on the table).
  const playingCampaign = playing?.campaign;
  const metBefore = useMemo(
    () =>
      before && playingCampaign
        ? new Set(meetingsOf(playingCampaign, before).map((m) => m.key))
        : undefined,
    [before, playingCampaign],
  );
  const newlyMet = useCallback(
    (m: Meeting) => !metBefore?.has(m.key),
    [metBefore],
  );
  const { tell } = panels;
  useEffect(() => {
    // Stage 6, phone: a red dot on the tabs that hold something new.
    tell([
      ...(news.clues.length || news.leads ? (['journal'] as const) : []),
      ...(news.hurt.length || news.members ? (['company'] as const) : []),
    ]);
  }, [news, tell]);
  const decide = (index: number) => {
    if (!state) return;
    setChoseAt(state.index);
    setBefore(state);
    choose(index);
  };
  const firstMember = state?.order.find(
    (m) => state.members[m]?.status === 'free',
  );
  // Stage 6 (US12): play with the keyboard once the scene is told.
  useCampaignKeys({
    onChoose: (n) => {
      const option = view?.decision && keyedOptions(view.decision.options)[n];
      // Ending the campaign asks twice: never on one key.
      if (option && option.id !== 'retire' && option.id !== 'last')
        decide(option.index);
    },
    onJournal: () => panels.open({ kind: 'journal' }),
    onMap: () => panels.open({ kind: 'map' }),
    onCompany: () =>
      panels.open({ kind: 'company', member: firstMember ?? state?.order[0] }),
    onClose: panels.close,
    enabled: ready && !rolling && !!view?.decision,
    panelOpen: !!panels.panel,
  });

  if (!playing || !view || !state || !around) {
    const known = campaigns.some((c) => c.id === id);
    return known ? null : (
      <Box sx={{ display: 'grid', gap: 2, justifyItems: 'start' }}>
        <Typography>{t('campaign.notFound')}</Typography>
        <Button startIcon={<BackIcon />} onClick={() => navigate('/campaign')}>
          {t('campaign.back')}
        </Button>
      </Box>
    );
  }

  const { campaign } = playing;
  const goal = goalOf(campaign, state.arc, locale);
  const villain = villainOf(campaign, state.arc, locale);
  const quest = questOf(campaign, around, locale);
  const pendingActor =
    state.pending?.kind === 'situation' ? state.pending.actor : undefined;
  const sceneCharacters = [pendingActor]
    .map((m) => (m ? characterOf(campaign, m) : undefined))
    .filter((c): c is Character => !!c);
  const counts = (ending: string) =>
    state.endings.filter((e) => e === ending).length;
  const panel = panels.panel;
  const openCompany = (member?: string) =>
    panels.open({
      kind: 'company',
      member: member ?? firstMember ?? state.order[0],
    });

  const shareArc = async () =>
    share({
      title: goal.title,
      url: await campaignArcUrl(campaign, state.arc),
      copied: 'campaign.share.copied',
    });
  const exportMenu = (
    <ExportMenu
      labels={{
        button: t('campaign.export'),
        page: t('campaign.exportPage'),
        text: t('campaign.exportText'),
      }}
      file={`campaign-${campaign.seed.replace(/[^\w-]/g, '').slice(0, 24)}`}
      text={() => chronicleText(chronicleOf(campaign, state, locale, voice))}
      page={(portrait) =>
        chronicleHtml(chronicleOf(campaign, state, locale, voice), (m) => {
          const c = characterOf(campaign, m);
          return c && portrait(c);
        })
      }
    />
  );
  // Spec 026 stage 3: over since before this visit, or just closed here, the campaign is a book.
  if (state.ending && (choseAt === undefined || closed))
    return (
      <>
        <ClosedBook
          campaign={campaign}
          state={state}
          voice={voice}
          focused={closed}
          onBack={() => navigate('/campaign')}
          onRename={rename}
          onShare={shareArc}
          exportMenu={exportMenu}
        />
        <ShareDialog url={fallbackUrl} onClose={closeFallback} />
      </>
    );

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        // Stage 6: the tab bar never covers the cards.
        pb: { xs: `${TAB_BAR_HEIGHT + 16}px`, sm: 0 },
      }}
    >
      <Box sx={hidden}>{t('campaign.keys.hint')}</Box>
      <GameBar
        campaign={campaign}
        state={around}
        active={panel?.kind}
        news={news}
        onJournal={() => panels.open({ kind: 'journal' })}
        onMap={() => panels.open({ kind: 'map' })}
        onCompany={() => openCompany()}
        onBack={() => navigate('/campaign')}
        onRename={rename}
        onShare={shareArc}
        onRetire={
          state.ending || state.closing
            ? undefined
            : () => {
                setChoseAt(state.index);
                setBefore(state);
                retire();
              }
        }
        narrator={
          <NarratorPicker
            voice={playback.voice}
            onChange={(choice) => setPlayback({ ...playback, voice: choice })}
          />
        }
        exportMenu={exportMenu}
      />
      {quest.act ? (
        <Trail
          quest={quest}
          fresh={news.clues}
          corner={
            phone && (
              <MiniMap
                campaign={campaign}
                state={around}
                medallion
                onExpand={() => panels.open({ kind: 'map' })}
              />
            )
          }
        />
      ) : (
        // Arcs begun before the plot: the goal and the adversary, as before.
        <Box component="section" aria-label={t('campaign.trail.label')}>
          <Typography
            variant="h5"
            component="h2"
            sx={{ color: 'primary.main' }}
          >
            {goal.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t('campaign.villain')} — {villain.name}
            {villain.epithet && `, ${villain.epithet}`}
          </Typography>
          <Typography sx={{ mt: 0.5 }}>{goal.text}</Typography>
        </Box>
      )}
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'start',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(0, 1fr) 300px',
          },
        }}
      >
        <Box data-region="main" sx={{ minWidth: 0 }}>
          <ScenePage campaign={campaign} state={around}>
            {rolling && view.outcome ? (
              <DiceRoll
                key={state.index}
                name={
                  characterOf(campaign, view.outcome.entry.actor ?? '')
                    ?.firstName ?? ''
                }
                roll={view.outcome.entry.roll!}
                rolls={view.outcome.entry.rolls}
                chance={view.outcome.entry.chance ?? 0}
                outcome={view.outcome.entry.outcome}
                pace={DICE_PACE[playback.speed]}
                onDone={() => setRolledAt(state.index)}
              />
            ) : (
              <>
                {view.outcome && (
                  <OutcomeView
                    entry={view.outcome.entry}
                    text={view.outcome.text}
                    exit={view.outcome.exit}
                    said={view.outcome.said}
                    campaign={campaign}
                  />
                )}
                <TaleView
                  key={`${state.index}-${locale}`}
                  lines={view.lines}
                  characters={sceneCharacters}
                  step={SPEED_STEPS[playback.speed].chars}
                  onDone={() => setReadyAt(state.index)}
                />
                {ready && (
                  // Spec 024 stage 2: who the company met since the last choice.
                  <IntroCards
                    campaign={campaign}
                    state={state}
                    from={metBefore ? 0 : state.history.length}
                    only={newlyMet}
                  />
                )}
                {state.pending?.kind === 'arcEnd' && (
                  <Typography variant="h5" component="p">
                    {t(endTitleKey(state, state.arc, state.pending.ending))}
                  </Typography>
                )}
                {view.decision && (
                  <DecisionPanel
                    decision={view.decision}
                    onChoose={decide}
                    disabled={!ready}
                    characterOf={(m) => characterOf(campaign, m)}
                    waiting={storiesWaiting(state, campaign)}
                  />
                )}
              </>
            )}
            {state.ending && ready && (
              <EpilogueView campaign={campaign} state={state} />
            )}
            {state.ending && (
              <Box sx={{ display: 'grid', gap: 1 }}>
                <Typography variant="h5" component="p">
                  {t(`campaign.over.${state.ending}`)}
                </Typography>
                <Typography color="text.secondary">
                  {t('campaign.endings', {
                    victories: counts('victory'),
                    bitter: counts('bittersweet'),
                    defeats: counts('defeat') + counts('forestalled'),
                    cold: counts('cold') + counts('late'),
                    escape: counts('escape'),
                  })}
                </Typography>
                {ready && (
                  <Box>
                    <Button
                      variant="contained"
                      startIcon={<BookIcon />}
                      onClick={() => setClosed(true)}
                    >
                      {t('campaign.book.close')}
                    </Button>
                  </Box>
                )}
              </Box>
            )}
          </ScenePage>
        </Box>
        {!phone && (
          <Box
            component="aside"
            data-region="side"
            sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}
          >
            <MiniMap
              campaign={campaign}
              state={around}
              onExpand={() => panels.open({ kind: 'map' })}
            />
            <PartyFrames
              campaign={campaign}
              state={around}
              onOpen={openCompany}
              shaking={news.hurt}
            />
          </Box>
        )}
      </Box>
      {phone && (
        <TabBar
          tab={panels.tab}
          news={panels.news}
          onTab={(tab) =>
            tab === 'company' ? openCompany() : panels.select(tab)
          }
        />
      )}
      <QuestJournal
        campaign={campaign}
        state={around}
        voice={voice}
        open={panel?.kind === 'journal'}
        onClose={panels.close}
      />
      <MapDialog
        campaign={campaign}
        state={around}
        open={panel?.kind === 'map'}
        onClose={panels.close}
      />
      <CharacterSheet
        campaign={campaign}
        state={around}
        member={panel?.kind === 'company' ? panel.member : undefined}
        onClose={panels.close}
        onSwitch={(member) => panels.open({ kind: 'company', member })}
      />
      <ShareDialog url={fallbackUrl} onClose={closeFallback} />
    </Box>
  );
};

type Shared =
  | 'loading'
  | 'unreadable'
  | { campaign: CampaignData; arc: number }
  | undefined;

/** An arc opened from a `#g1.` link (stage 5), decoded once per link. */
const useSharedArc = (): Shared => {
  const { hash } = useLocation();
  const data = hash.startsWith(`#${CAMPAIGN_PREFIX}`)
    ? hash.slice(CAMPAIGN_PREFIX.length + 1)
    : undefined;
  const [result, setResult] = useState<{ data: string; shared: Shared }>();
  useEffect(() => {
    if (!data) return;
    let active = true;
    void decodeCampaignArc(data).then((shared) => {
      if (active) setResult({ data, shared: shared ?? 'unreadable' });
    });
    return () => {
      active = false;
    };
  }, [data]);
  if (!data) return undefined;
  return result?.data === data ? result.shared : 'loading';
};

/** Campaign mode (spec 018): the list, the composer and the play view. */
const Campaign: FC = () => {
  const t = useT();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { id } = useParams();
  const { locale } = useLocale();
  const { campaigns, start, remove } = useCampaign();
  const { savedParties } = useParty();
  const composing = pathname.replace(/\/$/, '').endsWith('/campaign/new');
  const shared = useSharedArc();
  const { playback } = useArena();

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
      <PageTitle>{t('page.campaign')}</PageTitle>
      {shared && !id && !composing ? (
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Typography variant="h5" component="p">
            {t('campaign.share.title')}
          </Typography>
          {shared === 'loading' && (
            <CircularProgress aria-label={t('campaign.share.title')} />
          )}
          {shared === 'unreadable' && (
            <Alert severity="error">{t('campaign.share.unreadable')}</Alert>
          )}
          {typeof shared === 'object' && (
            <SharedArc
              campaign={shared.campaign}
              arc={shared.arc}
              voice={voiceFor(playback.voice, shared.campaign.seed)}
              onStart={(company) => navigate(`/campaign/${start(company)}`)}
            />
          )}
        </Box>
      ) : composing ? (
        <PartyComposer
          onStart={(company, partyId) => {
            // A saved party keeps its name as the company's (maintainer feedback).
            const party = savedParties.find((p) => p.id === partyId);
            navigate(
              `/campaign/${start(
                company,
                partyId,
                party?.hook?.placeId,
                party && renderParty(party, locale).name,
              )}`,
            );
          }}
        />
      ) : id ? (
        // One campaign's page never keeps another's dice, panels or closed book.
        <Play key={id} id={id} />
      ) : (
        <Box sx={{ '& > * + *': { mt: 2 } }}>
          <Typography>{t('campaign.intro')}</Typography>
          <Box>
            <Button
              variant="contained"
              startIcon={<NewIcon />}
              onClick={() => navigate('/campaign/new')}
            >
              {t('campaign.new')}
            </Button>
          </Box>
          <CampaignList
            campaigns={campaigns}
            onResume={(campaignId) => navigate(`/campaign/${campaignId}`)}
            onDelete={remove}
          />
        </Box>
      )}
    </Box>
  );
};

export default Campaign;
