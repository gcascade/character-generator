import { ExpandMore as ExpandIcon } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from '@mui/material';
import React, { FC } from 'react';
import { characterOf } from '../../../content/campaign';
import { epilogueOf, marksEpilogue } from '../../../content/campaignEpilogue';
import { questOf, type QuestView } from '../../../content/campaignQuest';
import {
  entryOption,
  exitOf,
  leavingLine,
  renderEntry,
  settingOf,
} from '../../../content/campaignText';
import { useLocale, useT } from '../../../i18n';
import { outcomeToken } from '../../../themes/palette';
import type { Voice } from '../../../content/storedPlayback';
import type { Campaign, CampaignState } from '../../../types/campaign';

/** A heading and its lines, in the quest section. */
const QuestList: FC<{ title: string; lines: string[] }> = ({ title, lines }) =>
  lines.length ? (
    <Box component="section" aria-label={title}>
      <Typography variant="subtitle2" component="h3" sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
        {lines.map((line, i) => (
          <li key={i}>
            <Typography variant="body2">{line}</Typography>
          </li>
        ))}
      </Box>
    </Box>
  ) : null;

/**
 * Spec 020 stage 2: the quest so far: what is known (clues as facts, then other knowledge), what remains in
 * shadow, and the dated notebook. Arcs begun before stage 2 show the notebook only.
 */
const QuestSection: FC<{ quest: QuestView }> = ({ quest }) => {
  const t = useT();
  return (
    <Box sx={{ display: 'grid', gap: 1.5, mb: 2 }}>
      {/* Spec 020 stage 4: the adversary's return, plan and last move, then its people met. */}
      <QuestList
        title={t('campaign.quest.adversary')}
        lines={[
          quest.adversary.fate,
          quest.adversary.scheme,
          quest.lastMove,
        ].filter((line): line is string => !!line)}
      />
      <QuestList
        title={t('campaign.quest.people')}
        lines={quest.people.map((p) => `${p.name} · ${p.fate}`)}
      />
      {/* Spec 020 stage 5: debts, favours, the rival, omens and town standing still open. */}
      <QuestList
        title={t('campaign.quest.side')}
        lines={quest.sideQuests.map((q) => q.text)}
      />
      <QuestList
        title={t('campaign.quest.known')}
        lines={[
          ...quest.clues.filter((c) => c.found).map((c) => c.text),
          ...quest.knowledge,
        ]}
      />
      <QuestList
        title={t('campaign.quest.shadow')}
        lines={quest.clues.filter((c) => !c.found).map((c) => c.text)}
      />
      <QuestList
        title={t('campaign.quest.notebook')}
        lines={quest.notebook.map(
          (n) => `${t('campaign.quest.day', { day: n.day })} · ${n.text}`,
        )}
      />
    </Box>
  );
};

type JournalProps = {
  campaign: Campaign;
  state: CampaignState;
  /** The narrator's voice for announcements. */
  voice?: Voice;
};

/** The arc so far, folded, newest last (spec 018 US1g). */
const Journal: FC<JournalProps> = ({ campaign, state, voice = 'classic' }) => {
  const t = useT();
  const { locale } = useLocale();
  // A welcomed recruit is told by the narrator's line that follows.
  const entries = state.log.filter(
    (e) => e.kind !== 'arcEnd' && !(e.kind === 'recruit' && e.accepted),
  );
  return (
    <Accordion disableGutters slotProps={{ heading: { component: 'h2' } }}>
      <AccordionSummary expandIcon={<ExpandIcon />}>
        <Typography variant="h6" component="span">
          {t('campaign.journal')}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        {state.act && <QuestSection quest={questOf(campaign, state, locale)} />}
        {entries.length === 0 ? (
          <Typography color="text.secondary">
            {t('campaign.journal.empty')}
          </Typography>
        ) : (
          <Box
            component="ol"
            aria-label={t('campaign.journal.tale')}
            sx={{ m: 0, pl: 3, display: 'grid', gap: 1.5 }}
          >
            {entries.map((entry, i) => {
              if (entry.kind !== 'situation') {
                // A road taken, or the narrator telling time passing.
                return (
                  <li key={`${entry.index}-${i}`}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontStyle:
                          entry.kind === 'announcement' ? 'italic' : 'normal',
                        color: 'text.secondary',
                      }}
                    >
                      {renderEntry(
                        entry,
                        state,
                        campaign,
                        locale,
                        state.arc,
                        voice,
                      )}
                    </Typography>
                  </li>
                );
              }
              const index = state.history.indexOf(entry);
              const setting = settingOf(campaign, state, index, locale);
              const exit = exitOf(state, campaign, index, locale);
              const leaving = leavingLine(campaign, state, index, locale);
              const name =
                (entry.actor &&
                  characterOf(campaign, entry.actor)?.firstName) ||
                '';
              return (
                <li key={`${entry.index}-${i}`}>
                  {setting && (
                    <Typography
                      variant="body2"
                      sx={{ color: 'text.secondary', mb: 0.5 }}
                    >
                      {setting}
                    </Typography>
                  )}
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {entryOption(entry, locale, campaign)}
                    {name && ` — ${name}`}{' '}
                    <Box
                      component="span"
                      sx={{
                        px: 0.75,
                        borderRadius: 1,
                        bgcolor: outcomeToken(entry.outcome),
                        color: 'badgeText.main',
                        fontWeight: 700,
                      }}
                    >
                      {t(`campaign.outcome.${entry.outcome}`)}
                    </Box>
                  </Typography>
                  <Typography variant="body2">
                    {renderEntry(entry, state, campaign, locale)}
                    {exit && ` ${exit}`}
                  </Typography>
                  {leaving && (
                    <Typography
                      variant="body2"
                      sx={{
                        color: 'text.secondary',
                        fontStyle: 'italic',
                        mt: 0.5,
                      }}
                    >
                      {leaving}
                    </Typography>
                  )}
                </li>
              );
            })}
          </Box>
        )}
        {state.ending && (
          <Box
            component="section"
            aria-label={t('campaign.epilogue')}
            sx={{ mt: 2 }}
          >
            <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
              {t('campaign.epilogue')}
            </Typography>
            {epilogueOf(campaign, state, locale).map((epilogue) => (
              <Typography key={epilogue.member} variant="body2" sx={{ mb: 1 }}>
                {epilogue.parts.join(' ')}
              </Typography>
            ))}
            {marksEpilogue(campaign, state, locale).length > 0 && (
              <Typography variant="body2" sx={{ mb: 1 }}>
                {marksEpilogue(campaign, state, locale).join(' ')}
              </Typography>
            )}
          </Box>
        )}
      </AccordionDetails>
    </Accordion>
  );
};

export default Journal;
