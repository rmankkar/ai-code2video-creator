import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Theme, GridVariant } from "../../config/themes";

interface GridLayerProps {
  theme: Theme;
  frame: number;
}

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

function flatGrid(theme: Theme, frame: number) {
  return (
    <AbsoluteFill
      style={{
        opacity: 0.13,
        backgroundImage: theme.gridCSS,
        backgroundSize: "58px 58px",
        transform: `translateY(${(frame * 0.25) % 58}px)`,
      }}
    />
  );
}

/** Converging perspective grid using a skewed gradient. */
function perspectiveGrid(theme: Theme, frame: number) {
  const color = theme.colors.muted;
  return (
    <AbsoluteFill
      style={{
        opacity: interpolate(frame, [0, 600], [0.1, 0.18], clamp),
        background: `
          linear-gradient(to bottom, transparent 49%, ${color} 49%, ${color} 51%, transparent 51%),
          linear-gradient(to right, transparent 49%, ${color} 49%, ${color} 51%, transparent 51%)
        `,
        backgroundSize: "100% 120px, 120px 100%",
        transform: "skewY(-12deg) scale(1.4)",
        transformOrigin: "center",
      }}
    />
  );
}

/** Dot grid pattern. */
function dotsGrid(theme: Theme) {
  const color = theme.colors.muted;
  return (
    <AbsoluteFill
      style={{
        opacity: 0.1,
        background: `radial-gradient(circle, ${color} 1px, transparent 1px)`,
        backgroundSize: "32px 32px",
      }}
    />
  );
}

function variantGrid(
  theme: Theme,
  variant: GridVariant | undefined,
  frame: number,
) {
  switch (variant) {
    case "flat":
      return flatGrid(theme, frame);
    case "perspective":
      return perspectiveGrid(theme, frame);
    case "dots":
      return dotsGrid(theme);
    case "none":
      return null;
    default:
      return flatGrid(theme, frame);
  }
}

export const GridLayer: React.FC<GridLayerProps> = ({ theme, frame }) => {
  const variant = theme.fx?.grid;
  return variantGrid(theme, variant, frame);
};
