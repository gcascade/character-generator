import {
  AcUnit as WinterIcon,
  ArrowBack as BackIcon,
  Favorite as ReputationIcon,
  Flag as RetireIcon,
  Groups as CompanyIcon,
  LocalFlorist as SpringIcon,
  Map as MapIcon,
  MenuBook as JournalIcon,
  MoreHoriz as MoreIcon,
  Paid as GoldIcon,
  Park as AutumnIcon,
  Restaurant as RationsIcon,
  Share as ShareIcon,
  Shield as BannerIcon,
  WbSunny as SummerIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Popover,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC, ReactNode, useState } from 'react';
import { seasonOf } from '../../../content/campaign';
import { companyNameOf } from '../../../content/campaignText';
import {
  foodDays,
  reputationWord,
  type News,
} from '../../../content/campaignView';
import { reducedMotion } from '../../../hooks/useTypewriter';
import { useLocale, useT } from '../../../i18n';
import type { Campaign, CampaignState, Season } from '../../../types/campaign';
import { DISPLAY_FONT } from '../../../themes/themes';
import './GameBar.css';

const SEASON_ICONS: Record<Season, typeof GoldIcon> = {
  spring: SpringIcon,
  summer: SummerIcon,
  autumn: AutumnIcon,
  winter: WinterIcon,
};

export type BarPanel = 'journal' | 'map' | 'company';

type GameBarProps = {
  campaign: Campaign;
  state: CampaignState;
  /** The panel open now (its button is highlighted). */
  active?: BarPanel;
  onJournal: VoidFunction;
  onMap: VoidFunction;
  onCompany: VoidFunction;
  onBack: VoidFunction;
  onRename?: (name: string) => void;
  onShare?: VoidFunction;
  onRetire?: VoidFunction;
  /** The narrator's voice and the export menu, shown in "More". */
  narrator?: ReactNode;
  exportMenu?: ReactNode;
  /** What changed with the last choice: the values glow once (stage 6, US9). */
  news?: News;
};

/** The rename dialog: an empty name draws one from the seed again. */
export const RenameDialog: FC<{
  name: string;
  onClose: VoidFunction;
  onSave: (name: string) => void;
}> = ({ name, onClose, onSave }) => {
  const t = useT();
  const [value, setValue] = useState(name);
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: {
          component: 'form',
          onSubmit: (event: React.FormEvent) => {
            event.preventDefault();
            onSave(value);
            onClose();
          },
        },
      }}
    >
      <DialogTitle>{t('campaign.rename.title')}</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          margin="dense"
          label={t('campaign.rename.label')}
          helperText={t('campaign.rename.help')}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          slotProps={{ htmlInput: { maxLength: 60 } }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('campaign.rename.cancel')}</Button>
        <Button type="submit" variant="contained">
          {t('campaign.rename.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

/** One value of the bar: an icon and its words; it glows once when it changes. */
const Stat: FC<{
  icon: typeof GoldIcon;
  label: string;
  changed?: boolean;
  /** Restarts the glow on each choice. */
  at: number;
}> = ({ icon: Icon, label, changed, at }) => {
  const glow = changed && !reducedMotion();
  return (
    <Box
      key={glow ? at : undefined}
      component="li"
      data-changed={changed || undefined}
      className={glow ? 'game-bar-glow' : undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
        whiteSpace: 'nowrap',
      }}
    >
      <Icon fontSize="small" sx={{ opacity: 0.85 }} aria-hidden />
      <Typography component="span" variant="body2" sx={{ color: 'inherit' }}>
        {label}
      </Typography>
    </Box>
  );
};

/** A button of the bar with its key. */
const BarButton: FC<{
  icon: typeof GoldIcon;
  label: string;
  shortcut?: string;
  active?: boolean;
  compact?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ icon: Icon, label, shortcut, active, compact, onClick }) => (
  <ButtonBase
    onClick={onClick}
    aria-label={label}
    aria-keyshortcuts={shortcut}
    aria-pressed={active}
    sx={{
      display: 'grid',
      justifyItems: 'center',
      gap: 0.25,
      px: compact ? 1 : 1.5,
      py: 0.75,
      borderRadius: 1,
      color: 'inherit',
      bgcolor: active
        ? 'color-mix(in srgb, currentColor 14%, transparent)'
        : 'transparent',
      '&:hover': {
        bgcolor: 'color-mix(in srgb, currentColor 10%, transparent)',
      },
    }}
  >
    <Icon fontSize="small" aria-hidden />
    {!compact && (
      <Typography
        component="span"
        aria-hidden
        sx={{
          fontSize: '0.65rem',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          display: 'flex',
          gap: 0.5,
          alignItems: 'center',
        }}
      >
        {label}
        {shortcut && (
          <Box
            component="kbd"
            sx={{
              fontFamily: 'inherit',
              border: 1,
              borderColor: 'currentColor',
              borderRadius: 0.5,
              px: 0.4,
              opacity: 0.7,
              lineHeight: 1.2,
            }}
          >
            {shortcut}
          </Box>
        )}
      </Typography>
    )}
  </ButtonBase>
);

/**
 * Spec 020 stage 6: the game bar. The company's name (click to rename), gold, food in days, reputation in words,
 * the season and day; Journal (J), Map (M), Company (C) and "More" (narrator, share, export, retire, back). On
 * phone it keeps the name, gold and food: the tab bar holds the panels.
 */
