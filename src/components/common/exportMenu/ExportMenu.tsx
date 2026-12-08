import { Download as ExportIcon } from '@mui/icons-material';
import { Button, Menu, MenuItem } from '@mui/material';
import React, { FC, useContext, useId, useState } from 'react';
import { PortraitContext } from '../../../contexts/PortraitContext';
import type { Character } from '../../../types/character';
import { portraitFor } from '../../character/characterImage/CharacterImage';

export type PortraitUrl = (character: Character) => string | undefined;

type ExportMenuProps = {
  /** The button and the two choices. */
  labels: { button: string; page: string; text: string };
  /** File name without extension. */
  file: string;
  /** Markdown text. */
  text: () => string;
  /** A standalone HTML page; `portrait` gives a character's image as a data or absolute URL. */
  page: (portrait: PortraitUrl) => string;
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

/** Downloads a chronicle as an illustrated page (to print as PDF) or as text (arena, campaign). */
const ExportMenu: FC<ExportMenuProps> = ({ labels, file, text, page }) => {
  const portraits = useContext(PortraitContext);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const menuId = useId();

  const portrait: PortraitUrl = (c) => {
    const painted = portraits?.get(c.portraitId)?.image;
    if (painted) return painted;
    const path = portraitFor(c.race, c.characterClass, c.gender, c.firstName);
    return path && new URL(path, window.location.href).href;
  };

  const exportAs = (format: 'page' | 'text') => {
    setAnchor(null);
    if (format === 'text') download(`${file}.md`, 'text/markdown', text());
    else download(`${file}.html`, 'text/html', page(portrait));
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
        {labels.button}
      </Button>
      <Menu
        id={menuId}
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
      >
        <MenuItem onClick={() => exportAs('page')}>{labels.page}</MenuItem>
        <MenuItem onClick={() => exportAs('text')}>{labels.text}</MenuItem>
      </Menu>
    </>
  );
};

export default ExportMenu;
