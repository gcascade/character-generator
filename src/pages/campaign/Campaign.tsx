import {
  Add as NewIcon,
  ArrowBack as BackIcon,
  ExpandMore as ExpandIcon,
  Flag as RetireIcon,
  Share as ShareIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Typography,
} from '@mui/material';
import React, { FC, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import NarratorPicker from '../../components/arena/narratorPicker/NarratorPicker';
import CampaignList from '../../components/campaign/campaignList/CampaignList';
import CompanySheet from '../../components/campaign/companySheet/CompanySheet';
import DecisionPanel from '../../components/campaign/decisionPanel/DecisionPanel';
import { epilogueOf } from '../../content/campaignEpilogue';
import DiceRoll from '../../components/campaign/diceRoll/DiceRoll';
import { reducedMotion } from '../../hooks/useTypewriter';
import Journal from '../../components/campaign/journal/Journal';
import CampaignMap from '../../components/campaign/campaignMap/CampaignMap';
import { itineraryOf, mapOf } from '../../content/campaignMap';
import SharedArc from '../../components/campaign/sharedArc/SharedArc';
import ExportMenu from '../../components/common/exportMenu/ExportMenu';
import ShareDialog from '../../components/common/share/ShareDialog';
import {
  chronicleHtml,
  chronicleOf,
  chronicleText,
} from '../../content/campaignChronicle';
import {
  CAMPAIGN_PREFIX,
  campaignArcUrl,
  decodeCampaignArc,
} from '../../content/share';
import useShare from '../../hooks/useShare';
import OutcomeView from '../../components/campaign/outcomeView/OutcomeView';
import PartyComposer from '../../components/campaign/partyComposer/PartyComposer';
import Trail from '../../components/campaign/trail/Trail';
import { questOf } from '../../content/campaignQuest';
import { standingOf } from '../../content/campaignMarks';
import { CAMPAIGN_TEXTS } from '../../content/data';
import TaleView, {
  type TaleLine,
} from '../../components/campaign/taleView/TaleView';
import PageTitle from '../../components/common/pageTitle/PageTitle';
import {
  BUILDING_ICONS,
  PLACE_ICONS,
} from '../../components/campaign/decisionPanel/DecisionPanel';
import {
  castMember,
  characterOf,
  dangerOf,
  seasonOf,
  townOf,
} from '../../content/campaign';
import HintChip from '../../components/common/hintChip/HintChip';
import SkyChip from '../../components/campaign/skyChip/SkyChip';
import {
  endLine,
  endTitleKey,
  exitOf,
  goalOf,
  leavingLine,
  narratorLine,
  pendingSetting,
  openingLines,
  placeTitle,
  refusedLine,
  renderDecision,
  renderEntry,
  villainOf,
  type DialogueLine,
} from '../../content/campaignText';
import { SPEED_STEPS, voiceFor } from '../../content/storedPlayback';
import useArena from '../../hooks/useArena';
import useCampaign from '../../hooks/useCampaign';
import useParty from '../../hooks/useParty';
import { renderParty } from '../../content/party';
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

/** The dice take longer when the tale is told slowly. */
const DICE_PACE = { slow: 1.3, normal: 1, fast: 0.6 } as const;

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
  const { entry: last, at, announced } = lastDecision(state);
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
  if (state.log.every((e) => e.kind === 'announcement')) {
    for (const text of openingLines(campaign, state, locale))
      lines.push({ text });
    lines.push(say('opening'));
  }
  // Time told by the narrator: the season, hunger, the adversary's advance (stage 2).
  for (const entry of announced) {
    lines.push({
      narrator: true,
      text: renderEntry(entry, state, campaign, locale, state.arc, voice),
    });
  }
  if (state.ending) {
    lines.push(say(state.ending));
    // What became of everyone (stage 5), after the narrator's last word.
    for (const epilogue of epilogueOf(campaign, state, locale)) {
      lines.push({ text: epilogue.parts.join(' ') });
    }
    return lines;
  }
  if (state.pending?.kind === 'arcEnd') {
    lines.push(say(endLine(state, state.arc, state.pending.ending, locale)));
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
    if (setting) lines.push({ text: setting });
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
        })),
      });
    } else lines.push({ text: scene });
  }
  return lines;
};

