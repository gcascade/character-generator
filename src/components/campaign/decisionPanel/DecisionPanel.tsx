import {
  AccountBalance as GuildHallIcon,
  ArrowBack as BackIcon,
  DirectionsWalk as ErrandIcon,
  AutoFixHigh as MageTowerIcon,
  Church as TempleIcon,
  ExitToApp as LeaveIcon,
  Hardware as BlacksmithIcon,
  LocalHospital as HealerIcon,
  LocalLibrary as LibraryIcon,
  Pets as StablesIcon,
  Spa as ShrineIcon,
  SportsBar as TavernIcon,
  SportsMma as ArenaIcon,
  Storefront as MerchantIcon,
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
import { CAMPAIGN } from '../../../content/data';
import {
  direText,
  itemName,
  riskOf,
  skillName,
  type RenderedDecision,
  type RenderedOption,
} from '../../../content/campaignText';
import { useLocale, useT, type Locale, type MessageKey } from '../../../i18n';
import type { BuildingKind, PlaceKind } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';
import ChanceBreakdown, {
  RISK_COLOR,
} from '../chanceBreakdown/ChanceBreakdown';
import RecruitCard from '../recruitCard/RecruitCard';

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

/** One icon per building (town decisions, header). */
export const BUILDING_ICONS: Record<BuildingKind, typeof RoadIcon> = {
  merchant: MerchantIcon,
  blacksmith: BlacksmithIcon,
  healer: HealerIcon,
  temple: TempleIcon,
  tavern: TavernIcon,
  library: LibraryIcon,
  mageTower: MageTowerIcon,
  guildHall: GuildHallIcon,
  stables: StablesIcon,
  arena: ArenaIcon,
  shrine: ShrineIcon,
};

type T = ReturnType<typeof useT>;

/** A town service in words: "Buy a rope", "Treat: poisoned" (stage 3). */
export const serviceLabel = (
  option: RenderedOption,
  t: T,
  locale: Locale,
): string => {
  const item = option.item ? itemName(option.item, locale) : '';
  switch (option.service) {
    case 'buy':
    case 'sell':
      return t(`campaign.service.${option.service}`, { item });
    case 'supplies':
      return t('campaign.service.supplies', {
        count: CAMPAIGN.tuning.supplyPack,
      });
    case 'upgrade':
      return t('campaign.service.upgrade', { item, level: option.level ?? 1 });
    case 'forge':
      return t('campaign.service.forge', {
        item: itemName(option.to ?? '', locale),
      });
    case 'cure': {
      const cure = option.cure ?? {};
      const what = cure.dire
        ? direText(cure.dire, locale).label
        : cure.wound
          ? t(`arena.wound.${cure.wound}`)
          : t(`arena.ailment.${cure.ailment}` as MessageKey);
      return t('campaign.service.cure', { what });
    }
    case 'back':
      return t('campaign.town.back');
    case 'leave':
      return t('campaign.town.leave');
    case undefined:
      return option.label;
    default:
      return t(`campaign.service.${option.service}`);
  }
};

/** Who a service is for, who carries what is bought, who gives what is sold. */
const serviceDetail = (option: RenderedOption, t: T) => {
  const name = option.memberName;
  if (!name) return '';
  if (option.service === 'buy') return t('campaign.service.carrier', { name });
  if (option.service === 'sell') return t('campaign.service.from', { name });
  return t('campaign.service.for', { name });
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
  const risk = riskOf(option.chance!);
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
        aria-label={t('campaign.why', { risk: t(`risk.${risk}`) })}
        sx={{
          fontWeight: 700,
          color: RISK_COLOR[risk],
          cursor: 'help',
          textDecoration: 'underline dotted',
          textUnderlineOffset: '0.2em',
          px: 0.5,
          borderRadius: 0.5,
          '&:hover, &:focus-visible': { bgcolor: 'action.hover' },
        }}
      >
        {t(`risk.${risk}`)}
      </Typography>
    </Tooltip>
  );
};

