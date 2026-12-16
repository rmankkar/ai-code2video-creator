import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Theme, TransitionVariant } from "../../config/themes";

interface TransitionLayerProps {
  theme: Theme;
  local: number;
  sceneIndex: number;
}

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

/** Full-screen tinted flash (current default). */
function flash(theme: Theme, local: number, sceneIndex: number) {
  const opacity =
    sceneIndex > 0 ? interpolate(local, [0, 3, 9], [0.24, 0.08, 0], clamp) : 0;
  return (
    <AbsoluteFill
      style={{
        background: theme.colors.accent,
        opacity,
        pointerEvents: "none",
      }}
    />
  );
}

/** Colored bar wiping in from the left edge. */
function wipe(theme: Theme, local: number, sceneIndex: number) {
  if (sceneIndex === 0) return null;
  const x = interpolate(local, [0, 6, 12], [-100, 100, 100], clamp);
  return (
    <AbsoluteFill
      style={{
        background: theme.colors.accent,
        transform: `translateX(${x}%)`,
        pointerEvents: "none",
      }}
    />
  );
}

/** Chromatic offset layers for a glitch effect. */
function glitch(theme: Theme, local: number, sceneIndex: number) {
  if (sceneIndex === 0) return null;
  const intensity = interpolate(local, [0, 4, 8], [0, 0.12, 0], clamp);
  const shifts = [-4, 0, 4].map((offset, i) => (
    <AbsoluteFill
      key={i}
      style={{
        background: i === 0 ? theme.colors.accent : theme.colors.secondary,
        opacity: intensity * 0.35,
        transform: `translateX(${offset}px) translateY(${offset * 0.5}px)`,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    />
  ));
  return <>{shifts}</>;
}

/** Horizontal shutter lines closing across the frame. */
function shutter(theme: Theme, local: number, sceneIndex: number) {
  if (sceneIndex === 0) return null;
  const close = interpolate(local, [0, 8, 12], [0, 1, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        background: `
          repeating-linear-gradient(
            0deg,
            ${theme.colors.accent},
            ${theme.colors.accent} 4px,
            transparent 4px,
            transparent 8px
          )
        `,
        opacity: close * 0.9,
        transform: `scaleY(${close})`,
        transformOrigin: "center",
        pointerEvents: "none",
      }}
    />
  );
}

/** Rapid zoom-in punch centered on screen. */
function zoomPunch(theme: Theme, local: number, sceneIndex: number) {
  if (sceneIndex === 0) return null;
  const scale = interpolate(local, [0, 5, 10], [0, 2.5, 0], clamp);
  const opacity = interpolate(local, [0, 5, 10], [0, 0.5, 0], clamp);
  return (
    <AbsoluteFill
      style={{
        background: theme.colors.accent,
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: "center",
        pointerEvents: "none",
      }}
    />
  );
}

function variantTransition(
  theme: Theme,
  local: number,
  sceneIndex: number,
  variant: TransitionVariant | undefined,
) {
  switch (variant) {
    case "wipe":
      return wipe(theme, local, sceneIndex);
    case "glitch":
      return glitch(theme, local, sceneIndex);
    case "shutter":
      return shutter(theme, local, sceneIndex);
    case "zoomPunch":
      return zoomPunch(theme, local, sceneIndex);
    default:
      return flash(theme, local, sceneIndex);
  }
}

export const TransitionLayer: React.FC<TransitionLayerProps> = ({
  theme,
  local,
  sceneIndex,
}) => {
  const variant = theme.fx?.transition;
  return variantTransition(theme, local, sceneIndex, variant);
};
