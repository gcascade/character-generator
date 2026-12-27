import {
  CheckCircle as KnownIcon,
  Close as CloseIcon,
  ExploreOutlined as LeadIcon,
  VisibilityOffOutlined as ShadowIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  IconButton,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC, ReactNode, useState } from 'react';
import { itemArt, villainArt } from '../../../content/campaignArt';
import TraceIcon from '../../common/sealIcon/SealIcon';
import {
  questOf,
  type PersonalQuestView,
  type RelicView,
} from '../../../content/campaignQuest';
import type { Voice } from '../../../content/storedPlayback';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import CastList from '../castList/CastList';
import CompanySheet from '../companySheet/CompanySheet';
import IntroCards from '../introCards/IntroCards';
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

/** A small word in a rounded frame (how a quest ended). */
const Tag: FC<{ children: string }> = ({ children }) => (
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
    {children}
  </Box>
);

/** A story in the left column that opens its page on the right. */
const StoryRow: FC<{
  title: string;
  /** What the button does, for screen readers. */
  label: string;
  tag?: string;
  detail: string;
  selected: boolean;
  onOpen: VoidFunction;
}> = ({ title, label, tag, detail, selected, onOpen }) => {
  return (
    <Box component="li">
      <ButtonBase
        onClick={onOpen}
        aria-pressed={selected}
        aria-label={label}
        sx={{
          display: 'block',
          width: '100%',
          textAlign: 'left',
          px: 1.5,
          py: 0.75,
          borderRadius: 1,
          borderLeft: 3,
          borderColor: selected ? 'primary.main' : 'transparent',
          bgcolor: selected ? 'background.default' : undefined,
          '&:hover, &.Mui-focusVisible': { bgcolor: 'background.default' },
        }}
      >
        <Typography
          component="span"
          sx={{
            fontFamily: DISPLAY_FONT,
            fontVariant: 'small-caps',
            fontWeight: 700,
            mr: 1,
          }}
        >
          {title}
        </Typography>
        {tag && <Tag>{tag}</Tag>}
        <Typography
          component="span"
          variant="caption"
          sx={{ display: 'block', color: 'text.secondary' }}
        >
          {detail}
        </Typography>
      </ButtonBase>
    </Box>
  );
};

/** Spec 023 stage 1: a personal quest in the left column. */
const PersonalRow: FC<{
  quest: PersonalQuestView;
  selected: boolean;
  onOpen: VoidFunction;
}> = ({ quest, selected, onOpen }) => {
  const t = useT();
  return (
    <StoryRow
      title={quest.title}
      label={t('campaign.quest.personal.open', {
        title: quest.title,
        name: quest.name,
      })}
      tag={quest.ending && t(`campaign.thread.end.${quest.ending}`)}
      detail={[quest.name, t(`campaign.thread.word.${quest.kind}`)].join(' · ')}
      selected={selected}
      onOpen={onOpen}
    />
  );
};

const Label: FC<{ children: string }> = ({ children }) => (
  <Typography
    component="h3"
    variant="overline"
    sx={{ color: 'text.secondary', letterSpacing: '0.25em' }}
  >
    {children}
  </Typography>
);

const notebookLines = (
  notebook: { day: number; text: string }[],
  t: ReturnType<typeof useT>,
) =>
  notebook.map((n) => (
    <>
      <strong>{t('campaign.quest.day', { day: n.day })}.</strong> {n.text}
    </>
  ));

/**
 * Spec 023 stage 1: a member's personal quest on the right page: its title, whose it is, its sentence, what is known
 * and its notebook by day. Never how far it has gone.
 */
