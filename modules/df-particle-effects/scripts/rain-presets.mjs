import {
  EFFECT_RAIN,
  RAIN_DOWNPOUR,
  RAIN_DRIZZLE,
  RAIN_HAIL,
  RAIN_RAIN,
  RAIN_SNOW,
} from "./constants.mjs";
import { clamp } from "./geometry.mjs";

/**
 * Look of each precipitation style.
 *
 * color: default tint. density: share of active drops at Density 100.
 * speed: fall tempo at Speed 100. length: streak length in grid cells (streaks).
 * size: particle half-width in grid cells. splash: ground impact / spray amount.
 * softness: soft flake halo (snow). kind: 0 streaks, 1 hail grains, 2 snow flakes.
 * windBias: extra lean baked into the style (degrees toward the wind side).
 */
export const RAIN_PRESETS = Object.freeze({
  [RAIN_DRIZZLE]: Object.freeze({
    color: "#c5d4de",
    density: 0.28,
    speed: 0.5,
    length: 0.32,
    size: 0.028,
    splash: 0.12,
    softness: 0.05,
    kind: 0,
    windBias: 4,
  }),
  [RAIN_RAIN]: Object.freeze({
    color: "#9eb6c8",
    density: 0.58,
    speed: 0.9,
    length: 0.95,
    size: 0.048,
    splash: 0.35,
    softness: 0.02,
    kind: 0,
    windBias: 8,
  }),
  [RAIN_DOWNPOUR]: Object.freeze({
    color: "#7a94a8",
    density: 0.95,
    speed: 1.4,
    length: 1.85,
    size: 0.065,
    splash: 0.55,
    softness: 0,
    kind: 0,
    windBias: 14,
  }),
  [RAIN_HAIL]: Object.freeze({
    color: "#d4dbe3",
    density: 0.42,
    speed: 1.15,
    length: 0.18,
    size: 0.11,
    splash: 0.7,
    softness: 0.08,
    kind: 1,
    windBias: 6,
  }),
  [RAIN_SNOW]: Object.freeze({
    color: "#eef2f6",
    density: 0.52,
    speed: 0.28,
    length: 0.22,
    size: 0.16,
    splash: 0.04,
    softness: 0.85,
    kind: 2,
    windBias: 18,
  }),
});

/** Dialog order. */
export const RAIN_STYLES = Object.freeze([
  RAIN_DRIZZLE,
  RAIN_RAIN,
  RAIN_DOWNPOUR,
  RAIN_HAIL,
  RAIN_SNOW,
]);

/**
 * @param {object} config from readConfig
 * @returns {{ style: string, color: number[], density: number, speed: number, length: number,
 *   size: number, splash: number, softness: number, kind: number, windX: number, windY: number }}
 */
export function resolveRainLook(config) {
  const style = RAIN_STYLES.includes(config?.rainStyle) ? config.rainStyle : RAIN_RAIN;
  const preset = RAIN_PRESETS[style];
  const densitySlider = clamp(Number(config?.rainDensity ?? 70), 0, 100) / 100;
  const speedSlider = clamp(Number(config?.rainSpeed ?? 55), 0, 100) / 100;
  const windAngle = clamp(Number(config?.rainWind ?? 12), -90, 90) + preset.windBias;
  const windStrength = clamp(Number(config?.rainWindStrength ?? 35), 0, 100) / 100;
  const radians = (windAngle * Math.PI) / 180;
  // Fall direction in world space: +Y is down on the Foundry canvas.
  const lean = Math.tan(radians) * windStrength * 1.35;
  const fallX = lean;
  const fallY = 1;
  const length = Math.hypot(fallX, fallY) || 1;
  const color = config?.rainCustomColor === true ? config.rainColor : preset.color;
  return {
    style,
    color: hexToRgb(color, preset.color),
    density: clamp(preset.density * densitySlider, 0, 1.2),
    speed: clamp(preset.speed * (0.12 + 0.88 * speedSlider), 0.02, 2.5),
    length: preset.length,
    size: preset.size,
    splash: preset.splash,
    softness: preset.softness,
    kind: preset.kind,
    windX: fallX / length,
    windY: fallY / length,
  };
}

/** Rain rebuilds only when the style identity changes enough to swap look classes. Look updates live. */
export function rainLayoutSignature(config) {
  if (config?.effectType !== EFFECT_RAIN) return "";
  return String(config.rainStyle ?? "");
}

function hexToRgb(value, fallback) {
  const text = /^#[0-9a-f]{6}$/i.test(String(value ?? "")) ? String(value) : fallback;
  const number = Number.parseInt(text.slice(1), 16);
  return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255];
}
