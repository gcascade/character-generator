import {
  Fireplace as CampIcon,
  Fort as RuinsIcon,
  Forest as ForestIcon,
  Grass as MarshIcon,
  LocationCity as TownIcon,
  Sailing as CoastIcon,
  Signpost as RoadIcon,
  Terrain as MountainIcon,
  Water as RiverIcon,
} from '@mui/icons-material';
import { Box, Button, Chip, Tooltip, Typography } from '@mui/material';
import React, { FC } from 'react';
import {
  skillName,
  type RenderedDecision,
  type RenderedOption,
} from '../../../content/campaignText';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import type { PlaceKind } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';
import ChanceBreakdown from '../chanceBreakdown/ChanceBreakdown';

/** One icon per kind of place (crossroads, header). */
export const PLACE_ICONS: Record<PlaceKind, typeof RoadIcon> = {
  road: RoadIcon,
  forest: ForestIcon,
  mountain: MountainIcon,
  marsh: MarshIcon,
  river: RiverIcon,
  coast: CoastIcon,
  town: TownIcon,
  ruins: RuinsIcon,
};

type DecisionPanelProps = {
  decision: RenderedDecision;
  onChoose: (index: number) => void;
  /** While the scene is still being told. */
  disabled?: boolean;
};

const OptionRow: FC<{
  option: RenderedOption;
  onChoose: (index: number) => void;
  disabled?: boolean;
}> = ({ option, onChoose, disabled }) => {
  const t = useT();
  const { locale } = useLocale();
  const name = option.actorName ?? '';
  const rolled = option.chance !== undefined && !!option.skill;
  const details = rolled
    ? t('campaign.option.roll', {
        name,
        skill: skillName(option.skill!, locale),
      })
    : t('campaign.option.auto', { name });
  // "Stealth — Liriel, Stealth" says it twice: the skill is enough.
  const approachLabel =
    option.approach && t(`campaign.approach.${option.approach}`);
  const approach =
    approachLabel !== (option.skill && skillName(option.skill, locale)) &&
    approachLabel;
  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: '1fr auto',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <Button
        variant="outlined"
        onClick={() => onChoose(option.index)}
        disabled={disabled || !option.available}
        sx={{
          justifyContent: 'flex-start',
          textAlign: 'left',
          textTransform: 'none',
          display: 'grid',
          gap: 0.25,
          py: 1,
        }}
      >
        <Typography component="span" sx={{ fontWeight: 600 }}>
          {option.label}
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary">
          {approach && `${approach} — `}
          {option.available
            ? details
            : t(
                `campaign.reason.${option.reason ?? 'forbidden'}` as MessageKey,
              )}
        </Typography>
      </Button>
      {option.available && rolled && (
        <ChanceHint option={option} actorName={name} />
      )}
    </Box>
  );
};

/** The chance, underlined: its breakdown shows on hover, focus or tap (like the arena's names). */
const ChanceHint: FC<{ option: RenderedOption; actorName: string }> = ({
  option,
  actorName,
}) => {
  const t = useT();
  return (
    <Tooltip
      title={<ChanceBreakdown option={option} actorName={actorName} />}
      enterTouchDelay={0}
      leaveTouchDelay={8000}
      arrow
      slotProps={{
        tooltip: {
          sx: {
            bgcolor: 'background.paper',
            color: 'text.primary',
            boxShadow: 3,
            p: 0,
            maxWidth: 340,
            '& .MuiTooltip-arrow': { color: 'background.paper' },
          },
        },
        arrow: { sx: { color: 'background.paper' } },
      }}
    >
      <Typography
        component="span"
        tabIndex={0}
        aria-label={t('campaign.why', { chance: option.chance! })}
        sx={{
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          cursor: 'help',
          textDecoration: 'underline dotted',
          textUnderlineOffset: '0.2em',
          px: 0.5,
          borderRadius: 0.5,
          '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
        }}
      >
        {t('campaign.chance', { chance: option.chance! })}
      </Typography>
    </Tooltip>
  );
};

/** A destination at a crossroads: where, how far, how dangerous; or a day's camp (R8). */
const WayRow: FC<{
  option: RenderedOption;
  onChoose: (index: number) => void;
  disabled?: boolean;
}> = ({ option, onChoose, disabled }) => {
  const t = useT();
  const days = option.cost?.days ?? 0;
  const kind = option.destination?.place.kind;
  const Icon = kind ? PLACE_ICONS[kind] : CampIcon;
  return (
    <Box component="li" sx={{ display: 'grid', gap: 0.5 }}>
      <Button
        variant="outlined"
        onClick={() => onChoose(option.index)}
        disabled={disabled}
        startIcon={<Icon />}
        sx={{
          justifyContent: 'flex-start',
          textAlign: 'left',
          textTransform: 'none',
          py: 1,
        }}
      >
        <Box component="span" sx={{ display: 'grid', gap: 0.25 }}>
          <Typography component="span" sx={{ fontWeight: 600 }}>
            {kind ? option.label : t('campaign.camp')}
          </Typography>
          <Typography component="span" variant="body2" color="text.secondary">
            {kind
              ? `${t(`place.${kind}`)} — ${
                  days === 1
                    ? t('campaign.travel.one')
                    : t('campaign.travel', { days })
                }`
              : t('campaign.camp.detail')}
          </Typography>
        </Box>
      </Button>
      {(option.danger || option.destination?.known) && (
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
          {option.danger && (
            <HintChip
              label={t(`campaign.danger.${option.danger}`)}
              hint={t('campaign.hint.danger')}
              color={option.danger === 'high' ? 'error' : 'default'}
            />
          )}
          {option.destination?.known && (
            <Chip size="small" variant="outlined" label={t('campaign.known')} />
          )}
        </Box>
      )}
    </Box>
  );
};

/** The 2–3 options of a decision, with who acts and the chance (spec 018). */
const DecisionPanel: FC<DecisionPanelProps> = ({
  decision,
  onChoose,
  disabled,
}) => {
  const t = useT();
  if (decision.kind === 'arcEnd') {
    return (
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {decision.options.map((o) => (
          <Button
            key={o.id}
            variant={o.index === 0 ? 'contained' : 'outlined'}
            onClick={() => onChoose(o.index)}
            disabled={disabled}
          >
            {t(`arcEnd.${o.id}` as MessageKey)}
          </Button>
        ))}
      </Box>
    );
  }
  return (
    <Box component="section" aria-labelledby="decision-title">
      <Typography
        id="decision-title"
        variant="h6"
        component="h2"
        sx={{ mb: 1 }}
      >
        {decision.kind === 'crossroads'
          ? t('campaign.crossroads')
          : t('campaign.decision')}
      </Typography>
      <Box
        component="ul"
        sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}
      >
        {decision.options.map((o) =>
          decision.kind === 'crossroads' ? (
            <WayRow
              key={o.index}
              option={o}
              onChoose={onChoose}
              disabled={disabled}
            />
          ) : (
            <OptionRow
              key={o.id}
              option={o}
              onChoose={onChoose}
              disabled={disabled}
            />
          ),
        )}
      </Box>
    </Box>
  );
};

export default DecisionPanel;
