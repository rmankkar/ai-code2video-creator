import React from "react";
import { AbsoluteFill, random } from "remotion";
import type { Theme, OverlayVariant } from "../../config/themes";

interface OverlayLayerProps {
  theme: Theme;
  frame: number;
}

const COUNT = 120;
const grainDots = Array.from({ length: COUNT }, (_, i) => {
  const seed = i * 53 + 7;
  return {
    x: random(seed) * 100,
    y: random(seed + 1) * 100,
    size: 0.5 + random(seed + 2) * 1.5,
    opacity: 0.03 + random(seed + 3) * 0.06,
  };
});

function scanlines(theme: Theme) {
  return (
    <AbsoluteFill
      style={{
        background: `
          repeating-linear-gradient(
            0deg,
            transparent,
            transparent 3px,
            rgba(0, 0, 0, 0.04) 3px,
            rgba(0, 0, 0, 0.04) 4px
          )
        `,
        pointerEvents: "none",
      }}
    />
  );
}

/** Soft darkened edges for readability. */
function vignette(theme: Theme) {
  const color = theme.colors.bg;
  return (
    <AbsoluteFill
      style={{
        background: `
          radial-gradient(circle at center, transparent 40%, ${color} 90%)
        `,
        pointerEvents: "none",
      }}
    />
  );
}

/** Fine noise grain. */
function grain() {
  return (
    <>
      {grainDots.map((d, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: `${d.x}%`,
            top: `${d.y}%`,
            width: `${d.size}px`,
            height: `${d.size}px`,
            background: "#000",
            opacity: d.opacity,
            pointerEvents: "none",
          }}
        />
      ))}
    </>
  );
}

/** Corner brackets framing the content area. */
function brackets(theme: Theme) {
  const accent = theme.colors.accent;
  const side = 40;
  const thick = 3;
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 60,
          width: side,
          height: thick,
          background: accent,
          opacity: 0.5,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 60,
          left: 60,
          width: thick,
          height: side,
          background: accent,
          opacity: 0.5,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 60,
          right: 60,
          width: side,
          height: thick,
          background: accent,
          opacity: 0.5,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 60,
          right: 60,
          width: thick,
          height: side,
          background: accent,
          opacity: 0.5,
          pointerEvents: "none",
        }}
      />
    </>
  );
}

function variantOverlay(theme: Theme, variant: OverlayVariant | undefined) {
  switch (variant) {
    case "scanlines":
      return scanlines(theme);
    case "vignette":
      return vignette(theme);
    case "grain":
      return grain();
    case "brackets":
      return brackets(theme);
    default:
      return null;
  }
}

export const OverlayLayer: React.FC<OverlayLayerProps> = ({ theme, frame }) => {
  const variant = theme.fx?.overlays;
  return variantOverlay(theme, variant);
};
