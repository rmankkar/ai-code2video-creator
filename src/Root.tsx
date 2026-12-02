
import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import { Short } from "./Short";
import { sampleScript } from "./data/sampleScript";
import type { VideoScript, AudioManifest } from "./types/script";

// Type for generated composition config (JSON import)
interface GeneratedConfig {
  scriptPath: string;
  script: VideoScript;
  video: {
    durationInFrames: number;
    fps: number;
    width: number;
    height: number;
  };
  audioManifest?: AudioManifest;
}

// Default configuration used when no generated config exists.
// This lets Remotion Studio launch immediately without running `generate:all`.
// The file is created by `npm run generate:all` and mirrored to src/generated/
// by refreshRenderInputs() in src/lib/output.ts.
const defaultConfig: GeneratedConfig = {
  scriptPath: "./generated/script",
  script: sampleScript,
  video: {
    durationInFrames: sampleScript.durationFrames,
    fps: sampleScript.fps,
    width: sampleScript.width,
    height: sampleScript.height,
  },
  audioManifest: undefined,
};

// Attempt to load the generated config at module load time.
// require() is used instead of a static import so the bundler doesn't
// statically resolve 'fs' (a Node.js builtin unavailable in browser bundles).
let config: GeneratedConfig = defaultConfig;
try {
  if (typeof require === "function") {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const fs = require("fs");
    const configPath = "src/generated/composition-config.json";
    if (fs.existsSync(configPath)) {
      config = JSON.parse(fs.readFileSync(configPath, "utf-8")) as GeneratedConfig;
    }
  }
} catch {
  // File missing, unreadable, malformed JSON, or fs unavailable — use defaultConfig.
}

interface CompositionProps {
  script?: VideoScript;
  scriptPath?: string;
  audioManifest?: AudioManifest;
  [key: string]: unknown;
}

// Default props from generated config
const defaultProps: CompositionProps = {
  script: config.script,
  scriptPath: config.scriptPath,
  audioManifest: config.audioManifest,
};

// Calculate metadata from generated config
// Use audio manifest total duration for video length (so audio plays fully)
const calculateMetadata: CalculateMetadataFunction<CompositionProps> = () => {
  const video = config.video ?? {
    durationInFrames: sampleScript.durationFrames,
    fps: sampleScript.fps,
    width: sampleScript.width,
    height: sampleScript.height,
  };

  // Override duration from audio manifest if available
  let durationInFrames = video.durationInFrames;
  if (config.audioManifest?.totalDurationMs) {
    const fps = video.fps;
    durationInFrames = Math.ceil(config.audioManifest.totalDurationMs / 1000 * fps);
  }

  return {
    durationInFrames,
    fps: video.fps,
    width: video.width,
    height: video.height,
  } as const;
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PixelPulseShort"
      component={Short}
      durationInFrames={sampleScript.durationFrames}
      fps={sampleScript.fps}
      width={sampleScript.width}
      height={sampleScript.height}
      calculateMetadata={calculateMetadata}
      defaultProps={defaultProps}
    />
  );
};
