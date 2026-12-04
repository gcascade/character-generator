import {
  Casino as DrawIcon,
  Delete as RemoveIcon,
  PlayArrow as StartIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import {
  Autocomplete,
  Box,
  Button,
  MenuItem,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import React, { FC, useContext, useState } from 'react';
import { label } from '../../../content/labels';
import { composeParty, drawMember } from '../../../content/party';
import { DataContext } from '../../../contexts/DataContext';
import useParty from '../../../hooks/useParty';
import { useLocale, useT } from '../../../i18n';
import { MAX_COMPANY } from '../../../types/campaign';
import type { Character } from '../../../types/character';
import PortraitStack from '../../arena/portraitStack/PortraitStack';
import PartyBalance from '../../party/partyBalance/PartyBalance';

type PartyComposerProps = {
  /** Sets out with the chosen members (1–6). */
  onStart: (characters: Character[], partyId?: string) => void;
};

type Slot = Character | undefined;

const fullName = (c: Character) => `${c.firstName} ${c.lastName}`.trim();

/** Six places filled from My collection or drawn at random (spec 018 US1b). */
const PartyComposer: FC<PartyComposerProps> = ({ onStart }) => {
  const t = useT();
  const { locale } = useLocale();
  const saved = useContext(DataContext)?.characters ?? [];
  const { savedParties, saveComposedParty } = useParty();
  const [slots, setSlots] = useState<Slot[]>(() =>
    Array.from({ length: MAX_COMPANY }, () => undefined),
  );
  const [partyId, setPartyId] = useState<string>();
  const [status, setStatus] = useState('');

  const members = slots.filter((c): c is Character => !!c);
  const placed = new Set(members.map((c) => c.id).filter(Boolean));
  const others = (index: number) =>
    slots.filter((c, i): c is Character => !!c && i !== index);

  const setSlot = (index: number, character: Slot) => {
    setStatus('');
    setSlots((list) => list.map((c, i) => (i === index ? character : c)));
  };

  const fill = () => {
    setStatus('');
    setSlots((list) => {
      const next = [...list];
      next.forEach((c, i) => {
        if (!c) next[i] = drawMember(next.filter((x): x is Character => !!x));
      });
      return next;
    });
  };

  const load = (id: string) => {
    const party = savedParties.find((p) => p.id === id);
    if (!party) return;
    setPartyId(party.id);
    setStatus('');
    setSlots(
      Array.from(
        { length: MAX_COMPANY },
        (_, i) => party.members[i]?.character,
      ),
    );
  };

  const save = () => {
    const existing = savedParties.find((p) => p.id === partyId);
    const party = composeParty(members, existing?.alignmentMode);
    const kept = existing
      ? { ...party, id: existing.id, content: existing.content }
      : party;
    saveComposedParty(kept);
    setPartyId(kept.id);
    setStatus(t('composer.saved'));
  };

  return (
    <Box
      component="section"
      aria-labelledby="composer-title"
      sx={{ display: 'grid', gap: 2 }}
    >
      <Typography id="composer-title" variant="h5" component="h2">
        {t('composer.title')}
      </Typography>
      <Box
        sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}
      >
        <Button
          variant="outlined"
          startIcon={<DrawIcon />}
          onClick={fill}
          disabled={members.length === MAX_COMPANY}
        >
          {t('composer.fill')}
        </Button>
        <TextField
          select
          size="small"
          label={t('composer.load')}
          value=""
          onChange={(event) => load(event.target.value)}
          sx={{ minWidth: 200 }}
          disabled={!savedParties.length}
          helperText={savedParties.length ? undefined : t('composer.noParty')}
        >
          {savedParties.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {p.text?.name ??
                p.members.map((m) => m.character.firstName).join(', ')}
            </MenuItem>
          ))}
        </TextField>
        <Button
          variant="outlined"
          startIcon={<SaveIcon />}
          onClick={save}
          disabled={members.length < 2}
        >
          {t('composer.save')}
        </Button>
      </Box>
      <Typography
        role="status"
        variant="body2"
        color="text.secondary"
        sx={{ minHeight: '1.5em' }}
      >
        {status || (members.length === 1 ? t('composer.needTwo') : '')}
      </Typography>
      <Box
        component="ol"
        sx={{
          listStyle: 'none',
          p: 0,
          m: 0,
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: {
            xs: '1fr',
            md: 'repeat(2, minmax(0, 1fr))',
            xl: 'repeat(3, minmax(0, 1fr))',
          },
        }}
      >
        {slots.map((character, index) => (
          <Paper
            component="li"
            key={index}
            variant="outlined"
            aria-label={t('composer.place', { n: index + 1 })}
            sx={{ p: 1.5, display: 'grid', gap: 1 }}
          >
            {character ? (
              <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                <PortraitStack characters={[character]} size={48} />
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }} noWrap>
                    {fullName(character)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {label('race', character.race, character.gender, locale)},{' '}
                    {label(
                      'class',
                      character.characterClass,
                      character.gender,
                      locale,
                    )}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  onClick={() => setSlot(index, drawMember(others(index)))}
                  aria-label={`${t('composer.replace')} ${character.firstName}`}
                >
                  {t('composer.replace')}
                </Button>
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<RemoveIcon />}
                  onClick={() => setSlot(index, undefined)}
                  aria-label={`${t('composer.remove')} ${character.firstName}`}
                >
                  {t('composer.remove')}
                </Button>
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <Autocomplete
                  size="small"
                  sx={{ flexGrow: 1, minWidth: 180 }}
                  options={saved.filter((c) => !placed.has(c.id))}
                  getOptionLabel={fullName}
                  noOptionsText={t('composer.noSaved')}
                  onChange={(_, value) => value && setSlot(index, value)}
                  value={null}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={`${t('composer.pick')} (${index + 1})`}
                    />
                  )}
                />
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<DrawIcon />}
                  onClick={() => setSlot(index, drawMember(others(index)))}
                  aria-label={`${t('composer.draw')} (${index + 1})`}
                >
                  {t('composer.draw')}
                </Button>
              </Box>
            )}
          </Paper>
        ))}
      </Box>
      {members.length > 0 && (
        <PartyBalance
          party={{
            members: members.map((character, i) => ({
              id: `${i}`,
              character,
              locked: false,
            })),
          }}
        />
      )}
      <Box>
        <Button
          variant="contained"
          size="large"
          startIcon={<StartIcon />}
          disabled={!members.length}
          onClick={() => onStart(members, partyId)}
        >
          {t('composer.start')}
        </Button>
        {!members.length && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t('composer.needOne')}
          </Typography>
        )}
      </Box>
    </Box>
  );
};

export default PartyComposer;
