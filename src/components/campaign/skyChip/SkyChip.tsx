import {
  AcUnit as SnowIcon,
  Cloud as FogIcon,
  Grain as RainIcon,
  NightsStay as NightIcon,
  Thunderstorm as StormIcon,
  WbSunny as DayIcon,
  WbTwilight as TwilightIcon,
} from '@mui/icons-material';
import React, { FC } from 'react';
import { skyWords } from '../../../content/campaignSky';
import { useLocale, useT } from '../../../i18n';
import type { Sky, TimeOfDay, Weather } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

const TIME_ICONS: Record<TimeOfDay, typeof DayIcon> = {
  dawn: TwilightIcon,
  day: DayIcon,
  dusk: TwilightIcon,
  night: NightIcon,
};

const WEATHER_ICONS: Partial<Record<Weather, typeof DayIcon>> = {
  rain: RainIcon,
  fog: FogIcon,
  storm: StormIcon,
  snow: SnowIcon,
};

/** The scene's time of day and weather (spec 020 stage 3), in words: no number, no odds. */
const SkyChip: FC<{ sky: Sky }> = ({ sky }) => {
  const t = useT();
  const { locale } = useLocale();
  const words = skyWords(sky, locale);
  const Icon = WEATHER_ICONS[sky.weather] ?? TIME_ICONS[sky.time];
  const clear = sky.weather === 'clear';
  return (
    <HintChip
      icon={<Icon fontSize="small" />}
      variant="outlined"
      label={
        clear
          ? words.time
          : t('campaign.sky.label', {
              time: words.time,
              weather: words.weather.toLowerCase(),
            })
      }
      hint={[
        t(`campaign.sky.hint.${sky.time}`),
        ...(clear ? [] : [t(`campaign.sky.hint.${sky.weather}`)]),
      ].join(' ')}
    />
  );
};

export default SkyChip;
