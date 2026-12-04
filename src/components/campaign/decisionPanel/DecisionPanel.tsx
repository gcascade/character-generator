import { Box, Button, Collapse, Link, Typography } from '@mui/material';
import React, { FC, useState } from 'react';
import {
  skillName,
  type RenderedDecision,
  type RenderedOption,
} from '../../../content/campaignText';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import ChanceBreakdown from '../chanceBreakdown/ChanceBreakdown';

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
  const [open, setOpen] = useState(false);
  const name = option.actorName ?? '';
  const details =
    option.chance !== undefined && option.skill
      ? t('campaign.option.roll', {
          name,
          skill: skillName(option.skill, locale),
          chance: option.chance,
        })
      : t('campaign.option.auto', { name });
  const breakdownId = `breakdown-${option.index}`;
  // "Stealth — Liriel, Stealth, 40%" says it twice: the skill is enough.
  const approachLabel =
    option.approach && t(`campaign.approach.${option.approach}`);
  const approach =
    approachLabel !== (option.skill && skillName(option.skill, locale)) &&
    approachLabel;
  return (
    <Box component="li" sx={{ display: 'grid', gap: 0.5 }}>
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
      {option.available && option.chance !== undefined && (
        <>
          <Link
            component="button"
            type="button"
            variant="body2"
            aria-expanded={open}
            aria-controls={breakdownId}
            onClick={() => setOpen((o) => !o)}
            sx={{ justifySelf: 'start' }}
          >
            {t('campaign.why', { chance: option.chance })}
          </Link>
          <Collapse in={open} id={breakdownId} unmountOnExit>
            <ChanceBreakdown option={option} actorName={name} />
          </Collapse>
        </>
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
        {t('campaign.decision')}
      </Typography>
      <Box
        component="ul"
        sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 1.5 }}
      >
        {decision.options.map((o) => (
          <OptionRow
            key={o.id}
            option={o}
            onChoose={onChoose}
            disabled={disabled}
          />
        ))}
      </Box>
    </Box>
  );
};

export default DecisionPanel;
