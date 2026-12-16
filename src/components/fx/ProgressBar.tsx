import React from "react";
import { interpolate, spring } from "remotion";
import type { Theme, ProgressVariant } from "../../config/themes";

interface ProgressBarProps {
  theme: Theme;
  progress: number;
}

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

/** Solid accent-gradient line (current default). */
function line(theme: Theme, progress: number) {
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          height: 3,
          background: "rgba(255,255,255,0.15)",
          borderRadius: 10,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          height: 3,
          width: `${progress}%`,
          background: theme.accentGradient,
          borderRadius: 10,
          boxShadow: `0 0 15px ${theme.colors.secondary}`,
        }}
      />
    </>
  );
}

/** Dashed segmented bar using a moving mask. */
function segmented(theme: Theme, progress: number) {
  const dashOffset = spring({
    frame: progress,
    fps: 30,
    config: { damping: 12, stiffness: 80 },
  });
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          height: 3,
          background: "rgba(255,255,255,0.15)",
          borderRadius: 10,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          height: 3,
          width: `${progress}%`,
          background: theme.accentGradient,
          borderRadius: 10,
          maskImage:
            "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
          maskSize: "200% 100%",
          maskPosition: `${Math.min(100, dashOffset * 100)}% 0`,
          boxShadow: `0 0 15px ${theme.colors.secondary}`,
        }}
      />
    </>
  );
}

/** Thicker glowing bar. */
function glow(theme: Theme, progress: number) {
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          height: 6,
          background: "rgba(255,255,255,0.1)",
          borderRadius: 12,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 60,
          right: 60,
          bottom: 120,
          height: 6,
          width: `${progress}%`,
          background: theme.accentGradient,
          borderRadius: 12,
          boxShadow: `0 0 20px ${theme.colors.secondary}`,
          opacity: interpolate(progress, [0, 100], [0.6, 1], clamp),
        }}
      />
    </>
  );
}

function variantProgress(
  theme: Theme,
  progress: number,
  variant: ProgressVariant | undefined,
) {
  switch (variant) {
    case "segmented":
      return segmented(theme, progress);
    case "glow":
      return glow(theme, progress);
    default:
      return line(theme, progress);
  }
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  theme,
  progress,
}) => {
  const variant = theme.fx?.progress;
  return variantProgress(theme, progress, variant);
};
