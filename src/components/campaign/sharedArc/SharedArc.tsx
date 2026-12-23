import { PlayArrow as StartIcon } from '@mui/icons-material';
import { Box, Button, Paper, Typography } from '@mui/material';
import { questOf } from '../../../content/campaignQuest';
import Trail from '../trail/Trail';
import React, { FC, useMemo } from 'react';
import { characterOf, replay } from '../../../content/campaign';
import IntroCards from '../introCards/IntroCards';
import { chronicleOf } from '../../../content/campaignChronicle';
import ChronicleLines from '../chronicleLines/ChronicleLines';
import EpilogueView from '../epilogueView/EpilogueView';
import { itineraryOf, mapOf } from '../../../content/campaignMap';
import CampaignMap from '../campaignMap/CampaignMap';
import type { Voice } from '../../../content/storedPlayback';
import { useLocale, useT } from '../../../i18n';
import type { Campaign } from '../../../types/campaign';
import type { Character } from '../../../types/character';
import PortraitStack from '../../arena/portraitStack/PortraitStack';

type SharedArcProps = {
  campaign: Campaign;
  /** The arc the link tells. */
  arc: number;
  voice?: Voice;
  /** Starts a new campaign of one's own with this company. */
  onStart: (company: Character[]) => void;
};

/** An arc received through a `#g1.` link (spec 018 stage 5): replayed exactly, read-only. */
const SharedArc: FC<SharedArcProps> = ({
  campaign,
  arc,
  voice = 'classic',
  onStart,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const { chronicle, company, map, itinerary, quest, state } = useMemo(() => {
    const state = replay(campaign);
    const members = state.order
      .map((id) => characterOf(campaign, id))
      .filter((c): c is Character => !!c);
    return {
      chronicle: chronicleOf(campaign, state, locale, voice),
      company: members,
      // The map as it stood at the end of the shared arc (spec 019).
      map: mapOf(campaign, state),
      itinerary: itineraryOf(state),
      quest: questOf(campaign, state, locale),
      state,
    };
  }, [campaign, locale, voice]);
  const told = chronicle.arcs[arc] ?? chronicle.arcs.at(-1);

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {told && (
        <Box component="header">
          <Typography
            variant="h4"
            component="h2"
            sx={{ color: 'primary.main' }}
          >
            {told.title}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('campaign.villain')} — {told.meta}
          </Typography>
        </Box>
      )}
      <Box component="section" aria-label={t('campaign.share.company')}>
        <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
          {t('campaign.share.company')}
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <PortraitStack characters={company} />
          <Typography>
            {chronicle.company.map((c) => c.name).join(', ')}
          </Typography>
        </Box>
      </Box>
      <Box component="section" aria-label={t('campaign.map')}>
        <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
          {t('campaign.map')}
        </Typography>
        <CampaignMap map={map} itinerary={itinerary} />
      </Box>
      <Trail quest={quest} untitled />
      {quest.clues.some((c) => c.found) && (
        // Spec 020 stage 2: what the company had learned by the end of the shared arc.
        <Box component="section" aria-label={t('campaign.quest.known')}>
          <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
            {t('campaign.quest.known')}
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
            {quest.clues
              .filter((c) => c.found)
              .map((c) => (
                <li key={c.kind}>
                  <Typography variant="body2">{c.text}</Typography>
                </li>
              ))}
          </Box>
        </Box>
      )}
      {/* Spec 024 stage 2: who the company had met by then. */}
      <Box component="section" aria-label={t('campaign.intro.encounters')}>
        <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
          {t('campaign.intro.encounters')}
        </Typography>
        <IntroCards campaign={campaign} state={state} dense />
      </Box>
      {quest.people.length > 0 && (
        // Spec 020 stage 4: the adversary's people met in the shared arc, and what became of them.
        <Box component="section" aria-label={t('campaign.quest.people')}>
          <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
            {t('campaign.quest.people')}
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
            {quest.people.map((p) => (
              <li key={p.name}>
                <Typography variant="body2">
                  {p.name} · {p.fate}
                </Typography>
              </li>
            ))}
          </Box>
        </Box>
      )}
      {quest.sideQuests.length > 0 && (
        // Spec 020 stage 5: what the company still owes, is owed, or was foretold at that arc.
        <Box component="section" aria-label={t('campaign.quest.side')}>
          <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
            {t('campaign.quest.side')}
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
            {quest.sideQuests.map((q, i) => (
              <li key={i}>
                <Typography variant="body2">{q.text}</Typography>
              </li>
            ))}
          </Box>
        </Box>
      )}
      {quest.personal.length > 0 && (
        // Spec 023 stage 1: the members' personal quests met by then, in words.
        <Box component="section" aria-label={t('campaign.quest.personal')}>
          <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
            {t('campaign.quest.personal')}
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
            {quest.personal.map((p) => (
              <li key={p.member}>
                <Typography variant="body2">
                  <strong>{p.title}</strong>
                  {' · '}
                  {[
                    p.name,
                    ...(p.ending ? [t(`campaign.thread.end.${p.ending}`)] : []),
                  ].join(' · ')}
                  {' — '}
                  {p.sentence}
                </Typography>
              </li>
            ))}
          </Box>
        </Box>
      )}
      {quest.relics.length > 0 && (
        // Spec 027 stage 3: the relics met by then, as much as was known of them.
        <Box component="section" aria-label={t('campaign.quest.relics')}>
          <Typography variant="h6" component="h3" sx={{ mb: 1 }}>
            {t('campaign.quest.relics')}
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
            {quest.relics.map((r) => (
              <li key={r.id}>
                <Typography variant="body2">
                  <strong>{r.title}</strong>
                  {' — '}
                  {[...(r.known.length ? r.known : [r.look]), ...r.where].join(
                    ' ',
                  )}
                </Typography>
              </li>
            ))}
          </Box>
        </Box>
      )}
      {told && (
        <Paper
          variant="outlined"
          sx={{ p: { xs: 1.5, sm: 2.5 }, display: 'grid', gap: 1 }}
        >
          <ChronicleLines lines={told.lines} />
          <Typography variant="h5" component="p" sx={{ mt: 1 }}>
            {told.ending ?? t('campaign.share.unfinished')}
          </Typography>
        </Paper>
      )}
      {chronicle.lastAct && (
        // Spec 026: the shared arc was the last one: its evening, its choices, and what became of everyone.
        <Paper
          variant="outlined"
          component="section"
          aria-label={chronicle.lastAct.title}
          sx={{ p: { xs: 1.5, sm: 2.5 }, display: 'grid', gap: 1 }}
        >
          <Typography variant="h6" component="h3">
            {chronicle.lastAct.title}
          </Typography>
          <ChronicleLines lines={chronicle.lastAct.lines} />
        </Paper>
      )}
      <EpilogueView campaign={campaign} state={state} />
      <Box>
        <Button
          variant="contained"
          startIcon={<StartIcon />}
          onClick={() =>
            onStart(
              company.map((c) => {
                // A new company: not the sender's saved characters, nor their portraits.
                const copy = { ...c };
                delete copy.id;
                delete copy.portraitId;
                return copy;
              }),
            )
          }
        >
          {t('campaign.share.start')}
        </Button>
      </Box>
    </Box>
  );
};

export default SharedArc;
