import {
  ArrowBack as BackIcon,
  DirectionsWalk as ErrandIcon,
  VisibilityOff as SneakIcon,
  ExitToApp as LeaveIcon,
  Signpost as WalkIcon,
} from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import React, { FC, useState } from 'react';
import { CAMPAIGN, CAMPAIGN_TEXTS } from '../../../content/data';
import {
  direText,
  itemName,
  type RenderedDecision,
  type RenderedOption,
} from '../../../content/campaignText';
import { useLocale, useT, type Locale, type MessageKey } from '../../../i18n';
import { buildingArt } from '../../../content/campaignArt';
import HintChip from '../../common/hintChip/HintChip';
import DuelPanel from '../duelPanel/DuelPanel';
import RecruitCard from '../recruitCard/RecruitCard';
import ChoiceCards, { type CardKind } from '../choiceCards/ChoiceCards';
import { keyOf } from '../../../content/campaignView';
import type { Character } from '../../../types/character';
import { BUILDING_ICONS, PLACE_ICONS } from './icons';

export { BUILDING_ICONS, PLACE_ICONS };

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
  /** Stage 6: the member leading an option, for the card's portrait. */
  characterOf?: (member: string) => Character | undefined;
  /** Maintainer feedback: buildings where something waits on entering (a "!" on their row). */
  waiting?: ReadonlySet<string>;
};