const GameBar: FC<GameBarProps> = ({
  campaign,
  state,
  active,
  onJournal,
  onMap,
  onCompany,
  onBack,
  onRename,
  onShare,
  onRetire,
  narrator,
  exportMenu,
  news,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const [more, setMore] = useState<HTMLElement | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [confirmRetire, setConfirmRetire] = useState(false);
  const name = companyNameOf(campaign, locale);
  const days = foodDays(state);
  const season = seasonOf(campaign, state.day);
  const rations =
    days === 0
      ? t('campaign.bar.rations.none')
      : days === 1
        ? t('campaign.bar.rations.one')
        : t('campaign.bar.rations', { days });

  return (
    <Box
      component="header"
      aria-label={t('campaign.bar.label')}
      sx={{
        bgcolor: 'campaign.bar',
        color: 'campaign.onBar',
        borderRadius: { xs: 0, sm: 1 },
        px: { xs: 1, sm: 2 },
        py: 0.5,
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 1, sm: 2 },
        flexWrap: 'wrap',
        boxShadow: 2,
      }}
    >
      <Tooltip title={t('campaign.back')}>
        <ButtonBase
          onClick={onBack}
          aria-label={t('campaign.back')}
          sx={{ borderRadius: 1, p: 0.5, color: 'inherit' }}
        >
          {phone ? (
            <BannerIcon fontSize="small" />
          ) : (
            <BackIcon fontSize="small" />
          )}
        </ButtonBase>
      </Tooltip>
      <Tooltip title={onRename ? t('campaign.rename') : ''}>
        <ButtonBase
          onClick={() => onRename && setRenaming(true)}
          disabled={!onRename}
          aria-label={onRename ? `${name} — ${t('campaign.rename')}` : name}
          sx={{ borderRadius: 1, px: 0.5, color: 'inherit' }}
        >
          <Typography
            component="h2"
            sx={{
              fontFamily: DISPLAY_FONT,
              fontWeight: 700,
              fontSize: { xs: '1rem', sm: '1.25rem' },
              fontVariant: 'small-caps',
              letterSpacing: '0.04em',
              lineHeight: 1.2,
              textAlign: 'left',
            }}
          >
            {name}
          </Typography>
        </ButtonBase>
      </Tooltip>
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'flex',
          gap: { xs: 1.25, sm: 2 },
          alignItems: 'center',
          flexWrap: 'wrap',
          ml: { xs: 'auto', sm: 0 },
        }}
      >
        <Stat
          icon={GoldIcon}
          label={t('campaign.gold', { gold: state.gold })}
          changed={!!news?.gold}
          at={state.index}
        />
        <Stat
          icon={RationsIcon}
          label={rations}
          changed={!!news?.supplies}
          at={state.index}
        />
        {!phone && (
          <>
            <Stat
              icon={ReputationIcon}
              label={t(reputationWord(state.reputation))}
              changed={!!news?.reputation}
              at={state.index}
            />
            <Stat
              icon={SEASON_ICONS[season]}
              label={t('campaign.bar.date', {
                season: t(`season.${season}`),
                day: state.day,
              })}
              at={state.index}
            />
          </>
        )}
      </Box>
      <Box sx={{ flexGrow: 1, display: { xs: 'none', sm: 'block' } }} />
      <Box component="nav" sx={{ display: 'flex', gap: 0.5 }}>
        {!phone && (
          <>
            <BarButton
              icon={JournalIcon}
              label={t('campaign.bar.journal')}
              shortcut="J"
              active={active === 'journal'}
              onClick={onJournal}
            />
            <BarButton
              icon={MapIcon}
              label={t('campaign.bar.map')}
              shortcut="M"
              active={active === 'map'}
              onClick={onMap}
            />
            <BarButton
              icon={CompanyIcon}
              label={t('campaign.bar.company')}
              shortcut="C"
              active={active === 'company'}
              onClick={onCompany}
            />
          </>
        )}
        <BarButton
          icon={MoreIcon}
          label={t('campaign.bar.more')}
          compact={phone}
          onClick={(event) => setMore(event.currentTarget)}
        />
      </Box>
      <Popover
        open={!!more}
        anchorEl={more}
        onClose={() => {
          setMore(null);
          setConfirmRetire(false);
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box
          sx={{
            p: 2,
            display: 'grid',
            gap: 1.5,
            justifyItems: 'start',
            minWidth: 240,
          }}
        >
          {phone && (
            <Typography variant="body2" color="text.secondary">
              {t(reputationWord(state.reputation))} ·{' '}
              {t('campaign.bar.date', {
                season: t(`season.${season}`),
                day: state.day,
              })}
            </Typography>
          )}
          {narrator}
          {onShare && (
            <Button
              startIcon={<ShareIcon />}
              onClick={() => {
                setMore(null);
                onShare();
              }}
            >
              {t('campaign.share.arc')}
            </Button>
          )}
          {exportMenu}
          {onRetire && (
            <Button
              color={confirmRetire ? 'error' : 'inherit'}
              startIcon={<RetireIcon />}
              onClick={() => {
                if (confirmRetire) {
                  setMore(null);
                  onRetire();
                }
                setConfirmRetire(!confirmRetire);
              }}
            >
              {confirmRetire
                ? t('campaign.retireConfirm')
                : t('campaign.retire')}
            </Button>
          )}
          <Button startIcon={<BackIcon />} onClick={onBack}>
            {t('campaign.back')}
          </Button>
        </Box>
      </Popover>
      {onRename && renaming && (
        <RenameDialog
          name={campaign.name}
          onClose={() => setRenaming(false)}
          onSave={onRename}
        />
      )}
    </Box>
  );
};

export default GameBar;
