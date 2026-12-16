import React from "react";
import { interpolate } from "remotion";
import type { Theme, HeroVariant } from "../../config/themes";

interface HeroGraphicProps {
  theme: Theme;
  frame: number;
  pulse: number;
}

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

function diamond(theme: Theme) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        border: `1px solid ${theme.colors.accent}`,
        borderRadius: 42,
        transform: "rotate(45deg)",
      }}
    />
  );
}

/** Nested squares suggesting a 3D cube. */
function cube(theme: Theme, frame: number) {
  const rotate = `rotate(${frame * 0.15}deg)`;
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: `1px solid ${theme.colors.accent}`,
          transform: `rotate(45deg) ${rotate}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 20,
          border: `1px solid ${theme.colors.secondary}`,
          transform: `rotate(45deg) ${rotate}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 40,
          background: theme.accentGradient,
          transform: `rotate(45deg) ${rotate}`,
        }}
      />
    </>
  );
}

/** Concentric circles with a rotating radar sweep line. */
function radar(theme: Theme, frame: number) {
  const sweep = interpolate(frame, [0, 600], [0, 360], clamp);
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 10,
          border: `1px solid ${theme.colors.accent}`,
          borderRadius: "50%",
          opacity: 0.5,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 30,
          border: `1px solid ${theme.colors.secondary}`,
          borderRadius: "50%",
          opacity: 0.35,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: `linear-gradient(${sweep}deg, transparent 49%, ${theme.colors.accent} 49%, ${theme.colors.accent} 51%, transparent 51%)`,
          opacity: 0.6,
        }}
      />
    </>
  );
}

/** Hexagonal ring using clip-path. */
function hexRing(theme: Theme) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 12,
        border: `1px solid ${theme.colors.accent}`,
        clipPath:
          "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)",
        opacity: 0.7,
      }}
    />
  );
}

/** Radiating burst rays. */
function burst(theme: Theme, frame: number) {
  const rays = Array.from({ length: 10 }, (_, i) => {
    const angle = i * 36;
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          inset: 44,
          width: "2px",
          height: "100%",
          background: theme.accentGradient,
          transformOrigin: "center",
          transform: `rotate(${angle + frame * 0.05}deg)`,
          opacity: 0.5 + Math.sin(frame / 10 + i) * 0.3,
        }}
      />
    );
  });
  return <>{rays}</>;
}

function variantHero(
  theme: Theme,
  frame: number,
  variant: HeroVariant | undefined,
) {
  switch (variant) {
    case "cube":
      return cube(theme, frame);
    case "radar":
      return radar(theme, frame);
    case "hexRing":
      return hexRing(theme);
    case "burst":
      return burst(theme, frame);
    default:
      return diamond(theme);
  }
}

export const HeroGraphic: React.FC<HeroGraphicProps> = ({
  theme,
  frame,
  pulse,
}) => {
  const variant = theme.fx?.hero;
  return (
    <div
      style={{
        position: "absolute",
        right: 60,
        top: 300,
        width: 180,
        height: 180,
        transform: `rotate(${frame * 0.25}deg) scale(${pulse})`,
        opacity: 0.6,
      }}
    >
      {variantHero(theme, frame, variant)}
    </div>
  );
};
