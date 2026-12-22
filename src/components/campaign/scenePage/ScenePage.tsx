import {
  MenuBook as PreviousIcon,
  Dangerous as DangerIcon,
} from '@mui/icons-material';
import { Box, ButtonBase, Typography } from '@mui/material';
import React, { FC, ReactNode, useState } from 'react';
import {
  dangerHere,
  isClimax,
  seasonOf,
  situationById,
  townOf,
} from '../../../content/campaign';
import {
  buildingArt,
  campArt,
  sceneArt,
  villainArt,
} from '../../../content/campaignArt';
import { traceOf } from '../../../content/campaignLegacy';
import { iconOf } from '../../../content/campaignMap';
import { standingOf } from '../../../content/campaignMarks';
import { placeTitle } from '../../../content/campaignText';
import { previousScene } from '../../../content/campaignView';
import { CAMPAIGN_TEXTS } from '../../../content/data';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';
import { BUILDING_ICONS } from '../decisionPanel/icons';
import SkyChip from '../skyChip/SkyChip';
import TownChips from '../townChips/TownChips';
import TraceChip from '../traceChip/TraceChip';

type ScenePageProps = {
  campaign: Campaign;
  state: CampaignState;
  /** The tale, the dice, the outcome and the choices. */
  children: ReactNode;
};

/** The scene before the outcome, folded to one line; a click unfolds it. */
const Previous: FC<{ place: string; text: string }> = ({ place, text }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <ButtonBase
      onClick={() => setOpen(!open)}
      aria-expanded={open}
      aria-label={`${t('campaign.scene.previous')} — ${place}`}
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        gap: 1,
        textAlign: 'left',
        width: '100%',
        px: 1.5,
        py: 0.75,
        borderRadius: 1,
        borderLeft: 3,
        borderColor: 'divider',
        bgcolor: 'background.default',
        color: 'text.secondary',
      }}
    >
      <PreviousIcon sx={{ fontSize: 16, mt: 0.3 }} aria-hidden />
      <Typography
        variant="body2"
        component="span"
        sx={{
          minWidth: 0,
          ...(!open && {
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }),
        }}
      >
        <strong>{place}</strong> — {text}
      </Typography>
    </ButtonBase>
  );
};

/**
 * Spec 020 stage 6: the scene as a book page. A painted header (the place's icon, name, season and time of day, a
 * "Dangerous place" seal; in town the size, building and standing), the scene before folded to one line, then the
 * tale and the choices it wraps unchanged.
 */
