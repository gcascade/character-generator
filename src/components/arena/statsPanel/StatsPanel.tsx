import { ExpandMore as ExpandIcon } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  LinearProgress,
  Typography,
} from '@mui/material';
import React, { FC } from 'react';
import { label } from '../../../content/labels';
import { type ArenaStats, KILL_CAUSES } from '../../../content/storedRecords';
import { useLocale, useT } from '../../../i18n';
import {
  CharacterClasses,
  type CharacterClass,
  CharacterRaces,
  type CharacterRace,
} from '../../../types/character';

type StatsPanelProps = { stats: ArenaStats };

/** One's arena statistics: win rates by class and race, causes of elimination (maintainer feedback). */
const StatsPanel: FC<StatsPanelProps> = ({ stats }) => {
  const t = useT();
  const { locale } = useLocale();
  const rate = (key: string) => {
    const plays = stats.plays[key] ?? 0;
    const wins = stats.wins[key] ?? 0;
    return { plays, wins, rate: plays ? Math.round((100 * wins) / plays) : 0 };
  };
  const rows = (title: string, entries: { key: string; name: string }[]) => {
    const shown = entries
      .map((e) => ({ ...e, ...rate(e.key) }))
      .filter((e) => e.plays > 0)
      .sort((a, b) => b.rate - a.rate || b.plays - a.plays);
    if (!shown.length) return null;
    return (
      <Box component="section" aria-label={title}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {shown.map((e) => (
          <Box key={e.key} sx={{ my: 0.5 }}>
            <Box
              sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}
            >
              <Typography variant="body2">{e.name}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t('arena.statsRate', {
                  wins: e.wins,
                  plays: e.plays,
                  rate: e.rate,
                })}
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={e.rate}
              aria-hidden
              sx={{ height: 4, borderRadius: 2 }}
            />
          </Box>
        ))}
      </Box>
    );
  };
  const kills = KILL_CAUSES.map((cause) => ({
    cause,
    n: stats.kills[cause] ?? 0,
  })).filter((k) => k.n > 0);
  const totalKills = kills.reduce((n, k) => n + k.n, 0);

  return (
    <Accordion disableGutters>
      <AccordionSummary expandIcon={<ExpandIcon />}>
        <Typography variant="h6" component="h2">
          {t('arena.stats')}
        </Typography>
      </AccordionSummary>
      <AccordionDetails
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        {!stats.matches ? (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {t('arena.statsEmpty')}
          </Typography>
        ) : (
          <>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('arena.statsMatches', { count: stats.matches })}
            </Typography>
            {rows(
              t('arena.statsClasses'),
              Object.values(CharacterClasses).map((c: CharacterClass) => ({
                key: `class.${c}`,
                name: label('class', c, 'Male', locale),
              })),
            )}
            {rows(
              t('arena.statsRaces'),
              Object.values(CharacterRaces).map((r: CharacterRace) => ({
                key: `race.${r}`,
                name: label('race', r, 'Male', locale),
              })),
            )}
            {totalKills > 0 && (
              <Box component="section" aria-label={t('arena.statsKills')}>
                <Typography
                  variant="subtitle1"
                  component="h3"
                  sx={{ fontWeight: 600 }}
                >
                  {t('arena.statsKills')}
                </Typography>
                {kills
                  .sort((a, b) => b.n - a.n)
                  .map((k) => (
                    <Box
                      key={k.cause}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        my: 0.5,
                      }}
                    >
                      <Typography variant="body2">
                        {t(`arena.kill.${k.cause}`)}
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary' }}
                      >
                        {Math.round((100 * k.n) / totalKills)}%
                      </Typography>
                    </Box>
                  ))}
              </Box>
            )}
          </>
        )}
      </AccordionDetails>
    </Accordion>
  );
};

export default StatsPanel;
