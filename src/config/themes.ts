/**
 * Theme configuration for Shorts video rendering.
 *
 * Each theme drives colors, background CSS, and graphic styles for Short.tsx
 * and DynamicElements.tsx. All text label placements, sizes, springs, and timing
 * remain identical across themes — only background, colors, and graphics change.
 */

export interface ThemeColors {
  bg: string;
  accent: string; // primary neon/highlight color
  secondary: string; // secondary accent color
  white: string;
  muted: string;
}

/** Decorative background variant rendered by BackgroundLayer */
export type BackgroundVariant =
  | "mesh"
  | "synthwave"
  | "blueprint"
  | "matrix"
  | "aurora"
  | "halftone"
  | "none";
/** Technical grid variant rendered by GridLayer */
export type GridVariant = "flat" | "perspective" | "dots" | "none";
/** Floating particle variant rendered by ParticleLayer */
export type ParticleVariant =
  | "orbs"
  | "stars"
  | "rain"
  | "sparks"
  | "bubbles"
  | "none";
/** Central rotating hero graphic variant rendered by HeroGraphic */
export type HeroVariant =
  | "diamond"
  | "cube"
  | "radar"
  | "hexRing"
  | "burst"
  | "none";
/** Scene transition variant rendered by TransitionLayer */
export type TransitionVariant =
  | "flash"
  | "wipe"
  | "glitch"
  | "shutter"
  | "zoomPunch";
/** Progress bar variant rendered by ProgressBar */
export type ProgressVariant = "line" | "segmented" | "glow";
/** Low-contrast decorative overlay variant rendered behind text */
export type OverlayVariant =
  | "scanlines"
  | "vignette"
  | "grain"
  | "brackets"
  | "none";
/** Text entrance effect variant */
export type EntranceVariant = "fade" | "slide" | "zoom";
/** Camera movement variant */
export type CameraVariant = "static" | "slowZoom";
/** Text effect variant */
export type TextFxVariant =
  | "none"
  | "accentShine"
  | "glowPulse"
  | "rgbSplitOnEnter";

export interface ThemeFx {
  /** Glow color for boxShadow effects (logo, underline, etc.) */
  glowColor?: string;
  /** Decorative background variant */
  background?: BackgroundVariant;
  /** Technical grid variant */
  grid?: GridVariant;
  /** Floating particle variant */
  particles?: ParticleVariant;
  /** Central rotating hero graphic variant */
  hero?: HeroVariant;
  /** Scene transition variant */
  transition?: TransitionVariant;
  /** Progress bar variant */
  progress?: ProgressVariant;
  /** Low-contrast overlay variant rendered behind text */
  overlays?: OverlayVariant;
  /** Text entrance effect variant */
  entrance?: EntranceVariant;
  /** Camera movement variant */
  camera?: CameraVariant;
  /** Text effect variant */
  textFx?: TextFxVariant;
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
  /** Optional decorative FX overrides */
  fx?: ThemeFx;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 1 — PixelPulse (existing dark-tech, migrated from VIDEO_CONFIG.colors)
// Kept pixel-identical to the current look.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const PIXELPULSE_COLORS: ThemeColors = {
  bg: "#070816",
  accent: "#9B7BFF",
  secondary: "#5CEBFF",
  white: "#F7F7FF",
  muted: "#A6A9C5",
};

