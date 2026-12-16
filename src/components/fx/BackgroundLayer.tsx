import React from "react";
import { AbsoluteFill } from "remotion";
import type { Theme, BackgroundVariant } from "../../config/themes";

interface BackgroundLayerProps {
  theme: Theme;
}

/** Overlapping radial-gradient mesh used by the "mesh" background variant. */
function meshOverlay() {
  return (
    <AbsoluteFill
      style={{
        background: `
          radial-gradient(circle at 20% 30%, rgba(112, 65, 255, 0.15), transparent 40%),
          radial-gradient(circle at 80% 70%, rgba(0, 205, 255, 0.12), transparent 40%),
          radial-gradient(circle at 40% 80%, rgba(255, 0, 255, 0.10), transparent 45%)
        `,
        pointerEvents: "none",
      }}
    />
  );
}

/** Subtle cyan grid reinforcement used by the "synthwave" background variant. */
function synthwaveOverlay() {
  return (
    <AbsoluteFill
      style={{
        background: `
          linear-gradient(rgba(0, 255, 255, 0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0, 255, 255, 0.05) 1px, transparent 1px)
        `,
        backgroundSize: "64px 64px",
        pointerEvents: "none",
      }}
    />
  );
}

/** Blueprint-style white corner brackets used by the "blueprint" background variant. */
function blueprintOverlay() {
  return (
    <AbsoluteFill
      style={{
        background: `
          linear-gradient(#3b82f6 1px, transparent 1px),
          linear-gradient(90deg, #3b82f6 1px, transparent 1px),
          linear-gradient(to bottom, #3b82f6 1px, transparent 1px),
          linear-gradient(90deg, to bottom, #3b82f6 1px, transparent 1px)
        `,
        backgroundSize: "120px 120px",
        opacity: 0.35,
        pointerEvents: "none",
      }}
    />
  );
}

/** Aurora-style softly shifting radial glows used by the "aurora" background variant. */
function auroraOverlay() {
  return (
    <AbsoluteFill
      style={{
        background: `
          radial-gradient(circle at 25% 25%, rgba(0, 212, 255, 0.14), transparent 45%),
          radial-gradient(circle at 75% 75%, rgba(124, 58, 237, 0.12), transparent 45%),
          radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.08), transparent 50%)
        `,
        pointerEvents: "none",
      }}
    />
  );
}

/** Halftone dot screen used by the "halftone" background variant. */
function halftoneOverlay() {
  return (
    <AbsoluteFill
      style={{
        background: `
          radial-gradient(circle, rgba(0, 0, 0, 0.06) 1px, transparent 1px)
        `,
        backgroundSize: "10px 10px",
        pointerEvents: "none",
      }}
    />
  );
}

function variantOverlay(variant: BackgroundVariant | undefined) {
  switch (variant) {
    case "mesh":
      return meshOverlay();
    case "synthwave":
      return synthwaveOverlay();
    case "blueprint":
      return blueprintOverlay();
    case "matrix":
      return meshOverlay();
    case "aurora":
      return auroraOverlay();
    case "halftone":
      return halftoneOverlay();
    default:
      return null;
  }
}

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ theme }) => {
  const variant = theme.fx?.background;
  return (
    <AbsoluteFill style={{ background: theme.backgroundCSS }}>
      {variantOverlay(variant)}
    </AbsoluteFill>
  );
};
