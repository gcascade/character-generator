import {
  Visibility as RevealIcon,
  VisibilityOff as HideIcon,
} from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';
import React, { FC, useState } from 'react';
import { DEPTH_PARTS, type DepthPart } from '../../../content/depth';
import { type MessageKey, useT } from '../../../i18n';
import RerollButton from '../../common/buttons/RerollButton';

type CharacterDepthProps = {
  depth: Record<DepthPart, string>;
  /** Changes with the secret: a new secret starts hidden (FR-010). */
  secretKey: string;
  /** One dice per part when given (FR-006). */
  onReroll?: (part: DepthPart) => void;
  disabled?: boolean;
  /** The heading level that fits the page. */
  headingLevel?: 'h2' | 'h3';
};

const labelSx = {
  fontSize: '0.8rem',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'text.secondary',
} as const;

/** Trait, weakness and secret, the secret hidden until revealed (spec 017). */
const CharacterDepth: FC<CharacterDepthProps> = ({
  depth,
  secretKey,
  onReroll,
  disabled,
  headingLevel = 'h2',
}) => {
  const t = useT();
  // The key the secret was revealed for: another secret is hidden again.
  const [revealed, setRevealed] = useState<string>();
  const shown = revealed === secretKey;
  return (
    <Box component="section" aria-labelledby="depth-title">
      <Typography
        id="depth-title"
        variant="h6"
        component={headingLevel}
        sx={{ mb: 1 }}
      >
        {t('depth.title')}
      </Typography>
      <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.5 }}>
        {DEPTH_PARTS.map((part) => (
          <Box key={part}>
            <Box
              component="dt"
              sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              <Typography component="span" sx={labelSx}>
                {t(`depth.${part}` as MessageKey)}
              </Typography>
              {onReroll && (
                <RerollButton
                  tooltip={t(`reroll.${part}` as MessageKey)}
                  onButtonClick={() => onReroll(part)}
                  disabled={disabled}
                />
              )}
            </Box>
            <Box component="dd" sx={{ m: 0 }}>
              {part === 'secret' && !shown ? (
                <Button
                  size="small"
                  startIcon={<RevealIcon />}
                  onClick={() => setRevealed(secretKey)}
                >
                  {t('depth.reveal')}
                </Button>
              ) : (
                <>
                  <Typography variant="story" sx={{ lineHeight: 1.6 }}>
                    {depth[part]}
                  </Typography>
                  {part === 'secret' && (
                    <Button
                      size="small"
                      startIcon={<HideIcon />}
                      onClick={() => setRevealed(undefined)}
                    >
                      {t('depth.hide')}
                    </Button>
                  )}
                </>
              )}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

export default CharacterDepth;
