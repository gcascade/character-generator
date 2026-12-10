import {
  AutoStories as TaleIcon,
  Groups as CompanyIcon,
  Map as MapIcon,
  MenuBook as JournalIcon,
} from '@mui/icons-material';
import { Box, ButtonBase, Typography } from '@mui/material';
import React, { FC } from 'react';
import type { Tab } from '../../../hooks/usePanels';
import { useT } from '../../../i18n';

/** The tab bar's height, padded under the page so the cards are never covered. */
export const TAB_BAR_HEIGHT = 60;

const TABS: { tab: Tab; icon: typeof TaleIcon }[] = [
  { tab: 'tale', icon: TaleIcon },
  { tab: 'journal', icon: JournalIcon },
  { tab: 'company', icon: CompanyIcon },
  { tab: 'map', icon: MapIcon },
];

type TabBarProps = {
  tab: Tab;
  onTab: (tab: Tab) => void;
  /** Tabs with something new since they were last opened (a red dot). */
  news?: Partial<Record<Tab, boolean>>;
};

/** Spec 020 stage 6, phone only: Tale, Journal, Company and Map, fixed at the bottom. */
const TabBar: FC<TabBarProps> = ({ tab, onTab, news = {} }) => {
  const t = useT();
  return (
    <Box
      component="nav"
      aria-label={t('campaign.tab.label')}
      sx={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        height: TAB_BAR_HEIGHT,
        zIndex: (theme) => theme.zIndex.appBar,
        bgcolor: 'campaign.bar',
        color: 'campaign.onBar',
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        boxShadow: 4,
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      {TABS.map(({ tab: id, icon: Icon }) => {
        const active = id === tab;
        const fresh = !!news[id] && !active;
        return (
          <ButtonBase
            key={id}
            onClick={() => onTab(id)}
            aria-current={active ? 'page' : undefined}
            aria-label={
              fresh
                ? `${t(`campaign.tab.${id}`)} — ${t('campaign.tab.news')}`
                : t(`campaign.tab.${id}`)
            }
            sx={{
              display: 'grid',
              justifyItems: 'center',
              alignContent: 'center',
              gap: 0.25,
              color: 'inherit',
              opacity: active ? 1 : 0.75,
              borderTop: 3,
              borderColor: active ? 'secondary.main' : 'transparent',
            }}
          >
            <Box sx={{ position: 'relative', display: 'flex' }}>
              <Icon fontSize="small" aria-hidden />
              {fresh && (
                <Box
                  data-news
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    top: -3,
                    right: -7,
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    bgcolor: 'error.main',
                  }}
                />
              )}
            </Box>
            <Typography component="span" variant="caption" aria-hidden>
              {t(`campaign.tab.${id}`)}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
};

export default TabBar;
