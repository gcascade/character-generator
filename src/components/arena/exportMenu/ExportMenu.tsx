import { Download as ExportIcon } from '@mui/icons-material';
import { Button, Menu, MenuItem } from '@mui/material';
import React, { FC, useContext, useId, useState } from 'react';
import {
  chronicleHtml,
  chronicleOf,
  chronicleText,
} from '../../../content/arenaChronicle';
import { matchSetup } from '../../../content/arena';
import { PortraitContext } from '../../../contexts/PortraitContext';
import { useLocale, useT } from '../../../i18n';
import type { ArenaSetup, Match } from '../../../types/arena';
import { portraitFor } from '../../character/characterImage/CharacterImage';

type ExportMenuProps = {
  setup: ArenaSetup;
  match: Match;
  /** The narrator's voice (maintainer feedback). */
  voice?: string;
};

const download = (name: string, type: string, content: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

/** Downloads the match as an illustrated page (to print as PDF) or as text (maintainer feedback). */
const ExportMenu: FC<ExportMenuProps> = ({ setup, match, voice }) => {
  const t = useT();
  const { locale } = useLocale();
  const portraits = useContext(PortraitContext);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();
  const file = `arena-${setup.seed.replace(/[^\w-]/g, '').slice(0, 24)}`;

  const exportAs = (format: 'page' | 'text') => {
    setAnchor(null);
    const chronicle = chronicleOf(setup, match, locale, voice);
    if (format === 'text') {
      download(`${file}.md`, 'text/markdown', chronicleText(chronicle));
      return;
    }
    const contestants = matchSetup(setup, match).contestants;
    const portrait = (id: string) => {
      const c = contestants.find((x) => x.id === id)?.character;
      if (!c) return undefined;
      const painted = portraits?.get(c.portraitId)?.image;
      if (painted) return painted;
      const path = portraitFor(c.race, c.characterClass, c.gender, c.firstName);
      return path && new URL(path, window.location.href).href;
    };
    download(`${file}.html`, 'text/html', chronicleHtml(chronicle, portrait));
  };

  return (
    <>
      <Button
        startIcon={<ExportIcon />}
        aria-haspopup="menu"
        aria-controls={anchor ? menuId : undefined}
        aria-expanded={anchor ? 'true' : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {t('arena.export')}
      </Button>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
      >
        <MenuItem onClick={() => exportAs('page')}>
          {t('arena.exportPage')}
        </MenuItem>
        <MenuItem onClick={() => exportAs('text')}>
          {t('arena.exportText')}
        </MenuItem>
      </Menu>
    </>
  );
};

export default ExportMenu;