const PersonalQuestPage: FC<{
  quest: PersonalQuestView;
  onBack: VoidFunction;
}> = ({ quest, onBack }) => {
  const t = useT();
  return (
    <Box
      component="section"
      aria-label={t('campaign.quest.personal.of', { name: quest.name })}
      sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}
    >
      <Box>
        <Button
          size="small"
          onClick={onBack}
          sx={{ mb: 1, textTransform: 'none' }}
        >
          {t('campaign.quest.personal.back')}
        </Button>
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
        <Typography variant="caption" color="text.secondary">
          {[
            t('campaign.quest.personal.of', { name: quest.name }),
            t(`campaign.thread.word.${quest.kind}`),
            quest.ending && t(`campaign.thread.end.${quest.ending}`),
          ]
            .filter(Boolean)
            .join(' · ')}
        </Typography>
        <Typography variant="story" sx={{ fontStyle: 'italic', mt: 1 }}>
          {t('campaign.quote', { text: quest.sentence })}
        </Typography>
        {quest.ending && (
          <Typography variant="story" sx={{ mt: 1 }}>
            {t(`campaign.thread.hint.${quest.ending}`)}
          </Typography>
        )}
      </Box>
      <QuestList
        title={t('campaign.quest.known')}
        lines={quest.known}
        icon={KnownIcon}
      />
      <QuestList
        title={t('campaign.quest.notebook')}
        lines={notebookLines(quest.notebook, t)}
      />
    </Box>
  );
};

/**
 * Spec 027 stage 3: a relic on the right page: its picture, how it looks, what the company learned of it and where it
 * is. Never whom it matters to, nor that there is more to learn.
 */
const RelicPage: FC<{ relic: RelicView; onBack: VoidFunction }> = ({
  relic,
  onBack,
}) => {
  const t = useT();
  const art = itemArt(relic.id);
  return (
    <Box
      component="section"
      aria-label={relic.title}
      sx={{ display: 'grid', gap: 2.5, alignContent: 'start' }}
    >
      <Box>
        <Button
          size="small"
          onClick={onBack}
          sx={{ mb: 1, textTransform: 'none' }}
        >
          {t('campaign.quest.personal.back')}
        </Button>
        {art && (
          <Box
            component="img"
            src={art}
            alt=""
            aria-hidden
            data-art="item"
            sx={{
              float: 'right',
              width: 96,
              height: 96,
              ml: 2,
              mb: 1,
              borderRadius: '50%',
              objectFit: 'cover',
              border: 2,
              borderColor: 'divider',
            }}
          />
        )}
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
          {relic.title}
        </Typography>
        <Typography variant="story" sx={{ fontStyle: 'italic', mt: 1 }}>
          {relic.look}
        </Typography>
      </Box>
      <QuestList
        title={t('campaign.quest.known')}
        lines={relic.known}
        icon={KnownIcon}
      />
      <QuestList title={t('campaign.quest.relics.where')} lines={relic.where} />
    </Box>
  );
};

