import React from "react";
import { interpolate, random } from "remotion";
import type { Theme, ParticleVariant } from "../../config/themes";

interface ParticleLayerProps {
  theme: Theme;
  frame: number;
}

const COUNT = 24;

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

// Deterministic, seed-based particle data (never Math.random()).
const particles = Array.from({ length: COUNT }, (_, i) => {
  const seed = i * 97 + 1;
  return {
    x: random(seed) * 100,
    y: random(seed + 1) * 100,
    size: 2 + random(seed + 2) * 4,
    speed: 0.2 + random(seed + 3) * 0.2,
  };
});

function baseStyle(i: number, p: (typeof particles)[number], theme: Theme) {
  const isSecondary = i % 3 === 0;
  const color = isSecondary ? theme.colors.secondary : theme.colors.accent;
  return { color, isSecondary } as const;
}

function opacityPulse(frame: number, i: number): number {
  return 0.25 + Math.abs(Math.sin(frame / 22 + i)) * 0.55;
}

function twinkle(frame: number, i: number): number {
  return interpolate(
    frame,
    [0, 16, 32, 48, 64],
    [0.2, 0.9, 0.3, 0.9, 0.2],
    clamp,
  );
}

function orbs(
  i: number,
  p: (typeof particles)[number],
  frame: number,
  theme: Theme,
): React.CSSProperties {
  const { color } = baseStyle(i, p, theme);
  return {
    position: "absolute" as const,
    left: `${p.x}%`,
    top: `${(((p.y - frame * p.speed * 0.08) % 100) + 100) % 100}%`,
    width: `${p.size}px`,
    height: `${p.size}px`,
    borderRadius: "50%" as const,
    background: color,
    opacity: opacityPulse(frame, i),
    boxShadow: `0 0 12px ${color}`,
  };
}

function stars(
  i: number,
  p: (typeof particles)[number],
  frame: number,
  theme: Theme,
): React.CSSProperties {
  const { color } = baseStyle(i, p, theme);
  return {
    position: "absolute" as const,
    left: `${p.x}%`,
    top: `${p.y}%`,
    width: `${2 + random(i * 11 + 2) * 2}px`,
    height: `${2 + random(i * 11 + 2) * 2}px`,
    borderRadius: "50%" as const,
    background: color,
    opacity: twinkle(frame, i),
    boxShadow: `0 0 8px ${color}`,
  };
}

function rain(
  i: number,
  p: (typeof particles)[number],
  frame: number,
  theme: Theme,
): React.CSSProperties {
  const { color } = baseStyle(i, p, theme);
  return {
    position: "absolute" as const,
    left: `${p.x}%`,
    top: `${((frame * (0.15 + p.speed)) % 120) - 20}%`,
    width: "1px",
    height: `${14 + random(i * 13 + 4) * 12}px`,
    background: color,
    opacity: 0.35 + random(i * 17 + 5) * 0.3,
    boxShadow: `0 0 6px ${color}`,
  };
}

function sparks(
  i: number,
  p: (typeof particles)[number],
  frame: number,
  theme: Theme,
): React.CSSProperties {
  const { color } = baseStyle(i, p, theme);
  return {
    position: "absolute" as const,
    left: `${p.x}%`,
    top: `${(((p.y - frame * p.speed * 0.12) % 100) + 100) % 100}%`,
    width: `${3 + random(i * 19 + 6) * 4}px`,
    height: "2px",
    background: color,
    opacity: 0.4 + random(i * 23 + 7) * 0.4,
    boxShadow: `0 0 8px ${color}`,
  };
}

function bubbles(
  i: number,
  p: (typeof particles)[number],
  frame: number,
  theme: Theme,
): React.CSSProperties {
  const { color } = baseStyle(i, p, theme);
  const top = `${(((p.y - frame * p.speed * 0.05) % 100) + 100) % 100}%`;
  const size = 10 + random(i * 29 + 8) * 14;
  return {
    position: "absolute" as const,
    left: `${p.x}%`,
    top,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "50%" as const,
    background: color,
    opacity: 0.08 + random(i * 31 + 9) * 0.12,
    boxShadow: `0 0 14px ${color}`,
  };
}

function variantParticle(
  i: number,
  p: (typeof particles)[number],
  frame: number,
  theme: Theme,
  variant: ParticleVariant | undefined,
): React.CSSProperties {
  switch (variant) {
    case "stars":
      return stars(i, p, frame, theme);
    case "rain":
      return rain(i, p, frame, theme);
    case "sparks":
      return sparks(i, p, frame, theme);
    case "bubbles":
      return bubbles(i, p, frame, theme);
    case "none":
      return { display: "none" };
    default:
      return orbs(i, p, frame, theme);
  }
}

export const ParticleLayer: React.FC<ParticleLayerProps> = ({
  theme,
  frame,
}) => {
  const variant = theme.fx?.particles;
  return (
    <>
      {particles.map((p, i) => (
        <div key={i} style={variantParticle(i, p, frame, theme, variant)} />
      ))}
    </>
  );
};
