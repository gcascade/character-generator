import {
  Box,
  Container,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { useContext } from 'react';
import { useLocation, useNavigate } from 'react-router';
import CharacterSummary from '../../components/character/characterSummary/CharacterSummary';
import CardGrid from '../../components/common/cardGrid/CardGrid';
import PageTitle from '../../components/common/pageTitle/PageTitle';
import SavedParties from '../../components/party/savedParties/SavedParties';
import SavedNpcs from '../../components/npc/savedNpcs/SavedNpcs';

import { DataContext } from '../../contexts/DataContext';
import { useT } from '../../i18n';

const Characters = () => {
  const context = useContext(DataContext);
  const t = useT();

  if (!context) {
    throw new Error('Characters must be used within a DataProvider');
  }

  const { characters } = context;

  const theme = useTheme();
  const isPhone = useMediaQuery(theme.breakpoints.down('sm'));

  // The tab lives in this history entry, so coming back restores it (spec 006).
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state ?? {}) as {
    tab?: 'characters' | 'parties' | 'npcs';
  };
  const tab = state.tab ?? 'characters';
  const setTab = (next: 'characters' | 'parties' | 'npcs') =>
    navigate('.', { replace: true, state: { ...state, tab: next } });

  const children = characters.map((character, index) => (
    <CharacterSummary
      key={character.id ?? index}
      character={character}
      to={`/characters/${character.id}`}
    />
  ));

  return (
    <Container maxWidth={false} disableGutters>
      <Box sx={{ minHeight: '95vh', padding: { xs: 0.5, sm: 2 } }}>
        <PageTitle>{t('page.characters')}</PageTitle>
        <Tabs
          value={tab}
          onChange={(_, next) => setTab(next)}
          // Three tabs do not fit side by side on a phone: they share the width and wrap.
          variant={isPhone ? 'fullWidth' : 'standard'}
          centered={!isPhone}
          sx={{ mb: 1 }}
        >
          <Tab value="characters" label={t('characters.tab.characters')} />
          <Tab value="parties" label={t('characters.tab.parties')} />
          <Tab value="npcs" label={t('characters.tab.npcs')} />
        </Tabs>
        {tab === 'parties' && <SavedParties />}
        {tab === 'npcs' && <SavedNpcs />}
        {tab === 'characters' &&
          (characters.length > 0 ? (
            <CardGrid label={t('characters.tab.characters')}>
              {children}
            </CardGrid>
          ) : (
            <Typography
              sx={{ textAlign: 'center', mt: 4, color: 'text.secondary' }}
            >
              {t('characters.empty')}
            </Typography>
          ))}
      </Box>
    </Container>
  );
};

export default Characters;