/**
 * Spec 020 stage 6: the journal as an open book (full screen on phone). Quests: the quest in progress, the
 * members' personal quests (spec 023, each opens its own page on the right), those accomplished and side leads on the
 * left; on the right what is known, what is still in shadow, the adversary's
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
  const [selected, setSelected] = useState<string>();
  if (!open) return null;
  const quest = questOf(campaign, state, locale);
  const personal = quest.personal.find((p) => p.member === selected);
  const relic = quest.relics.find((r) => r.id === selected);
  // Maintainer feedback: the arc's adversary, painted.
  const portrait = villainArt(campaign.arcs[state.arc]?.villainId ?? '');
  const openPersonal = quest.personal.filter((p) => !p.ending);
  const endedPersonal = quest.personal.filter((p) => p.ending);
  const personalRows = (list: PersonalQuestView[]) =>
    list.map((p) => (
      <PersonalRow
        key={p.member}
        quest={p}
        selected={p.member === selected}
        onOpen={() => setSelected(p.member)}
      />
    ));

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
        {openPersonal.length > 0 && (
          <Box component="section" aria-label={t('campaign.quest.personal')}>
            <Label>{t('campaign.quest.personal')}</Label>
            <Box
              component="ul"
              sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}
            >
              {personalRows(openPersonal)}
            </Box>
          </Box>
        )}
        {quest.relics.length > 0 && (
          <Box component="section" aria-label={t('campaign.quest.relics')}>
            <Label>{t('campaign.quest.relics')}</Label>
            <Box
              component="ul"
              sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}
            >
              {quest.relics.map((r) => (
                <StoryRow
                  key={r.id}
                  title={r.title}
                  label={t('campaign.quest.relics.open', { title: r.title })}
                  detail={r.where.join(' ')}
                  selected={r.id === selected}
                  onOpen={() => setSelected(r.id)}
                />
              ))}
            </Box>
          </Box>
        )}
        {quest.done.length + endedPersonal.length > 0 && (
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
                  <Tag>{done.ending}</Tag>
                </Box>
              ))}
              {personalRows(endedPersonal)}
            </Box>
          </Box>
        )}
        {/* Spec 028: the roads a written story opens are its own quest's, not side leads. */}
        <QuestList
          title={t('campaign.quest.leads')}
          lines={quest.sideQuests
            .filter((q) => q.kind === 'lead')
            .map((q) => q.text)}
          icon={LeadIcon}
        />
        <QuestList
          title={t('campaign.quest.side')}
          lines={quest.sideQuests
            .filter((q) => q.kind !== 'lead')
            .map((q) => q.text)}
          icon={LeadIcon}
        />
        {quest.hand && (
          <QuestList
            title={
              quest.hand.name
                ? t('campaign.quest.hand.named', { name: quest.hand.name })
                : t(
                    quest.hand.understood
                      ? 'campaign.quest.hand.understood'
                      : 'campaign.quest.hand',
                  )
            }
            lines={quest.hand.traces}
            icon={TraceIcon}
          />
        )}
      </>
    ) : tab === 'tale' ? (
      <Journal campaign={campaign} state={state} voice={voice} />
    ) : tab === 'encounters' ? (
      <Box sx={{ display: 'grid', gap: 2 }}>
        <IntroCards campaign={campaign} state={state} dense />
        <CastList campaign={campaign} state={state} />
      </Box>
    ) : (
      <CompanySheet campaign={campaign} state={state} plain />
    );

  const right =
    tab === 'quests' &&
    (personal ? (
      <PersonalQuestPage
        quest={personal}
        onBack={() => setSelected(undefined)}
      />
    ) : relic ? (
      <RelicPage relic={relic} onBack={() => setSelected(undefined)} />
    ) : (
      <>
        <Box>
          {portrait && (
            <Box
              component="img"
              src={portrait}
              alt=""
              aria-hidden
              data-art="adversary"
              sx={{
                float: 'right',
                width: 96,
                height: 96,
                ml: 2,
                mb: 1,
                borderRadius: '50%',
                objectFit: 'cover',
                border: 2,
                borderColor: 'divider',
              }}
            />
          )}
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
            ...quest.clues
              .filter((c) => c.found)
              .map((c) =>
                // Spec 028: who or what taught it.
                c.source ? (
                  <>
                    {c.text}{' '}
                    <Box
                      component="span"
                      sx={{ color: 'text.secondary', fontStyle: 'italic' }}
                    >
                      {c.source}
                    </Box>
                  </>
                ) : (
                  c.text
                ),
              ),
            ...quest.knowledge,
          ]}
          icon={KnownIcon}
        />
        <QuestList
          title={t('campaign.quest.shadow')}
          lines={quest.shadow}
          icon={ShadowIcon}
          muted
        />
        <QuestList
          title={t('campaign.quest.people')}
          lines={quest.people.map((p) => `${p.name} — ${p.fate}`)}
        />
        <QuestList
          title={t('campaign.quest.notebook')}
          lines={notebookLines(quest.notebook, t)}
        />
      </>
    ));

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
            gridTemplateColumns: 'minmax(0, 1fr)',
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
              sx={{
                flexGrow: 1,
                // The tabs scroll on a phone instead of pushing the page (and the close button) off the screen.
                minWidth: 0,
                borderBottom: 1,
                borderColor: 'divider',
              }}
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
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 2.5,
              alignContent: 'start',
            }}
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
