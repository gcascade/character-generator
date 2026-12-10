import {
  Close as CloseIcon,
  Explore as CompassIcon,
  OpenInFull as ExpandIcon,
  Place as HereIcon,
} from '@mui/icons-material';
import {
  Box,
  ButtonBase,
  Dialog,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC } from 'react';
import { itineraryOf, mapOf } from '../../../content/campaignMap';
import { goalOf, placeTitle } from '../../../content/campaignText';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import CampaignMap from '../campaignMap/CampaignMap';

type MiniMapProps = {
  campaign: Campaign;
  state: CampaignState;
  onExpand: VoidFunction;
  /** Phone: a round medallion in the trail's corner. */
  medallion?: boolean;
};

/** A fog at the edges of the minimap, in the paper's colour. */
const FOG =
  'radial-gradient(ellipse at center, transparent 45%, color-mix(in srgb, var(--mui-palette-campaign-fog) 92%, transparent) 100%)';

/**
 * Spec 020 stage 6: the map around the company, fogged at the edges, with a compass, the current place and
 * "Expand (M)". On phone, a round medallion that opens the full map. Untaken roads never appear.
 */
const MiniMap: FC<MiniMapProps> = ({
  campaign,
  state,
  onExpand,
  medallion,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const map = mapOf(campaign, state);
  const here = placeTitle(state.place, locale);
  if (medallion) {
    return (
      <ButtonBase
        onClick={onExpand}
        aria-label={`${t('campaign.map.expand')} — ${t('campaign.map')}`}
        aria-keyshortcuts="M"
        sx={{
          width: 76,
          height: 76,
          borderRadius: '50%',
          overflow: 'hidden',
          border: 3,
          borderColor: 'secondary.main',
          boxShadow: 3,
          bgcolor: 'background.paper',
          position: 'relative',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: FOG,
            pointerEvents: 'none',
          },
        }}
      >
        <Box sx={{ width: '100%', pointerEvents: 'none' }} aria-hidden>
          <CampaignMap
            map={map}
            itinerary={[]}
            focus={{ width: 150, height: 150 }}
          />
        </Box>
      </ButtonBase>
    );
  }
  return (
    <Box
      component="section"
      aria-label={t('campaign.map.mini')}
      sx={{
        position: 'relative',
        borderRadius: 1.5,
        overflow: 'hidden',
        border: 1,
        borderColor: 'divider',
        boxShadow: 1,
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <CampaignMap
          map={map}
          itinerary={[]}
          focus={{ width: 380, height: 240 }}
        />
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            background: FOG,
            pointerEvents: 'none',
          }}
        />
        <CompassIcon
          aria-hidden
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            fontSize: 30,
            color: 'primary.main',
          }}
        />
      </Box>
      <Box
        sx={{
          position: 'absolute',
          left: 8,
          right: 8,
          bottom: 8,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            px: 1,
            borderRadius: 4,
            bgcolor: 'campaign.page',
            border: 1,
            borderColor: 'divider',
            minWidth: 0,
          }}
        >
          <HereIcon sx={{ fontSize: 16 }} aria-hidden />
          <Typography variant="caption" noWrap>
            {here}
          </Typography>
        </Box>
        <ButtonBase
          onClick={onExpand}
          aria-keyshortcuts="M"
          sx={{
            display: 'flex',
            gap: 0.5,
            px: 1,
            borderRadius: 4,
            bgcolor: 'campaign.page',
            border: 1,
            borderColor: 'divider',
            typography: 'caption',
            flexShrink: 0,
          }}
        >
          <ExpandIcon sx={{ fontSize: 14 }} aria-hidden />
          {t('campaign.map.expand')}
        </ButtonBase>
      </Box>
    </Box>
  );
};

type MapDialogProps = {
  campaign: Campaign;
  state: CampaignState;
  open: boolean;
  onClose: VoidFunction;
};

/** The full map (d-map): the places drawn, then the itinerary per arc and a legend. */
export const MapDialog: FC<MapDialogProps> = ({
  campaign,
  state,
  open,
  onClose,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('md'));
  if (!open) return null;
  const itinerary = itineraryOf(state);
  const arcs = [...itinerary].reverse();
  return (
    <Dialog
      open
      onClose={onClose}
      fullScreen={phone}
      fullWidth
      maxWidth="xl"
      slotProps={{
        paper: {
          'aria-label': t('campaign.map'),
          sx: { bgcolor: 'background.default', backgroundImage: 'none' },
        },
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 300px' },
          gap: 2,
          p: { xs: 1.5, md: 2.5 },
        }}
      >
        <Box sx={{ display: 'grid', gap: 1, minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'start', gap: 1 }}>
            <Box sx={{ flexGrow: 1 }}>
              <Typography
                component="h2"
                sx={{
                  fontFamily: DISPLAY_FONT,
                  fontVariant: 'small-caps',
                  fontWeight: 700,
                  fontSize: '1.5rem',
                  color: 'primary.main',
                }}
              >
                {t('campaign.map')}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t('campaign.map.fog')}
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label={t('campaign.map.close')}>
              <CloseIcon />
            </IconButton>
          </Box>
          <CampaignMap
            map={mapOf(campaign, state)}
            itinerary={itinerary}
            tall
          />
        </Box>
        <Box
          component="aside"
          sx={{
            bgcolor: 'campaign.page',
            color: 'campaign.onPage',
            borderRadius: 1.5,
            p: 2,
            display: 'grid',
            gap: 2,
            alignContent: 'start',
          }}
        >
          <Typography
            component="h3"
            sx={{ fontFamily: DISPLAY_FONT, fontVariant: 'small-caps' }}
          >
            {t('campaign.map.itinerary')}
          </Typography>
          {arcs.map((group) => (
            <Box key={group.arc} aria-hidden>
              <Typography sx={{ fontWeight: 700 }}>
                {group.arc === state.arc && !state.ending
                  ? t('campaign.map.current')
                  : goalOf(campaign, group.arc, locale).title}
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color:
                    group.arc === state.arc ? 'text.primary' : 'text.secondary',
                }}
              >
                {group.places
                  .map((stop) => placeTitle(stop.place, locale))
                  .join(' → ')}
              </Typography>
            </Box>
          ))}
          <Box>
            <Typography
              component="h3"
              sx={{ fontFamily: DISPLAY_FONT, fontVariant: 'small-caps' }}
            >
              {t('campaign.map.legend')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('campaign.map.legendText')}
            </Typography>
          </Box>
        </Box>
      </Box>
    </Dialog>
  );
};

export default MiniMap;