const PIXELPULSE: Theme = {
  id: "pixelpulse",
  name: "PixelPulse",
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
  fx: {
    glowColor: "rgba(155,123,255,0.35)",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 2 — Neon Noir (completely different look)
// High-contrast black with magenta/cyan neon glow, scanlines, minimal grid
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const NEON_NOIR_COLORS: ThemeColors = {
  bg: "#050505",
  accent: "#ff00ff",
  secondary: "#00ffff",
  white: "#ffffff",
  muted: "#888888",
};

const NEON_NOIR: Theme = {
  id: "neon-noir",
  name: "Neon Noir",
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
  fx: {
    glowColor: "rgba(255,0,255,0.35)",
    grid: "dots",
    overlays: "scanlines",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 3 — Synthwave
// Retro 80s aesthetic: pink/cyan gradient sky, perspective grid, retro sun
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const SYNTHWAVE_COLORS: ThemeColors = {
  bg: "#0b0d17",
  accent: "#ff00ff",
  secondary: "#00ffff",
  white: "#ffffff",
  muted: "#a0a0c0",
};

const SYNTHWAVE: Theme = {
  id: "synthwave",
  name: "Synthwave",
  colors: SYNTHWAVE_COLORS,
  backgroundCSS: `
    linear-gradient(135deg, #0b0d17 0%, #1a1a2e 45%, #3a0ca3 100%),
    radial-gradient(circle at 20% 20%, rgba(255, 0, 255, 0.18), transparent 45%),
    radial-gradient(circle at 80% 80%, rgba(0, 255, 255, 0.12), transparent 40%)
  `,
  gridCSS: `
    linear-gradient(rgba(0, 255, 255, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 255, 255, 0.06) 1px, transparent 1px)
  `,
  particlesColor: SYNTHWAVE_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${SYNTHWAVE_COLORS.accent}, ${SYNTHWAVE_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(255,0,255,0.35)",
    background: "synthwave",
    grid: "perspective",
    particles: "orbs",
    hero: "diamond",
    overlays: "scanlines",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 4 — Glitch Matrix
// Dark terminal aesthetic with green matrix glow, glitch transitions, rain particles
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const GLITCH_MATRIX_COLORS: ThemeColors = {
  bg: "#050505",
  accent: "#00ff00",
  secondary: "#00aa00",
  white: "#ffffff",
  muted: "#444444",
};

const GLITCH_MATRIX: Theme = {
  id: "glitch-matrix",
  name: "Glitch Matrix",
  colors: GLITCH_MATRIX_COLORS,
  backgroundCSS: `
    linear-gradient(180deg, #050505 0%, #0a0a0a 100%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 3px,
      rgba(0, 255, 0, 0.02) 3px,
      rgba(0, 255, 0, 0.02) 4px
    )
  `,
  gridCSS: `
    linear-gradient(rgba(0, 255, 0, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0, 255, 0, 0.05) 1px, transparent 1px)
  `,
  particlesColor: GLITCH_MATRIX_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${GLITCH_MATRIX_COLORS.accent}, ${GLITCH_MATRIX_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(0,255,0,0.35)",
    background: "matrix",
    grid: "dots",
    particles: "rain",
    hero: "cube",
    transition: "glitch",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 5 — Aurora Glass
// Glassmorphism aesthetic with aurora northern-lights background, soft bubbles
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const AURORA_GLASS_COLORS: ThemeColors = {
  bg: "#0f172a",
  accent: "#00d4ff",
  secondary: "#7c3aed",
  white: "#f8fafc",
  muted: "#94a3b8",
};

const AURORA_GLASS: Theme = {
  id: "aurora-glass",
  name: "Aurora Glass",
  colors: AURORA_GLASS_COLORS,
  backgroundCSS: `
    radial-gradient(circle at 30% 20%, rgba(0, 212, 255, 0.18), transparent 45%),
    radial-gradient(circle at 70% 70%, rgba(124, 58, 237, 0.16), transparent 45%),
    linear-gradient(135deg, #0f172a 0%, #1e293b 100%)
  `,
  gridCSS: `
    linear-gradient(rgba(148,163,184,0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148,163,184,0.04) 1px, transparent 1px)
  `,
  particlesColor: AURORA_GLASS_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${AURORA_GLASS_COLORS.accent}, ${AURORA_GLASS_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(0,212,255,0.3)",
    background: "aurora",
    grid: "none",
    particles: "bubbles",
    hero: "hexRing",
    overlays: "vignette",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 6 — Blueprint
// Technical blueprint aesthetic: dark blue base, flat white grid, clean lines
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const BLUEPRINT_COLORS: ThemeColors = {
  bg: "#1e3a5f",
  accent: "#3b82f6",
  secondary: "#93c5fd",
  white: "#f0f9ff",
  muted: "#bfdbfe",
};

const BLUEPRINT: Theme = {
  id: "blueprint",
  name: "Blueprint",
  colors: BLUEPRINT_COLORS,
  backgroundCSS: `
    linear-gradient(160deg, #1e3a5f 0%, #2c5282 100%),
    radial-gradient(circle at 50% 50%, rgba(59, 130, 246, 0.12), transparent 55%)
  `,
  gridCSS: `
    linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)
  `,
  particlesColor: BLUEPRINT_COLORS.secondary,
  accentGradient: `linear-gradient(100deg, ${BLUEPRINT_COLORS.accent}, ${BLUEPRINT_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(59,130,246,0.35)",
    background: "blueprint",
    grid: "flat",
    particles: "none",
    hero: "radar",
    overlays: "brackets",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 7 — Cyber HUD
// Cockpit/HUD aesthetic with cyan accents, corner brackets, perspective grid
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const CYBER_HUD_COLORS: ThemeColors = {
  bg: "#020617",
  accent: "#22d3ee",
  secondary: "#f472b6",
  white: "#ffffff",
  muted: "#64748b",
};

const CYBER_HUD: Theme = {
  id: "cyber-hud",
  name: "Cyber HUD",
  colors: CYBER_HUD_COLORS,
  backgroundCSS: `
    linear-gradient(180deg, #020617 0%, #071123 100%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(34, 211, 238, 0.02) 2px,
      rgba(34, 211, 238, 0.02) 4px
    )
  `,
  gridCSS: `
    linear-gradient(rgba(34, 211, 238, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(244, 114, 182, 0.05) 1px, transparent 1px)
  `,
  particlesColor: CYBER_HUD_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${CYBER_HUD_COLORS.accent}, ${CYBER_HUD_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(34,211,238,0.35)",
    grid: "perspective",
    particles: "sparks",
    hero: "burst",
    overlays: "brackets",
    transition: "shutter",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 8 — Pop Burst
// High-energy pop-art aesthetic with halftone background and spark particles
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const POP_BURST_COLORS: ThemeColors = {
  bg: "#0f0f0f",
  accent: "#ff006e",
  secondary: "#fb5607",
  white: "#ffffff",
  muted: "#888888",
};

const POP_BURST: Theme = {
  id: "pop-burst",
  name: "Pop Burst",
  colors: POP_BURST_COLORS,
  backgroundCSS: `
    radial-gradient(circle at 50% 50%, rgba(255, 0, 110, 0.10), transparent 55%),
    linear-gradient(135deg, #0f0f0f 0%, #1a1a1a 100%)
  `,
  gridCSS: `
    linear-gradient(rgba(255, 0, 110, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(251, 86, 7, 0.05) 1px, transparent 1px)
  `,
  particlesColor: POP_BURST_COLORS.secondary,
  accentGradient: `linear-gradient(100deg, ${POP_BURST_COLORS.accent}, ${POP_BURST_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(251,86,7,0.35)",
    background: "halftone",
    grid: "dots",
    particles: "sparks",
    hero: "burst",
    overlays: "grain",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme 9 — Paper Minimal
// Minimal paper aesthetic: cream background, no decorative noise, high readability
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const PAPER_MINIMAL_COLORS: ThemeColors = {
  bg: "#fafaf9",
  accent: "#111827",
  secondary: "#6b7280",
  white: "#544a4a",
  muted: "#4b5563",
};

const PAPER_MINIMAL: Theme = {
  id: "paper-minimal",
  name: "Paper Minimal",
  colors: PAPER_MINIMAL_COLORS,
  backgroundCSS: `
    linear-gradient(180deg, #fafaf9 0%, #f5f5f4 100%)
  `,
  gridCSS: `
    linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,0,0,0.03) 1px, transparent 1px)
  `,
  particlesColor: PAPER_MINIMAL_COLORS.accent,
  accentGradient: `linear-gradient(100deg, ${PAPER_MINIMAL_COLORS.accent}, ${PAPER_MINIMAL_COLORS.secondary})`,
  fx: {
    glowColor: "rgba(0,0,0,0.15)",
    background: "none",
    grid: "none",
    particles: "none",
    hero: "none",
    overlays: "none",
    entrance: "fade",
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Registry
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const THEMES: Record<string, Theme> = {
  pixelpulse: PIXELPULSE,
  "neon-noir": NEON_NOIR,
  synthwave: SYNTHWAVE,
  "glitch-matrix": GLITCH_MATRIX,
  "aurora-glass": AURORA_GLASS,
  blueprint: BLUEPRINT,
  "cyber-hud": CYBER_HUD,
  "pop-burst": POP_BURST,
  "paper-minimal": PAPER_MINIMAL,
};

export const DEFAULT_THEME_ID = "pixelpulse";

export function getTheme(themeId?: string): Theme {
  if (!themeId) return THEMES[DEFAULT_THEME_ID];
  const theme = THEMES[themeId];
  return theme ?? THEMES[DEFAULT_THEME_ID];
}
