import {
  CheckCircle as KnownIcon,
  Close as CloseIcon,
  HelpOutlined as ShadowIcon,
} from '@mui/icons-material';
import {
  Box,
  Dialog,
  IconButton,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC, ReactNode, useState } from 'react';
import { questOf } from '../../../content/campaignQuest';
import type { Voice } from '../../../content/storedPlayback';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import CastList from '../castList/CastList';
import CompanySheet from '../companySheet/CompanySheet';
import Journal from '../journal/Journal';

type QuestJournalProps = {
  campaign: Campaign;
  state: CampaignState;
  voice?: Voice;
  open: boolean;
  onClose: VoidFunction;
};

type JournalTab = 'quests' | 'tale' | 'encounters' | 'company';
const TABS: JournalTab[] = ['quests', 'tale', 'encounters', 'company'];

const Heading: FC<{ children: ReactNode; id?: string }> = ({
  children,
  id,
}) => (
  <Typography
    id={id}
    component="h3"
    sx={{
      fontFamily: DISPLAY_FONT,
      fontVariant: 'small-caps',
      color: 'primary.main',
      fontSize: '1.05rem',
      mb: 0.5,
    }}
  >
    {children}
  </Typography>
);

/** A heading and its lines; nothing when there are none. */
const QuestList: FC<{
  title: string;
  lines: ReactNode[];
  icon?: typeof KnownIcon;
  muted?: boolean;
}> = ({ title, lines, icon: Icon, muted }) =>
  lines.length ? (
    <Box component="section" aria-label={title}>
      <Heading>{title}</Heading>
      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          pl: Icon ? 0 : 2.5,
          listStyle: Icon ? 'none' : undefined,
          display: 'grid',
          gap: 0.75,
        }}
      >
        {lines.map((line, i) => (
          <Box
            component="li"
            key={i}
            sx={{
              display: Icon ? 'flex' : undefined,
              gap: 0.75,
              alignItems: 'baseline',
              color: muted ? 'text.secondary' : 'inherit',
            }}
          >
            {Icon && (
              <Icon
                aria-hidden
                sx={{ fontSize: 16, alignSelf: 'center', flexShrink: 0 }}
              />
            )}
            <Typography variant="story" component="span">
              {line}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  ) : null;

const Label: FC<{ children: string }> = ({ children }) => (
  <Typography
    component="h3"
    variant="overline"
    sx={{ color: 'text.secondary', letterSpacing: '0.25em' }}
  >
    {children}
  </Typography>
);

/**
 * Spec 020 stage 6: the journal as an open book (full screen on phone). Quests: the quest in progress, those
 * accomplished and side leads on the left; on the right what is known, what is still in shadow, the adversary's
 * people and the notebook by day (its only numbers). Tale: the arc so far. Encounters: the people met. Company:
 * each member's state.
 */
const QuestJournal: FC<QuestJournalProps> = ({
  campaign,
  state,
  voice,
  open,
  onClose,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('md'));
  const [tab, setTab] = useState<JournalTab>('quests');
  if (!open) return null;
  const quest = questOf(campaign, state, locale);

  const left =
    tab === 'quests' ? (
      <>
        <Box>
          <Label>{t('campaign.quest.inProgress')}</Label>
          <Box
            sx={{
              borderLeft: 4,
              borderColor: 'primary.main',
              bgcolor: 'background.default',
              borderRadius: 1,
              px: 2,
              py: 1.25,
            }}
          >
            <Typography
              sx={{
                fontFamily: DISPLAY_FONT,
                fontVariant: 'small-caps',
                fontWeight: 700,
                fontSize: '1.1rem',
              }}
            >
              {quest.title}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {[quest.actName, quest.adversary.name]
                .filter(Boolean)
                .join(' · ')}
            </Typography>
          </Box>
        </Box>
        {quest.done.length > 0 && (
          <Box component="section" aria-label={t('campaign.quest.done')}>
            <Label>{t('campaign.quest.done')}</Label>
            <Box
              component="ul"
              sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}
            >
              {quest.done.map((done, i) => (
                <Box component="li" key={i} sx={{ px: 1.5 }}>
                  <Typography
                    component="span"
                    sx={{
                      fontFamily: DISPLAY_FONT,
                      fontVariant: 'small-caps',
                      fontWeight: 700,
                      mr: 1,
                    }}
                  >
                    {done.title}
                  </Typography>
                  <Box
                    component="span"
                    sx={{
                      display: 'inline-block',
                      px: 1,
                      border: 1,
                      borderRadius: 4,
                      fontSize: '0.7rem',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'text.secondary',
                    }}
                  >
                    {done.ending}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        )}
        <QuestList
          title={t('campaign.quest.side')}
          lines={quest.sideQuests.map((q) => q.text)}
          icon={ShadowIcon}
        />
      </>
    ) : tab === 'tale' ? (
      <Journal campaign={campaign} state={state} voice={voice} />
    ) : tab === 'encounters' ? (
      <CastList campaign={campaign} state={state} />
    ) : (
      <CompanySheet campaign={campaign} state={state} plain />
    );

  const right = tab === 'quests' && (
    <>
      <Box>
        <Typography
          component="h2"
          sx={{
            fontFamily: DISPLAY_FONT,
            fontVariant: 'small-caps',
            fontSize: '1.75rem',
            color: 'primary.main',
            lineHeight: 1.2,
          }}
        >
          {quest.title}
        </Typography>
        <Typography variant="story" sx={{ fontStyle: 'italic' }}>
          {t('campaign.quote', { text: quest.sentence })}
        </Typography>
      </Box>
      <QuestList
        title={t('campaign.quest.adversary')}
        lines={[
          quest.adversary.fate,
          quest.adversary.scheme,
          quest.lastMove,
        ].filter((line): line is string => !!line)}
      />
      <QuestList
        title={t('campaign.quest.known')}
        lines={[
          ...quest.clues.filter((c) => c.found).map((c) => c.text),
          ...quest.knowledge,
        ]}
        icon={KnownIcon}
      />
      <QuestList
        title={t('campaign.quest.shadow')}
        lines={quest.clues.filter((c) => !c.found).map((c) => c.text)}
        icon={ShadowIcon}
        muted
      />
      <QuestList
        title={t('campaign.quest.people')}
        lines={quest.people.map((p) => `${p.name} — ${p.fate}`)}
      />
      <QuestList
        title={t('campaign.quest.notebook')}
        lines={quest.notebook.map((n) => (
          <>
            <strong>{t('campaign.quest.day', { day: n.day })}.</strong> {n.text}
          </>
        ))}
      />
    </>
  );

  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen={phone}
      maxWidth="lg"
      fullWidth
      slotProps={{
        paper: {
          'aria-label': t('campaign.journal'),
          sx: {
            bgcolor: 'campaign.page',
            color: 'campaign.onPage',
            minHeight: { md: '80vh' },
            backgroundImage: 'none',
          },
        },
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            md: right ? '1fr 1fr' : '1fr',
          },
          minHeight: '100%',
          flexGrow: 1,
        }}
      >
        <Box
          sx={{
            p: { xs: 2, md: 4 },
            display: 'grid',
            gap: 2.5,
            alignContent: 'start',
            minWidth: 0,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tabs
              value={tab}
              onChange={(_, next: JournalTab) => setTab(next)}
              aria-label={t('campaign.journal.tabs')}
              variant="scrollable"
              allowScrollButtonsMobile
              sx={{ flexGrow: 1, borderBottom: 1, borderColor: 'divider' }}
            >
              {TABS.map((value) => (
                <Tab
                  key={value}
                  value={value}
                  label={t(`campaign.journal.tab.${value}`)}
                  sx={{
                    fontFamily: DISPLAY_FONT,
                    fontVariant: 'small-caps',
                    textTransform: 'none',
                    fontSize: '1rem',
                    minWidth: 0,
                  }}
                />
              ))}
            </Tabs>
            {(phone || !right) && (
              <IconButton
                onClick={onClose}
                aria-label={t('campaign.journal.close')}
              >
                <CloseIcon />
              </IconButton>
            )}
          </Box>
          <Box
            role="tabpanel"
            aria-label={t(`campaign.journal.tab.${tab}`)}
            sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}
          >
            {left}
            {phone && right}
          </Box>
        </Box>
        {!phone && right && (
          <Box
            sx={{
              p: 4,
              display: 'grid',
              gap: 2.5,
              alignContent: 'start',
              borderLeft: 1,
              borderColor: 'divider',
              boxShadow: 'inset 12px 0 16px -14px currentColor',
              position: 'relative',
              minWidth: 0,
            }}
          >
            <IconButton
              onClick={onClose}
              aria-label={t('campaign.journal.close')}
              sx={{ position: 'absolute', top: 8, right: 8 }}
            >
              <CloseIcon />
            </IconButton>
            {right}
          </Box>
        )}
      </Box>
    </Dialog>
  );
};

export default QuestJournal;
