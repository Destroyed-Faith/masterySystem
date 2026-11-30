import { LOG_PREFIX } from "./constants.mjs";
import { createRegionMesh } from "./region-mesh.mjs";
import { PLANE_NOISE } from "./shader-noise.mjs";

/**
 * Falling precipitation clipped to a region (PixiJS 7 world-space Mesh).
 *
 * Three depth layers hash into staggered columns. Each cell owns one particle that
 * slides along the wind-leaned fall axis. Kind 0 draws thin streaks (drizzle / rain /
 * downpour), kind 1 opaque hail grains with short impact flashes, kind 2 soft snow
 * flakes with slow tumble. A light splash ring appears near the particle's birth
 * phase for rain and hail. Edge distance fades the field out at the region border.
 * Output is premultiplied. Draws no light.
 */
export const RAIN_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vTextureCoord;
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
uniform float uDensity;
uniform float uSpeed;
uniform float uLength;
uniform float uSize;
uniform float uSplash;
uniform float uSoftness;
uniform float uKind;
uniform vec2 uFall;
uniform float uDepthRange;
uniform float uSeed;
uniform float uCellSize;
uniform vec2 uWorldMin;
uniform vec2 uWorldSize;
uniform sampler2D uDepth;

${PLANE_NOISE}

float layerPrecipitation(vec2 world, float cell, float t, float layerScale, float layerAlpha, float layerPhase) {
  vec2 fall = normalize(uFall + vec2(0.0001, 0.0));
  vec2 across = vec2(-fall.y, fall.x);
  float spacing = max(cell * layerScale, 4.0);
  float along = dot(world, fall) / spacing;
  float side = dot(world, across) / spacing;
  float column = floor(side);
  float h0 = planeHash(vec2(column, layerPhase + uSeed * 41.0));
  float h1 = planeHash(vec2(column + 3.7, layerPhase + uSeed * 17.0));
  if (h0 > clamp(uDensity, 0.0, 1.2) * 0.92) return 0.0;

  float tempo = max(uSpeed, 0.02) * (0.72 + h1 * 0.55);
  float phase = fract(along * (0.55 + h0 * 0.35) - t * tempo + h0 + layerPhase);
  float dropAlong = (floor(along) + phase) * spacing;
  float dropSide = (column + 0.18 + h1 * 0.64) * spacing;
  vec2 drop = fall * dropAlong + across * dropSide;
  vec2 delta = world - drop;
  float alongDelta = dot(delta, fall);
  float sideDelta = abs(dot(delta, across));

  float halfWidth = max(uSize * cell * (0.55 + h1 * 0.7) * layerScale * 0.85, 0.6);
  float body = 0.0;

  if (uKind < 0.5) {
    float streak = max(uLength * cell * (0.7 + h0 * 0.5), halfWidth * 4.0);
    float alongMask = 1.0 - smoothstep(0.0, streak, -alongDelta);
    alongMask *= smoothstep(-streak * 1.15, -streak * 0.15, alongDelta);
    float sideMask = 1.0 - smoothstep(halfWidth * 0.35, halfWidth, sideDelta);
    float tip = exp(-max(-alongDelta, 0.0) / max(streak * 0.35, 1.0));
    body = alongMask * sideMask * mix(0.55, 1.0, tip);
  } else if (uKind < 1.5) {
    float radius = halfWidth * (1.1 + h0 * 0.45);
    float dist = length(delta / max(radius, 0.001));
    body = 1.0 - smoothstep(0.45, 1.05, dist);
    float flash = smoothstep(0.92, 1.0, phase) * uSplash;
    body = max(body, flash * (1.0 - smoothstep(0.0, radius * 2.8, length(delta))));
  } else {
    float radius = halfWidth * (1.2 + h0 * 0.55);
    float wobble = sin(t * (1.2 + h1) + h0 * 6.28318) * radius * 0.35;
    vec2 flakeDelta = delta - across * wobble;
    float dist = length(flakeDelta / max(radius, 0.001));
    float core = 1.0 - smoothstep(0.2, 0.85, dist);
    float halo = (1.0 - smoothstep(0.5, 1.35 + uSoftness, dist)) * (0.35 + uSoftness * 0.45);
    body = max(core, halo);
  }

  float splash = 0.0;
  if (uSplash > 0.02 && uKind < 1.5) {
    float ring = abs(length(delta) - halfWidth * (1.4 + h1));
    float impact = smoothstep(0.02, 0.0, abs(phase - 0.02)) * uSplash;
    splash = (1.0 - smoothstep(0.0, halfWidth * 1.2, ring)) * impact * 0.85;
  }

  return (body + splash) * layerAlpha;
}

