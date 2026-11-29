import { EmojiEvents as TrophyIcon } from '@mui/icons-material';
import {
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import React, { FC } from 'react';
import type { Standing } from '../../../content/arena';
import { useT } from '../../../i18n';
import type { ArenaSetup } from '../../../types/arena';

type TournamentStandingsProps = {
  setup: ArenaSetup;
  standings: Standing[];
  /** Matches played so far, and in all. */
  played: number;
  total: number;
};

/** The tournament table after each match, and its champion at the end (spec 016). */
const TournamentStandings: FC<TournamentStandingsProps> = ({
  setup,
  standings,
  played,
  total,
}) => {
  const t = useT();
  const nameOf = (id: string) => {
    const c = setup.contestants.find((x) => x.id === id)!.character;
    return `${c.firstName} ${c.lastName}`.trim();
  };
  const over = played >= total;
  return (
    <Card component="section" aria-label={t('arena.standings')}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="h5" component="h2">
          {t('arena.standings')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('arena.standingsAfter', { played, total })}
        </Typography>
        {over && standings[0] && (
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <TrophyIcon sx={{ color: 'text.secondary' }} />
            <Typography variant="h6" component="p">
              {t('arena.tournamentChampion', { name: nameOf(standings[0].id) })}
            </Typography>
          </Box>
        )}
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>{t('arena.contestant')}</TableCell>
                <TableCell align="right">{t('arena.wins')}</TableCell>
                <TableCell align="right">{t('arena.defeats')}</TableCell>
                <TableCell align="right">{t('arena.points')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {standings.map((row, index) => (
                <TableRow key={row.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>{nameOf(row.id)}</TableCell>
                  <TableCell align="right">{row.wins}</TableCell>
                  <TableCell align="right">{row.defeats}</TableCell>
                  <TableCell align="right">
                    <strong>{row.points}</strong>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('arena.pointsRule')}
        </Typography>
      </CardContent>
    </Card>
  );
};

export default TournamentStandings;
