import { interpolate } from "remotion";

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

export type EntranceVariant = "fade" | "slide" | "zoom";
export type TextFxVariant =
  | "none"
  | "accentShine"
  | "glowPulse"
  | "rgbSplitOnEnter";

/** Entrance style for a text block based on variant and local frame progress (0..1). */
export function entrance(
  variant: EntranceVariant,
  progress: number,
): React.CSSProperties {
  const opacity = interpolate(progress, [0, 1], [0, 1], clamp);
  switch (variant) {
    case "slide":
      return {
        opacity,
        transform: `translateY(${interpolate(progress, [0, 1], [40, 0], clamp)}px)`,
      };
    case "zoom":
      return {
        opacity,
        transform: `scale(${interpolate(progress, [0, 1], [0.9, 1], clamp)})`,
      };
    default:
      return { opacity };
  }
}

/** Pulsing text-shadow glow. */
export function glowPulse(frame: number, color: string): React.CSSProperties {
  const pulse = 1 + Math.sin(frame / 10) * 0.4;
  return {
    textShadow: `0 0 ${10 + pulse * 8}px ${color}, 0 0 ${20 + pulse * 12}px ${color}80`,
  };
}

/** Moving accent shine across gradient text (needs background-clip text). */
export function accentShine(frame: number): React.CSSProperties {
  const x = interpolate(frame, [0, 200], [-100, 200], clamp);
  return {
    background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.35) 50%, transparent 100%)`,
    backgroundSize: "200% 100%",
    backgroundPosition: `${x}% 0`,
  };
}

/** Chromatic split on enter (subtle, returns three offset text-shadows). */
export function rgbSplitOnEnter(progress: number): React.CSSProperties {
  const offset = interpolate(progress, [0, 1], [4, 0], clamp);
  return {
    textShadow: `
      ${-offset}px 0 0 #ff00ff,
      ${offset}px 0 0 #00ffff,
      0 0 0 #ffffff
    `.trim(),
  };
}
