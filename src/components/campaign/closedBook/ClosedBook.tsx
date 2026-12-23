import {
  ArrowBack as BackIcon,
  Edit as RenameIcon,
  ExpandMore as ExpandIcon,
  Share as ShareIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  IconButton,
  Paper,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, {
  FC,
  ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { characterOf } from '../../../content/campaign';
import { sceneArt } from '../../../content/campaignArt';
import { arcEndingKey, endingWords } from '../../../content/campaignBook';
import { chronicleOf } from '../../../content/campaignChronicle';
import { itineraryOf, mapOf } from '../../../content/campaignMap';
import {
  companyNameOf,
  goalOf,
  placeTitle,
  villainOf,
} from '../../../content/campaignText';
import type { Voice } from '../../../content/storedPlayback';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import CampaignMap from '../campaignMap/CampaignMap';
import CastList from '../castList/CastList';
import ChronicleLines from '../chronicleLines/ChronicleLines';
import CompanySheet from '../companySheet/CompanySheet';
import EpilogueView from '../epilogueView/EpilogueView';
import { RenameDialog } from '../gameBar/GameBar';
import { FramedPortrait } from '../partyFrames/PartyFrames';
import IntroCards from '../introCards/IntroCards';

type ClosedBookProps = {
  campaign: Campaign;
  state: CampaignState;
  voice?: Voice;
  /** The book was just closed here: the reader is taken to its cover. */
  focused?: boolean;
  onBack: VoidFunction;
  onRename?: (name: string) => void;
  onShare?: VoidFunction;
  exportMenu?: ReactNode;
};

const TABS = ['epilogue', 'tale', 'map', 'people', 'company'] as const;
type BookTab = (typeof TABS)[number];

const smallCaps = {
  fontFamily: DISPLAY_FONT,
  fontVariant: 'small-caps',
  fontWeight: 700,
} as const;

/** One part of the tale, folded under its title. */
const Chapter: FC<{
  title: string;
  detail?: string;
  open?: boolean;
  children: ReactNode;
}> = ({ title, detail, open, children }) => (
  <Accordion
    disableGutters
    variant="outlined"
    defaultExpanded={open}
    slotProps={{
      transition: { unmountOnExit: true },
      heading: { component: 'h3' },
    }}
    sx={{ bgcolor: 'transparent', color: 'inherit' }}
  >
    <AccordionSummary expandIcon={<ExpandIcon />}>
      <Box component="span" sx={{ display: 'grid', minWidth: 0 }}>
        <Box component="span" sx={{ ...smallCaps, fontSize: '1.15rem' }}>
          {title}
        </Box>
        {detail && (
          <Typography
            component="span"
            variant="body2"
            sx={{ color: 'text.secondary' }}
          >
            {detail}
          </Typography>
        )}
      </Box>
    </AccordionSummary>
    <AccordionDetails
      sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1 }}
    >
      {children}
    </AccordionDetails>
  </Accordion>
);

const Facts: FC<{ title: string; lines?: string[] }> = ({ title, lines }) =>
  lines?.length ? (
    <Box component="section" aria-label={title} sx={{ mt: 1 }}>
      <Typography variant="subtitle2" component="h4">
        {title}
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 3 }}>
        {lines.map((line, i) => (
          <Typography component="li" variant="body2" key={i}>
            {line}
          </Typography>
        ))}
      </Box>
    </Box>
  ) : null;

