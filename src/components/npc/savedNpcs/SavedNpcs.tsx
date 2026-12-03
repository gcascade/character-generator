import { Typography } from '@mui/material';
import CardGrid from '../../common/cardGrid/CardGrid';
import React, { FC } from 'react';
import useNpcs from '../../../hooks/useNpcs';
import { useT } from '../../../i18n';
import NpcCard from '../npcCard/NpcCard';

/** Saved side characters, in the "My collection" tab (spec 010). */
const SavedNpcs: FC = () => {
  const t = useT();
  const { savedNpcs } = useNpcs();

  if (!savedNpcs.length) {
    return (
      <Typography sx={{ textAlign: 'center', mt: 4, color: 'text.secondary' }}>
        {t('npcs.empty')}
      </Typography>
    );
  }

  return (
    <CardGrid label={t('characters.tab.npcs')}>
      {savedNpcs.map((npc) => (
        <NpcCard key={npc.id} npc={npc} to={`/npcs/${npc.id}`} />
      ))}
    </CardGrid>
  );
};

export default SavedNpcs;
