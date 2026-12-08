import { Box, Tooltip } from '@mui/material';
import React, { FC, useEffect, useId, useRef } from 'react';
import {
  type CampaignMap as Map,
  type Itinerary,
  type MapPlace,
  LABEL_GAP,
  SYMBOL,
  glyphOf,
  labelRect,
  roadPath,
} from '../../../content/campaignMap';
import { placeTitle } from '../../../content/campaignText';
import { useLocale, useT } from '../../../i18n';

type CampaignMapProps = {
  map: Map;
  itinerary: Itinerary;
};

const hidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

/** The places the company has travelled through (spec 019): drawn from the replayed state, never stored. */
const CampaignMap: FC<CampaignMapProps> = ({ map, itinerary }) => {
  const t = useT();
  const { locale } = useLocale();
  const frame = useRef<HTMLDivElement>(null);
  const halo = `map-halo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const byKey = new globalThis.Map(map.places.map((p) => [p.key, p]));
  const current = map.places.find((p) => p.current);
  const { x, y, width, height } = map.box;

  // Bring the current place into view inside the frame (never scrolls the page).
  useEffect(() => {
    const el = frame.current;
    if (!el || !current) return;
    el.scrollLeft = current.x - x - el.clientWidth / 2;
    el.scrollTop = current.y - y - el.clientHeight / 2;
  }, [current, x, y]);

  const kindOf = (p: { place: MapPlace['place']; size?: MapPlace['size'] }) =>
    p.size ? t(`campaign.size.${p.size}`) : t(`place.${p.place.kind}`);
  const hintOf = (p: MapPlace) =>
    [
      `${placeTitle(p.place, locale)} (${kindOf(p)})`,
      t('campaign.map.reached', { arc: p.arc + 1 }),
      ...(p.current
        ? [t(map.ended ? 'campaign.map.ended' : 'campaign.map.here')]
        : []),
    ].join(' · ');
  const older = (arc: number) => arc < map.arc;

  return (
    <Box>
      <Box
        ref={frame}
        data-testid="campaign-map"
        sx={(theme) => ({
          overflow: 'auto',
          maxHeight: 440,
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          bgcolor: 'background.paper',
          backgroundImage: `url(${import.meta.env.BASE_URL}images/map/parchment.webp)`,
          backgroundSize: '512px',
          // Dark mode: the parchment under a veil of the paper colour (theme token).
          ...theme.applyStyles('dark', {
            backgroundImage: `linear-gradient(color-mix(in srgb, var(--mui-palette-background-paper) 82%, transparent), color-mix(in srgb, var(--mui-palette-background-paper) 82%, transparent)), url(${import.meta.env.BASE_URL}images/map/parchment.webp)`,
          }),
        })}
      >
        <Box
          component="svg"
          role="img"
          aria-label={t('campaign.map.label')}
          viewBox={`${x} ${y} ${width} ${height}`}
          width={width}
          height={height}
          sx={{ display: 'block', mx: 'auto' }}
        >
          {/* Roads fade out under icons and labels (a soft mask, no colour needed). */}
          <defs>
            <filter id={`${halo}-blur`}>
              <feGaussianBlur stdDeviation={5} />
            </filter>
            <mask
              id={halo}
              maskUnits="userSpaceOnUse"
              x={x}
              y={y}
              width={width}
              height={height}
            >
              <rect x={x} y={y} width={width} height={height} fill="white" />
              <g fill="black" filter={`url(#${halo}-blur)`}>
                {map.places.map((p) => {
                  const label = labelRect(p.place, p.x, p.y);
                  return (
                    <React.Fragment key={p.key}>
                      <circle cx={p.x} cy={p.y} r={SYMBOL * 0.42} />
                      <rect
                        x={p.x - label.width * 0.42}
                        y={label.y + 2}
                        width={label.width * 0.84}
                        height={label.height - 2}
                        rx={6}
                      />
                    </React.Fragment>
                  );
                })}
              </g>
            </mask>
          </defs>
          <Box
            component="g"
            mask={`url(#${halo})`}
            sx={{ color: 'text.secondary' }}
          >
            {map.roads.map((r) => (
              <path
                key={`${r.from}|${r.to}`}
                data-kind={r.kind}
                d={roadPath(
                  byKey.get(r.from)!,
                  byKey.get(r.to)!,
                  r.bend,
                  SYMBOL * 0.25,
                )}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray={r.kind === 'arc' ? '2 6' : undefined}
                opacity={older(r.arc) ? 0.5 : 1}
              />
            ))}
          </Box>
          {map.places.map((p) => (
            <Tooltip key={p.key} title={hintOf(p)} enterTouchDelay={0} arrow>
              <Box
                component="g"
                tabIndex={0}
                aria-label={hintOf(p)}
                aria-current={p.current ? 'location' : undefined}
                transform={`translate(${p.x} ${p.y})`}
                opacity={older(p.last) && !p.current ? 0.6 : 1}
                sx={{
                  color: p.current ? 'primary.main' : 'text.primary',
                  cursor: 'default',
                  outline: 'none',
                  '&:focus-visible image': {
                    filter: 'drop-shadow(0 0 3px currentColor)',
                  },
                }}
              >
                {p.current && (
                  <circle
                    r={SYMBOL / 2 + 2}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                  />
                )}
                <image
                  href={`${import.meta.env.BASE_URL}images/map/${p.icon}.webp`}
                  x={-SYMBOL / 2}
                  y={-SYMBOL / 2}
                  width={SYMBOL}
                  height={SYMBOL}
                  data-glyph={glyphOf(p)}
                  aria-hidden
                />
                <Box
                  component="text"
                  y={SYMBOL / 2 + LABEL_GAP + 12}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={p.current ? 700 : 400}
                  sx={{
                    fill: 'currentColor',
                    paintOrder: 'stroke',
                    stroke: 'var(--mui-palette-background-paper)',
                    strokeWidth: 3,
                    strokeLinejoin: 'round',
                  }}
                >
                  {placeTitle(p.place, locale)}
                </Box>
              </Box>
            </Tooltip>
          ))}
        </Box>
      </Box>
      <Box sx={hidden}>
        <p>{t('campaign.map.itinerary')}</p>
        {itinerary.map((group) => (
          <section key={group.arc}>
            <p>{t('campaign.map.arc', { arc: group.arc + 1 })}</p>
            <ol>
              {group.places.map((stop, i) => (
                <li key={i}>
                  {placeTitle(stop.place, locale)} ({kindOf(stop)})
                  {stop.known && ` (${t('campaign.map.again')})`}
                </li>
              ))}
            </ol>
          </section>
        ))}
        {current && (
          <p>
            {t(map.ended ? 'campaign.map.endedAt' : 'campaign.map.hereAt', {
              place: placeTitle(current.place, locale),
            })}
          </p>
        )}
      </Box>
    </Box>
  );
};

export default CampaignMap;