/** Every arc from the first to the last evening, then the members' own quests. */
const Tale: FC<Pick<ClosedBookProps, 'campaign' | 'state' | 'voice'>> = ({
  campaign,
  state,
  voice = 'classic',
}) => {
  const t = useT();
  const { locale } = useLocale();
  const chronicle = useMemo(
    () => chronicleOf(campaign, state, locale, voice),
    [campaign, state, locale, voice],
  );
  return (
    <Box>
      {chronicle.arcs.map((arc, i) => (
        <Chapter
          key={i}
          title={arc.title}
          detail={`${arc.meta} · ${t(arcEndingKey(state, i))}`}
          open={chronicle.arcs.length === 1}
        >
          <ChronicleLines lines={arc.lines} />
          <Facts title={chronicle.labels.learned} lines={arc.learned} />
        </Chapter>
      ))}
      {chronicle.lastAct && (
        <Chapter title={chronicle.lastAct.title}>
          <ChronicleLines lines={chronicle.lastAct.lines} />
        </Chapter>
      )}
      {(
        [
          [chronicle.labels.personal, chronicle.personal],
          [chronicle.labels.relics, chronicle.relics],
        ] as const
      )
        .filter(([, list]) => list.length)
        .map(([title, list]) => (
          <Chapter key={title} title={title}>
            {list.map((quest, i) => (
              <Box key={i}>
                <Typography variant="subtitle1" component="h4">
                  {quest.title}
                </Typography>
                <Typography>{quest.text}</Typography>
                <Facts
                  title={
                    list === chronicle.relics
                      ? chronicle.labels.learned
                      : chronicle.labels.notebook
                  }
                  lines={quest.notebook}
                />
              </Box>
            ))}
          </Chapter>
        ))}
    </Box>
  );
};