const ScenePage: FC<ScenePageProps> = ({ campaign, state, children }) => {
  const t = useT();
  const { locale } = useLocale();
  const place = state.place;
  const town = state.town && townOf(state.town.place);
  const standing = state.town ? standingOf(state, state.town.place) : 'neutral';
  const building = state.pending?.kind === 'service' && state.pending.building;
  const BuildingIcon = building ? BUILDING_ICONS[building] : undefined;
  // Spec 021 stage 6: the district the company walks in, in a large town.
  const district = state.town?.district;
  const danger = state.closing ? 'low' : dangerHere(state);
  const sky =
    state.pending?.kind === 'situation' ? state.situation?.sky : undefined;
  // Maintainer feedback: painted art. The place's banner (a camp's at night), and on the right the building, the
  // adversary at the confrontation, else the map's icon.
  const night =
    ['watch', 'camp', 'night'].includes(state.pending?.kind ?? '') ||
    // Spec 026: the last evening's fire.
    state.closing?.step === 'farewell';
  const banner =
    (night && campArt(campaign.seed, state.arc, state.act)) ||
    sceneArt(campaign.seed, place);
  const scene = state.situation && situationById(state.situation.id);
  const adversary =
    state.pending?.kind === 'situation' && scene && isClimax(scene)
      ? villainArt(campaign.arcs[state.arc]?.villainId ?? '')
      : undefined;
  const vignette = (building && buildingArt(building)) || adversary;
  const page = (mix: number) =>
    `color-mix(in srgb, var(--mui-palette-campaign-page) ${mix}%, transparent)`;
  const previous = previousScene(campaign, state, locale);
  const season = seasonOf(campaign, state.day);
  // Spec 026 stage 2: what an earlier company of the player's left here.
  const trace =
    state.pending?.kind === 'situation'
      ? traceOf(campaign, state.situation?.trace)
      : undefined;

  return (
    <Box
      component="article"
      sx={{
        bgcolor: 'campaign.page',
        color: 'campaign.onPage',
        borderRadius: 1.5,
        boxShadow: 2,
        overflow: 'hidden',
      }}
    >
      <Box
        component="header"
        sx={(theme) => ({
          position: 'relative',
          minHeight: { xs: 104, sm: 168 },
          px: { xs: 2, sm: 3 },
          py: 1.5,
          display: 'flex',
          alignItems: 'flex-end',
          gap: 2,
          borderBottom: 1,
          borderColor: 'divider',
          ...(banner
            ? {
                // The words stay on the page's colour; the painting shows on the right.
                backgroundImage: `linear-gradient(90deg, ${page(94)} 0%, ${page(80)} 40%, ${page(10)} 100%), url(${banner})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                backgroundImage: `url(${import.meta.env.BASE_URL}images/map/parchment.webp)`,
                backgroundSize: '512px',
                ...theme.applyStyles('dark', {
                  backgroundImage: `linear-gradient(${page(80)}, ${page(80)}), url(${import.meta.env.BASE_URL}images/map/parchment.webp)`,
                }),
              }),
        })}
      >
        <Box sx={{ flexGrow: 1, minWidth: 0, zIndex: 1 }}>
          <Typography
            component="h2"
            sx={{
              fontFamily: DISPLAY_FONT,
              fontWeight: 700,
              fontVariant: 'small-caps',
              fontSize: { xs: '1.25rem', sm: '1.6rem' },
              lineHeight: 1.15,
            }}
          >
            {placeTitle(place, locale)}
          </Typography>
          <Box
            sx={{
              display: 'flex',
              gap: 1,
              alignItems: 'center',
              flexWrap: 'wrap',
              mt: 0.5,
              color: 'text.secondary',
            }}
          >
            <Typography variant="body2">
              {town
                ? t(`campaign.size.${town.size}`)
                : t(`place.${place.kind}`)}{' '}
              · {t(`season.${season}`)}
            </Typography>
            {district && (
              <Typography variant="body2" title={t('campaign.district.here')}>
                {CAMPAIGN_TEXTS[locale].living.districts[district]}
              </Typography>
            )}
            {building && BuildingIcon && (
              <Typography
                variant="body2"
                sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
              >
                <BuildingIcon fontSize="small" aria-hidden />
                {t(`campaign.building.${building}`)}
              </Typography>
            )}
            {sky && <SkyChip sky={sky} />}
            {trace && <TraceChip trace={trace} />}
            {town && standing !== 'neutral' && (
              // Spec 020 stage 5: how the town feels about the company, in words.
              <HintChip
                label={CAMPAIGN_TEXTS[locale].standing[standing]}
                hint={t('campaign.hint.standing')}
                color={standing === 'welcome' ? 'success' : 'error'}
              />
            )}
            <TownChips campaign={campaign} state={state} />
            {!building && danger !== 'low' && (
              <HintChip
                icon={<DangerIcon fontSize="small" />}
                label={
                  danger === 'high'
                    ? t('campaign.scene.danger')
                    : t(`campaign.danger.${danger}`)
                }
                hint={t('campaign.hint.placeDanger')}
                color={danger === 'high' ? 'error' : 'default'}
                variant="outlined"
              />
            )}
          </Box>
        </Box>
        {vignette ? (
          <Box
            component="img"
            src={vignette}
            alt=""
            aria-hidden
            data-art={adversary && !building ? 'adversary' : 'building'}
            sx={{
              width: { xs: 72, sm: 112 },
              height: { xs: 72, sm: 112 },
              objectFit: 'cover',
              flexShrink: 0,
              borderRadius: adversary && !building ? '50%' : 1,
              border: 2,
              borderColor: 'campaign.page',
              boxShadow: 3,
            }}
          />
        ) : (
          <Box
            component="img"
            src={`${import.meta.env.BASE_URL}images/map/${iconOf(campaign.seed, place)}.webp`}
            alt=""
            aria-hidden
            sx={{
              width: { xs: 72, sm: 112 },
              height: { xs: 72, sm: 112 },
              objectFit: 'contain',
              flexShrink: 0,
              filter:
                'drop-shadow(0 2px 3px color-mix(in srgb, currentColor 30%, transparent))',
            }}
          />
        )}
      </Box>
      <Box
        sx={{
          px: { xs: 2, sm: 4 },
          py: { xs: 2, sm: 3 },
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 2.5,
        }}
      >
        {previous && <Previous {...previous} />}
        {children}
      </Box>
    </Box>
  );
};

export default ScenePage;