/** A building of the town: its icon, name and what it offers; or the way out. */
const BuildingRow: FC<{
  option: RenderedOption;
  onChoose: (index: number) => void;
  disabled?: boolean;
}> = ({ option, onChoose, disabled }) => {
  const t = useT();
  const building = option.building;
  const errand = option.service === 'errand';
  const Icon = building
    ? BUILDING_ICONS[building]
    : errand
      ? ErrandIcon
      : LeaveIcon;
  return (
    <Box component="li">
      <Button
        fullWidth
        variant={building || errand ? 'outlined' : 'text'}
        onClick={() => onChoose(option.index)}
        disabled={disabled}
        startIcon={<Icon />}
        sx={{
          justifyContent: 'flex-start',
          textAlign: 'left',
          textTransform: 'none',
          py: 1,
          height: '100%',
        }}
      >
        <Box component="span" sx={{ display: 'grid', gap: 0.25 }}>
          <Typography component="span" sx={{ fontWeight: 600 }}>
            {building
              ? t(`campaign.building.${building}`)
              : errand
                ? t('campaign.errand', { name: option.memberName ?? '' })
                : t('campaign.town.leave')}
          </Typography>
          {(building || errand) && (
            <Typography component="span" variant="body2" color="text.secondary">
              {building
                ? t(`campaign.building.${building}.detail`)
                : t('campaign.errand.detail')}
            </Typography>
          )}
        </Box>
      </Button>
    </Box>
  );
};

/** A service of a building: what, for whom, and its price (or why it is out of reach). */
const ServiceRow: FC<{
  option: RenderedOption;
  onChoose: (index: number) => void;
  disabled?: boolean;
}> = ({ option, onChoose, disabled }) => {
  const t = useT();
  const { locale } = useLocale();
  const back = option.service === 'back';
  const detail = option.available
    ? serviceDetail(option, t)
    : t(`campaign.reason.${option.reason ?? 'forbidden'}` as MessageKey);
  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) 4.5rem',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <Button
        variant={back ? 'text' : 'outlined'}
        onClick={() => onChoose(option.index)}
        disabled={disabled || !option.available}
        startIcon={back ? <BackIcon /> : undefined}
        sx={{
          justifyContent: 'flex-start',
          textAlign: 'left',
          textTransform: 'none',
          display: back ? undefined : 'grid',
          gap: 0.25,
          py: back ? 0.5 : 0.75,
          gridColumn: back ? '1 / -1' : undefined,
          justifySelf: back ? 'start' : undefined,
        }}
      >
        <Typography component="span" sx={{ fontWeight: 600 }}>
          {serviceLabel(option, t, locale)}
        </Typography>
        {detail && (
          <Typography component="span" variant="body2" color="text.secondary">
            {detail}
          </Typography>
        )}
      </Button>
      {option.price !== undefined && (
        <Box sx={{ justifySelf: 'end' }}>
          <HintChip
            label={
              option.service === 'sell'
                ? t('campaign.paid', { price: option.price })
                : t('campaign.price', { price: option.price })
            }
            hint={t('campaign.hint.price')}
          />
        </Box>
      )}
    </Box>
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
  if (decision.kind === 'recruit' && decision.newcomer) {
    return (
      <RecruitCard
        character={decision.newcomer.character}
        collection={decision.newcomer.collection}
        onChoose={onChoose}
        disabled={disabled}
      />
    );
  }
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
          : decision.kind === 'town'
            ? t('campaign.town.where')
            : decision.kind === 'service'
              ? t('campaign.town.what')
              : t('campaign.decision')}
      </Typography>
      {decision.pressure !== undefined && (
        <Box sx={{ mb: 1.5 }}>
          <HintChip
            label={t(
              `campaign.pressure.${Math.min(3, decision.pressure)}` as MessageKey,
            )}
            hint={t('campaign.hint.pressure')}
            color={decision.pressure >= 2 ? 'success' : 'default'}
          />
        </Box>
      )}
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          p: 0,
          m: 0,
          display: 'grid',
          gap: decision.kind === 'town' ? 1 : 1.5,
          gridTemplateColumns:
            decision.kind === 'town'
              ? { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }
              : '1fr',
        }}
      >
        {decision.options.map((o) =>
          decision.kind === 'town' ? (
            <BuildingRow
              key={o.id}
              option={o}
              onChoose={onChoose}
              disabled={disabled}
            />
          ) : decision.kind === 'service' ? (
            <ServiceRow
              key={o.id}
              option={o}
              onChoose={onChoose}
              disabled={disabled}
            />
          ) : decision.kind === 'crossroads' ? (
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
