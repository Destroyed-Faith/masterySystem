import { clamp } from "./geometry.mjs";
import { resolveRainLook } from "./rain-presets.mjs";
import { createRainSurface } from "./rain-surface-shader.mjs";
import { RegionShaderEffect } from "./region-effect.mjs";

/** Falling precipitation (drizzle, rain, downpour, hail, snow) clipped to a region. */
export class RainEffect extends RegionShaderEffect {
  /**
   * @param {object} options see RegionShaderEffect, plus:
   * @param {{ width: number, height: number, values: Float32Array, maxDistance: number }} options.depth
   */
  constructor(options) {
    super(options, (PIXI) => createRainSurface(PIXI, options.bounds, options.depth), "rain");
    this.tick(0);
  }

  tick(time) {
    if (!this.surface) return;
    const look = resolveRainLook(this.config);
    this.surface.update({
      ...this.regionState(),
      time,
      opacity: clamp(Number(this.config.opacity) || 0, 0, 1),
      look,
    });
  }
}
