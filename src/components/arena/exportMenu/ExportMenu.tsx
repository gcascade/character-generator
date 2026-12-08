import React, { FC } from 'react';
import {
  chronicleHtml,
  chronicleOf,
  chronicleText,
} from '../../../content/arenaChronicle';
import { matchSetup } from '../../../content/arena';
import { useLocale, useT } from '../../../i18n';
import type { ArenaSetup, Match } from '../../../types/arena';
import CommonExportMenu from '../../common/exportMenu/ExportMenu';

type ExportMenuProps = {
  setup: ArenaSetup;
  match: Match;
  /** The narrator's voice (maintainer feedback). */
  voice?: string;
};

/** Downloads the match as an illustrated page (to print as PDF) or as text (maintainer feedback). */
const ExportMenu: FC<ExportMenuProps> = ({ setup, match, voice }) => {
  const t = useT();
  const { locale } = useLocale();
  const chronicle = () => chronicleOf(setup, match, locale, voice);
  return (
    <CommonExportMenu
      labels={{
        button: t('arena.export'),
        page: t('arena.exportPage'),
        text: t('arena.exportText'),
      }}
      file={`arena-${setup.seed.replace(/[^\w-]/g, '').slice(0, 24)}`}
      text={() => chronicleText(chronicle())}
      page={(portrait) => {
        const contestants = matchSetup(setup, match).contestants;
        return chronicleHtml(chronicle(), (id) => {
          const c = contestants.find((x) => x.id === id)?.character;
          return c && portrait(c);
        });
      }}
    />
  );
};

export default ExportMenu;