/** A building of the town: its icon, name and what it offers; or the way out. */
const BuildingRow: FC<{
  option: RenderedOption;
  onChoose: (index: number) => void;
  disabled?: boolean;
  /** Stage 6: the key that chooses it. */
  shortcut?: string;
  /** Something waits inside: a "!" after the name. */
  waiting?: boolean;
}> = ({ option, onChoose, disabled, shortcut, waiting }) => {
  const t = useT();
  const { locale } = useLocale();
  const sneak = option.service === 'sneak';
  // Rules ≥ 13: slipping into a building that refused the company is a row of its own.
  const building = sneak ? undefined : option.building;
  const errand = option.service === 'errand';
  // Spec 021 stage 6: a walk to another district of a large town.
  const walk = option.service === 'district' && !!option.district;
  const districtName = walk
    ? CAMPAIGN_TEXTS[locale].living.districts[option.district!]
    : '';
  const Icon = walk
    ? WalkIcon
    : sneak
      ? SneakIcon
      : building
        ? BUILDING_ICONS[building]
        : errand
          ? ErrandIcon
          : LeaveIcon;
  return (
    <Box component="li">
      <Button
        fullWidth
        variant={building || errand || sneak || walk ? 'outlined' : 'text'}
        onClick={() => onChoose(option.index)}
        aria-keyshortcuts={shortcut}
        // A shut building (closed by the adversary, or a town that barred the company) says why.
        disabled={disabled || !option.available}
        startIcon={
          building && buildingArt(building) ? (
            <Box
              component="img"
              src={buildingArt(building)}
              alt=""
              aria-hidden
              data-art="building"
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1,
                objectFit: 'cover',
              }}
            />
          ) : (
            <Icon />
          )
        }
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
            {walk
              ? t('campaign.service.district', { district: districtName })
              : sneak
                ? t('campaign.service.sneak')
                : building
                  ? t(`campaign.building.${building}`)
                  : errand
                    ? t('campaign.errand', { name: option.memberName ?? '' })
                    : t('campaign.town.leave')}
            {waiting && (
              <Box
                component="span"
                title={t('campaign.town.waiting')}
                sx={{
                  ml: 1,
                  px: 0.75,
                  borderRadius: 1,
                  fontWeight: 800,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                }}
              >
                !
                <Box
                  component="span"
                  sx={{
                    position: 'absolute',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden',
                    clip: 'rect(0 0 0 0)',
                  }}
                >
                  {` ${t('campaign.town.waiting')}`}
                </Box>
              </Box>
            )}
          </Typography>
          {(building || errand || sneak) && (
            <Typography component="span" variant="body2" color="text.secondary">
              {sneak
                ? t('campaign.sneak.detail', {
                    building: t(`campaign.building.${option.building!}`),
                  })
                : !option.available
                  ? t(
                      `campaign.reason.${option.reason ?? 'forbidden'}` as MessageKey,
                    )
                  : building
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
  /** Stage 6: the key that chooses it. */
  shortcut?: string;
}> = ({ option, onChoose, disabled, shortcut }) => {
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
        aria-keyshortcuts={shortcut}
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

const CARD_KINDS: readonly string[] = [
  'situation',
  'crossroads',
  'watch',
  'camp',
  'noReturn',
  'bargain',
  'surrender',
  'toll',
  'night',
  'closing',
] satisfies CardKind[];

const isCards = (kind: RenderedDecision['kind']): kind is CardKind =>
  CARD_KINDS.includes(kind);

const ARC_END_ORDER = ['next', 'last', 'retire', 'end'];

/** An arc's end: go on, or end the campaign, which asks once more (spec 026: it cannot be undone). */
const ArcEnd: FC<{
  options: RenderedOption[];
  onChoose: (index: number) => void;
  disabled?: boolean;
}> = ({ options, onChoose, disabled }) => {
  const t = useT();
  const [asking, setAsking] = useState<string>();
  // Spec 029: the last road asks too, since the campaign ends with it.
  const leave = options.find((o) => o.id === 'retire');
  const last = options.find((o) => o.id === 'last');
  const asked = options.find((o) => o.id === asking);
  if (asked)
    return (
      <Box sx={{ display: 'grid', gap: 1 }} role="group">
        <Typography>
          {t(
            asked === last ? 'arcEnd.last.confirm' : 'campaign.closing.confirm',
          )}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button
            variant="contained"
            onClick={() => onChoose(asked.index)}
            disabled={disabled}
          >
            {t(asked === last ? 'arcEnd.last.take' : 'campaign.retireConfirm')}
          </Button>
          <Button onClick={() => setAsking(undefined)} startIcon={<BackIcon />}>
            {t('campaign.closing.back')}
          </Button>
        </Box>
      </Box>
    );
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
      {/* Spec 028: no story is left to tell. */}
      {leave && !options.some((o) => o.id === 'next') && (
        <Typography sx={{ flexBasis: '100%' }}>
          {t(last ? 'arcEnd.onlyLast' : 'arcEnd.noStoryLeft')}
        </Typography>
      )}
      {[...options]
        .sort(
          (a, b) => ARC_END_ORDER.indexOf(a.id) - ARC_END_ORDER.indexOf(b.id),
        )
        .map((o) => (
          <Button
            key={o.id}
            variant={o.index === 0 ? 'contained' : 'outlined'}
            onClick={() =>
              o === leave || o === last ? setAsking(o.id) : onChoose(o.index)
            }
            disabled={disabled}
          >
            {t(`arcEnd.${o.id}` as MessageKey)}
          </Button>
        ))}
    </Box>
  );
};

/** The 2–3 options of a decision, with who acts and the chance (spec 018). */
const DecisionPanel: FC<DecisionPanelProps> = ({
  decision,
  onChoose,
  disabled,
  characterOf,
  waiting,
}) => {
  const t = useT();
  const { locale } = useLocale();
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
      <ArcEnd
        options={decision.options}
        onChoose={onChoose}
        disabled={disabled}
      />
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
              : decision.kind === 'watch' || decision.kind === 'camp'
                ? t(`campaign.vigil.${decision.kind}`)
                : decision.kind === 'noReturn'
                  ? t('campaign.noReturn.title')
                  : decision.kind === 'bargain' || decision.kind === 'surrender'
                    ? t(`campaign.duel.${decision.kind}`)
                    : decision.kind === 'closing' && decision.step
                      ? t(`campaign.closing.${decision.step}`)
                      : decision.kind === 'toll' || decision.kind === 'night'
                        ? t(`campaign.${decision.kind}.title`)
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
      {decision.duel && (
        <DuelPanel
          words={decision.duel.words}
          action={decision.duel.action}
          chase={!!decision.duel.chase}
        />
      )}
      {isCards(decision.kind) ? (
        <ChoiceCards
          kind={decision.kind}
          options={decision.options}
          onChoose={onChoose}
          disabled={disabled}
          characterOf={characterOf}
        />
      ) : (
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
          {decision.options.map((o, i) =>
            decision.kind === 'town' ? (
              <React.Fragment key={o.id}>
                {/* Spec 021 stage 5: a living town's buildings, by district. */}
                {(o.service === 'district'
                  ? decision.options[i - 1]?.service !== 'district'
                  : o.district &&
                    (o.district !== decision.options[i - 1]?.district ||
                      decision.options[i - 1]?.service === 'district')) && (
                  <Box
                    component="li"
                    sx={{
                      gridColumn: '1 / -1',
                      mt: i ? 1 : 0,
                      fontFamily: 'inherit',
                      fontSize: '0.8rem',
                      fontVariant: 'small-caps',
                      letterSpacing: '0.04em',
                      color: 'text.secondary',
                    }}
                  >
                    {o.service === 'district'
                      ? t(
                          i
                            ? 'campaign.town.districts'
                            : 'campaign.district.choose',
                        )
                      : CAMPAIGN_TEXTS[locale].living.districts[o.district!]}
                  </Box>
                )}
                <BuildingRow
                  option={o}
                  shortcut={keyOf(decision.options, o)}
                  onChoose={onChoose}
                  disabled={disabled}
                  waiting={
                    !o.service && !!o.building && !!waiting?.has(o.building)
                  }
                />
              </React.Fragment>
            ) : (
              <ServiceRow
                key={o.id}
                option={o}
                shortcut={keyOf(decision.options, o)}
                onChoose={onChoose}
                disabled={disabled}
              />
            ),
          )}
        </Box>
      )}
    </Box>
  );
};

export default DecisionPanel;