/** The map as it stood at the end, with the road arc by arc (the drawing tells it to screen readers itself). */
const Travels: FC<Pick<ClosedBookProps, 'campaign' | 'state'>> = ({
  campaign,
  state,
}) => {
  const { locale } = useLocale();
  const map = useMemo(() => mapOf(campaign, state), [campaign, state]);
  const itinerary = useMemo(() => itineraryOf(state), [state]);
  return (
    <Box
      sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2 }}
    >
      <CampaignMap map={map} itinerary={itinerary} />
      {itinerary.map((group) => (
        <Box key={group.arc} aria-hidden>
          <Typography sx={{ fontWeight: 700 }}>
            {goalOf(campaign, group.arc, locale).title}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {group.places
              .map((stop) => placeTitle(stop.place, locale))
              .join(' → ')}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

/**
 * Spec 026 stage 3: a finished campaign is no longer a game waiting for a choice but a book. Its cover says who, how
 * it ended and through which quests; it opens on the epilogue, and the tale, the map, the people and the company are
 * one tab away.
 */
const ClosedBook: FC<ClosedBookProps> = ({
  campaign,
  state,
  voice,
  focused,
  onBack,
  onRename,
  onShare,
  exportMenu,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const [tab, setTab] = useState<BookTab>('epilogue');
  const [renaming, setRenaming] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focused) title.current?.focus();
  }, [focused]);
  const name = companyNameOf(campaign, locale);
  const members = state.order.flatMap((id) => {
    const character = characterOf(campaign, id);
    return character
      ? [{ id, character, lost: state.members[id]?.status !== 'free' }]
      : [];
  });
  const banner = sceneArt(campaign.seed, state.place);
  const page = (mix: number) =>
    `color-mix(in srgb, var(--mui-palette-campaign-page) ${mix}%, transparent)`;

  const actions = (
    <>
      {onShare && (
        <Button startIcon={<ShareIcon />} onClick={onShare} color="inherit">
          {t('campaign.book.share')}
        </Button>
      )}
      {exportMenu}
    </>
  );

  return (
    <Paper
      component="article"
      variant="outlined"
      aria-label={name}
      data-book=""
      sx={{
        bgcolor: 'campaign.page',
        color: 'campaign.onPage',
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      <Box
        component="header"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 1.5,
          px: { xs: 2, sm: 4 },
          py: { xs: 2, sm: 3 },
          borderBottom: 1,
          borderColor: 'divider',
          ...(banner && {
            backgroundImage: `linear-gradient(90deg, ${page(94)} 0%, ${page(88)} 60%, ${page(45)} 100%), url("${banner}")`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }),
        }}
      >
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            alignItems: 'center',
          }}
        >
          <Button startIcon={<BackIcon />} onClick={onBack} color="inherit">
            {t('campaign.back')}
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          {!phone && actions}
        </Box>
        <Box>
          <Box
            component="p"
            sx={{
              m: 0,
              typography: 'overline',
              letterSpacing: '0.2em',
              color: 'text.secondary',
            }}
          >
            {t('campaign.book.kind')}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              component="h2"
              ref={title}
              tabIndex={-1}
              sx={{
                ...smallCaps,
                m: 0,
                minWidth: 0,
                fontSize: { xs: '1.75rem', sm: '2.4rem' },
                lineHeight: 1.15,
                color: 'primary.main',
                outline: 'none',
              }}
            >
              {name}
            </Box>
            {onRename && (
              <IconButton
                size="small"
                color="inherit"
                aria-label={t('campaign.rename')}
                onClick={() => setRenaming(true)}
              >
                <RenameIcon fontSize="small" />
              </IconButton>
            )}
          </Box>
          <Typography
            variant="story"
            component="p"
            sx={{ fontStyle: 'italic', fontSize: '1.2rem', mt: 0.5 }}
          >
            {t(endingWords(campaign, state), {
              villain: villainOf(campaign, state.arc, locale).name,
            })}
          </Typography>
        </Box>
        <Box
          component="ul"
          aria-label={t('campaign.book.tab.company')}
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            display: 'flex',
            flexWrap: 'wrap',
            gap: { xs: 1, sm: 2 },
          }}
        >
          {members.map(({ id, character, lost }) => (
            <Box
              component="li"
              key={id}
              sx={{ display: 'grid', justifyItems: 'center', gap: 0.25 }}
            >
              <FramedPortrait
                character={character}
                size={phone ? 44 : 56}
                faded={lost}
              />
              <Typography variant="caption">{character.firstName}</Typography>
            </Box>
          ))}
        </Box>
        <Box
          component="ul"
          aria-label={t('campaign.book.arcs')}
          sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.5 }}
        >
          {campaign.arcs.slice(0, state.arc + 1).map((_, arc) => (
            <li key={arc}>
              <Box component="span" sx={{ ...smallCaps, mr: 1 }}>
                {goalOf(campaign, arc, locale).title}
              </Box>
              <Typography component="span" variant="body2">
                {t(arcEndingKey(state, arc))}
              </Typography>
            </li>
          ))}
        </Box>
      </Box>
      <Tabs
        value={tab}
        onChange={(_, next: BookTab) => setTab(next)}
        variant={phone ? 'fullWidth' : 'standard'}
        aria-label={t('campaign.book.tabs')}
        sx={{
          borderBottom: 1,
          borderColor: 'divider',
          px: { sm: 2 },
          // The five parts fit side by side on a phone.
          '& .MuiTab-root': {
            minWidth: 0,
            px: { xs: 0.25, sm: 2 },
            fontSize: { xs: '0.7rem', sm: '0.875rem' },
            letterSpacing: { xs: 0, sm: '0.03em' },
          },
        }}
      >
        {TABS.map((id) => (
          <Tab
            key={id}
            value={id}
            id={`book-tab-${id}`}
            aria-controls={`book-panel-${id}`}
            label={t(`campaign.book.tab.${id}`)}
          />
        ))}
      </Tabs>
      <Box
        role="tabpanel"
        id={`book-panel-${tab}`}
        aria-labelledby={`book-tab-${tab}`}
        sx={{ px: { xs: 2, sm: 4 }, py: { xs: 2, sm: 3 } }}
      >
        {tab === 'epilogue' && (
          <EpilogueView campaign={campaign} state={state} />
        )}
        {tab === 'tale' && (
          <Tale campaign={campaign} state={state} voice={voice} />
        )}
        {tab === 'map' && <Travels campaign={campaign} state={state} />}
        {tab === 'people' && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 2,
            }}
          >
            <IntroCards campaign={campaign} state={state} dense />
            <CastList campaign={campaign} state={state} />
          </Box>
        )}
        {tab === 'company' && (
          <CompanySheet campaign={campaign} state={state} plain />
        )}
      </Box>
      {phone && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            px: 2,
            py: 1,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          {actions}
        </Box>
      )}
      {renaming && onRename && (
        <RenameDialog
          name={name}
          onClose={() => setRenaming(false)}
          onSave={onRename}
        />
      )}
    </Paper>
  );
};

export default ClosedBook;
