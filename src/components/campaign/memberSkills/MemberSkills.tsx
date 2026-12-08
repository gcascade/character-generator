import { ArrowDropUp as GrownIcon } from '@mui/icons-material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Typography,
} from '@mui/material';
import React, { FC } from 'react';
import { skillLevelOf, skillName } from '../../../content/campaignText';
import { useLocale, useT } from '../../../i18n';
import { SKILL_FAMILIES } from '../../../types/arena';
import type { MemberState } from '../../../types/campaign';

type MemberSkillsProps = {
  name: string;
  member: MemberState;
  open: boolean;
  onClose: VoidFunction;
};

/**
 * A member's thirteen skills, in words with a bar (maintainer feedback): growth is permanent, so it shows here as
 * a mark on the skills that grew since joining, not as chips that look like a passing bonus.
 */
const MemberSkills: FC<MemberSkillsProps> = ({
  name,
  member,
  open,
  onClose,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const grownLabel = t('campaign.skills.grown');
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{t('campaign.skills', { name })}</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        {Object.values(SKILL_FAMILIES).map((skills) => (
          <Box
            key={skills[0]}
            component="dl"
            sx={{
              m: 0,
              display: 'grid',
              gridTemplateColumns: 'minmax(7rem, auto) 1fr',
              columnGap: 2,
              rowGap: 0.75,
              alignItems: 'center',
            }}
          >
            {skills.map((skill) => {
              const value = member.skills.values[skill];
              const grown = value > (member.base?.[skill] ?? value);
              return (
                <React.Fragment key={skill}>
                  <Typography component="dt" variant="body2">
                    {skillName(skill, locale)}
                  </Typography>
                  <Box component="dd" sx={{ m: 0, display: 'grid', gap: 0.25 }}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ display: 'flex', alignItems: 'center' }}
                    >
                      {t(`skill.level.${skillLevelOf(value)}`)}
                      {grown && (
                        <GrownIcon
                          titleAccess={grownLabel}
                          fontSize="small"
                          sx={{ color: 'success.main' }}
                        />
                      )}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={value}
                      aria-hidden
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </Box>
                </React.Fragment>
              );
            })}
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('campaign.skills.close')}</Button>
      </DialogActions>
    </Dialog>
  );
};

export default MemberSkills;