void main() {
  vec2 world = uWorldMin + vTextureCoord * max(uWorldSize, vec2(1.0));
  float cell = max(uCellSize, 1.0);
  float t = mod(uTime, 4000.0);

  float near = layerPrecipitation(world, cell, t, 0.85, 1.0, 0.0);
  float mid = layerPrecipitation(world, cell, t * 0.82, 1.35, 0.62, 11.0);
  float far = layerPrecipitation(world, cell, t * 0.64, 2.1, 0.34, 23.0);
  float field = near + mid + far;
  if (field < 0.004) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float inset = texture2D(uDepth, vTextureCoord).r * uDepthRange;
  float edge = smoothstep(0.0, max(cell * 0.35, 1.0), inset);
  float cover = clamp(field, 0.0, 1.75);
  float alpha = clamp(cover * edge * clamp(uOpacity, 0.0, 1.0), 0.0, 1.0);
  float shade = mix(0.82, 1.08, clamp(near / max(cover, 0.001), 0.0, 1.0));
  vec3 tint = uColor * shade;
  if (uKind > 1.5) tint = mix(tint, vec3(1.0), 0.18);
  gl_FragColor = vec4(tint * alpha, alpha);
}
`;

/**
 * @param {object} PIXI
 * @param {{ x: number, y: number, width: number, height: number }} bounds
 * @param {{ width: number, height: number, values: Float32Array, maxDistance: number }} depth
 */
export function createRainSurface(PIXI, bounds, depth) {
  const uniforms = {
    uTime: 0,
    uOpacity: 0.85,
    uColor: new Float32Array([0.66, 0.77, 0.85]),
    uDensity: 0.55,
    uSpeed: 0.9,
    uLength: 0.95,
    uSize: 0.05,
    uSplash: 0.35,
    uSoftness: 0.02,
    uKind: 0,
    uFall: new Float32Array([0, 1]),
    uDepthRange: Math.max(1, Number(depth.maxDistance) || 1),
    uSeed: 0.5,
    uCellSize: 100,
    uWorldMin: new Float32Array([0, 0]),
    uWorldSize: new Float32Array([1, 1]),
  };
  const built = createRegionMesh(PIXI, bounds, depth, RAIN_FRAGMENT, uniforms, "rain");
  if (!built) return null;
  const mesh = built.display;
  console.info(`${LOG_PREFIX} rain shader ready (PixiJS ${PIXI.VERSION} Mesh).`);
  return {
    api: "mesh",
    display: mesh,
    update(state) {
      updateRainUniforms(mesh.shader.uniforms, state);
    },
    destroy: built.destroy,
  };
}

/**
 * @param {object|null|undefined} uniforms
 * @param {{ time: number, opacity: number, look: object, seed: number, cellSize: number,
 *   worldMinX: number, worldMinY: number, worldWidth: number, worldHeight: number }} state
 */
export function updateRainUniforms(uniforms, state) {
  if (!uniforms) return;
  const look = state.look;
  uniforms.uTime = state.time;
  uniforms.uOpacity = state.opacity;
  uniforms.uColor[0] = look.color[0];
  uniforms.uColor[1] = look.color[1];
  uniforms.uColor[2] = look.color[2];
  uniforms.uDensity = look.density;
  uniforms.uSpeed = look.speed;
  uniforms.uLength = look.length;
  uniforms.uSize = look.size;
  uniforms.uSplash = look.splash;
  uniforms.uSoftness = look.softness;
  uniforms.uKind = look.kind;
  uniforms.uFall[0] = look.windX;
  uniforms.uFall[1] = look.windY;
  uniforms.uSeed = state.seed;
  uniforms.uCellSize = state.cellSize;
  uniforms.uWorldMin[0] = state.worldMinX;
  uniforms.uWorldMin[1] = state.worldMinY;
  uniforms.uWorldSize[0] = state.worldWidth;
  uniforms.uWorldSize[1] = state.worldHeight;
}