const Play: FC<{ id: string }> = ({ id }) => {
  const t = useT();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const { current, open, choose, retire, rename, campaigns } = useCampaign();
  const { playback, setPlayback } = useArena();
  const { share, fallbackUrl, closeFallback } = useShare();
  const [readyAt, setReadyAt] = useState(-1);
  // The dice are rolled with suspense after a choice made here, not when a campaign is opened again.
  const [choseAt, setChoseAt] = useState<number>();
  const [rolledAt, setRolledAt] = useState(-1);
  const [confirmRetire, setConfirmRetire] = useState(false);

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
    const { entry: decided, at } = lastDecision(state);
    const shownOutcome = decided?.kind !== 'arcEnd' ? decided : undefined;
    return {
      decision,
      outcome: shownOutcome && {
        entry: shownOutcome,
        text: renderEntry(shownOutcome, state, campaign, locale),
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

  if (!playing || !view) {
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

  const { campaign, state } = playing;
  const goal = goalOf(campaign, state.arc, locale);
  const villain = villainOf(campaign, state.arc, locale);
  const ready = readyAt === state.index;
  const rolling =
    choseAt !== undefined &&
    choseAt !== state.index &&
    rolledAt !== state.index &&
    view.outcome?.entry.roll !== undefined &&
    !reducedMotion();
  const pendingActor =
    state.pending?.kind === 'situation' ? state.pending.actor : undefined;
  const sceneCharacters = [pendingActor]
    .map((m) => (m ? characterOf(campaign, m) : undefined))
    .filter((c): c is Character => !!c);
  const counts = (ending: string) =>
    state.endings.filter((e) => e === ending).length;
  const PlaceIcon = PLACE_ICONS[state.place.kind];
  const town = state.town && townOf(state.town.place);
  const standing = state.town ? standingOf(state, state.town.place) : 'neutral';
  const building = state.pending?.kind === 'service' && state.pending.building;
  const BuildingIcon = building && BUILDING_ICONS[building];

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box
        sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}
      >
        <Button startIcon={<BackIcon />} onClick={() => navigate('/campaign')}>
          {t('campaign.back')}
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        <NarratorPicker
          voice={playback.voice}
          onChange={(choice) => setPlayback({ ...playback, voice: choice })}
        />
        <Button
          startIcon={<ShareIcon />}
          onClick={async () =>
            share({
              title: goal.title,
              url: await campaignArcUrl(campaign, state.arc),
              copied: 'campaign.share.copied',
            })
          }
        >
          {t('campaign.share.arc')}
        </Button>
        <ExportMenu
          labels={{
            button: t('campaign.export'),
            page: t('campaign.exportPage'),
            text: t('campaign.exportText'),
          }}
          file={`campaign-${campaign.seed.replace(/[^\w-]/g, '').slice(0, 24)}`}
          text={() =>
            chronicleText(chronicleOf(campaign, state, locale, voice))
          }
          page={(portrait) =>
            chronicleHtml(chronicleOf(campaign, state, locale, voice), (m) => {
              const c = characterOf(campaign, m);
              return c && portrait(c);
            })
          }
        />
        {!state.ending && (
          <Button
            color={confirmRetire ? 'error' : 'inherit'}
            startIcon={<RetireIcon />}
            onClick={() => {
              if (confirmRetire) retire();
              setConfirmRetire(!confirmRetire);
            }}
            onBlur={() => setConfirmRetire(false)}
          >
            {confirmRetire ? t('campaign.retireConfirm') : t('campaign.retire')}
          </Button>
        )}
      </Box>
      <Box component="header">
        <Typography variant="h4" component="h2" sx={{ color: 'primary.main' }}>
          {goal.title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {t('campaign.villain')} — {villain.name}
          {villain.epithet && `, ${villain.epithet}`}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            gap: 0.75,
            alignItems: 'center',
            flexWrap: 'wrap',
            color: 'text.secondary',
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {t('campaign.date', {
              day: state.day,
              season: t(`season.${seasonOf(campaign, state.day)}`),
            })}
          </Typography>
          <Typography variant="body2" aria-hidden>
            ·
          </Typography>
          <PlaceIcon fontSize="small" aria-hidden />
          <Typography variant="body2">
            {t('campaign.place', {
              kind: town
                ? t(`campaign.size.${town.size}`)
                : t(`place.${state.place.kind}`),
              place: placeTitle(state.place, locale),
            })}
          </Typography>
          {town && standing !== 'neutral' && (
            // Spec 020 stage 5: how the town feels about the company, in words.
            <HintChip
              label={CAMPAIGN_TEXTS[locale].standing[standing]}
              hint={t('campaign.hint.standing')}
              color={standing === 'welcome' ? 'success' : 'error'}
            />
          )}
          {!building && dangerOf(state.place) !== 'low' && (
            <HintChip
              label={t(`campaign.danger.${dangerOf(state.place)}`)}
              hint={t('campaign.hint.placeDanger')}
              color={dangerOf(state.place) === 'high' ? 'error' : 'default'}
            />
          )}
          {state.pending?.kind === 'situation' && state.situation?.sky && (
            <SkyChip sky={state.situation.sky} />
          )}
          {building && BuildingIcon && (
            <>
              <Typography variant="body2" aria-hidden>
                ·
              </Typography>
              <BuildingIcon fontSize="small" aria-hidden />
              <Typography variant="body2">
                {t(`campaign.building.${building}`)}
              </Typography>
            </>
          )}
        </Box>
        <Typography sx={{ mt: 1 }}>{goal.text}</Typography>
      </Box>
      <Trail quest={questOf(campaign, state, locale)} />
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'start',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: 'minmax(0, 2fr) minmax(0, 1fr)',
          },
        }}
      >
        <Box sx={{ display: 'grid', gap: 2, minWidth: 0 }}>
          <Paper
            variant="outlined"
            sx={{ p: { xs: 1.5, sm: 2.5 }, display: 'grid', gap: 2.5 }}
          >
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
                {state.pending?.kind === 'arcEnd' && (
                  <Typography variant="h5" component="p">
                    {t(endTitleKey(state, state.arc, state.pending.ending))}
                  </Typography>
                )}
                {view.decision && (
                  <DecisionPanel
                    decision={view.decision}
                    onChoose={(index) => {
                      setChoseAt(state.index);
                      choose(index);
                    }}
                    disabled={!ready}
                  />
                )}
              </>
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
                    defeats: counts('defeat'),
                  })}
                </Typography>
              </Box>
            )}
          </Paper>
          <Journal campaign={campaign} state={state} voice={voice} />
          <Accordion
            disableGutters
            slotProps={{
              heading: { component: 'h2' },
              transition: { unmountOnExit: true },
            }}
          >
            <AccordionSummary expandIcon={<ExpandIcon />}>
              <Typography component="span" variant="h6">
                {t('campaign.map')}
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <CampaignMap
                map={mapOf(campaign, state)}
                itinerary={itineraryOf(state)}
              />
            </AccordionDetails>
          </Accordion>
        </Box>
        <CompanySheet campaign={campaign} state={state} onRename={rename} />
      </Box>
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
        <Play id={id} />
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
