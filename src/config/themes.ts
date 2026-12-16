/**
 * Theme configuration for Shorts video rendering.
 *
 * Each theme drives colors, background CSS, and graphic styles for Short.tsx
 * and DynamicElements.tsx. All text label placements, sizes, springs, and timing
 * remain identical across themes — only background, colors, and graphics change.
 */

export interface ThemeColors {
  bg: string;
  accent: string;       // primary neon/highlight color
  secondary: string;    // secondary accent color
  white: string;
  muted: string;
}

export interface Theme {
  id: string;
  name: string;
  colors: ThemeColors;
  /** CSS background string for the full-frame AbsoluteFill */
  backgroundCSS: string;
  /** CSS background-image for the technical grid overlay */
  gridCSS: string;
  /** Base color for floating particles */
  particlesColor: string;
  /** Gradient string for accent underlines/brand bars */
  accentGradient: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 1 — PixelPulse (existing dark-tech, migrated from VIDEO_CONFIG.colors)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const PIXELPULSE_COLORS: ThemeColors = {
  bg: '#070816',
  accent: '#9B7BFF',
  secondary: '#5CEBFF',
  white: '#F7F7FF',
  muted: '#A6A9C5',
};

const PIXELPULSE: Theme = {
  id: 'pixelpulse',
  name: 'PixelPulse',
  colors: PIXELPULSE_COLORS,
  backgroundCSS: `
    radial-gradient(
      ellipse at ${25}% ${25}%,
      rgba(112, 65, 255, 0.24),
      transparent 48%
    ),
    radial-gradient(
      ellipse at ${80}% ${65}%,
      rgba(0, 205, 255, 0.15),
      transparent 42%
    )
  `,
  gridCSS: `
    linear-gradient(rgba(166,169,197,0.28) 1px, transparent 1px),
    linear-gradient(90deg, rgba(166,169,197,0.28) 1px, transparent 1px)
  `,
  particlesColor: PIXELPULSE_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${PIXELPULSE_COLORS.accent}, ${PIXELPULSE_COLORS.secondary})`,
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 2 — Neon Noir (completely different look)
// High-contrast black with magenta/cyan neon glow, scanlines, minimal grid
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const NEON_NOIR_COLORS: ThemeColors = {
  bg: '#050505',
  accent: '#ff00ff',
  secondary: '#00ffff',
  white: '#ffffff',
  muted: '#888888',
};

const NEON_NOIR: Theme = {
  id: 'neon-noir',
  name: 'Neon Noir',
  colors: NEON_NOIR_COLORS,
  backgroundCSS: `
    linear-gradient(180deg, #050505 0%, #0a0a0a 100%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(255, 0, 255, 0.03) 2px,
      rgba(255, 0, 255, 0.03) 4px
    )
  `,
  gridCSS: `
    linear-gradient(rgba(255, 0, 255, 0.1) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)
  `,
  particlesColor: NEON_NOIR_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${NEON_NOIR_COLORS.accent}, ${NEON_NOIR_COLORS.secondary})`,
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Registry
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const THEMES: Record<string, Theme> = {
  pixelpulse: PIXELPULSE,
  'neon-noir': NEON_NOIR,
};

export const DEFAULT_THEME_ID = 'pixelpulse';

export function getTheme(themeId?: string): Theme {
  if (!themeId) return THEMES[DEFAULT_THEME_ID];
  const theme = THEMES[themeId];
  return theme ?? THEMES[DEFAULT_THEME_ID];
}
