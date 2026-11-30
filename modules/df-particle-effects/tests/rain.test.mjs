import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import {
  EFFECT_RAIN,
  RAIN_DEFAULT_COLOR,
  RAIN_DOWNPOUR,
  RAIN_DRIZZLE,
  RAIN_HAIL,
  RAIN_RAIN,
  RAIN_SNOW,
} from "../scripts/constants.mjs";
import { applyFieldVisibility, visibleFields } from "../scripts/field-visibility.mjs";
import { computeEdgeDepth } from "../scripts/ice-depth.mjs";
import { wantedEmberCount, wantedFlameCount } from "../scripts/placement.mjs";
import { readDraft } from "../scripts/preview.mjs";
import { RAIN_PRESETS, RAIN_STYLES, resolveRainLook } from "../scripts/rain-presets.mjs";
import { createRainSurface, RAIN_FRAGMENT } from "../scripts/rain-surface-shader.mjs";
import { readConfig } from "../scripts/renderer.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

test("Rain / Precipitation has the five styles in dialog order", () => {
  assert.deepEqual([...RAIN_STYLES], [RAIN_DRIZZLE, RAIN_RAIN, RAIN_DOWNPOUR, RAIN_HAIL, RAIN_SNOW]);
});

test("rain config has safe defaults and clamps", () => {
  const config = readConfig({ system: { effectType: EFFECT_RAIN } });
  assert.equal(config.effectType, EFFECT_RAIN);
  assert.equal(config.rainStyle, RAIN_RAIN);
  assert.equal(config.rainDensity, 70);
  assert.equal(config.rainSpeed, 55);
  assert.equal(config.rainWind, 12);
  assert.equal(config.rainWindStrength, 35);
  assert.equal(config.rainCustomColor, false);
  assert.equal(config.rainColor, RAIN_DEFAULT_COLOR);

  const odd = readConfig({
    system: {
      rainStyle: "storm",
      rainDensity: 900,
      rainSpeed: -4,
      rainWind: 200,
      rainWindStrength: -1,
      rainCustomColor: "yes",
      rainColor: "blue",
    },
  });
  assert.equal(odd.rainStyle, RAIN_RAIN);
  assert.equal(odd.rainDensity, 100);
  assert.equal(odd.rainSpeed, 0);
  assert.equal(odd.rainWind, 90);
  assert.equal(odd.rainWindStrength, 0);
  assert.equal(odd.rainCustomColor, false);
  assert.equal(odd.rainColor, RAIN_DEFAULT_COLOR);
});

test("the styles keep their character", () => {
  const [drizzle, rain, downpour, hail, snow] = RAIN_STYLES.map((style) => RAIN_PRESETS[style]);
  assert.ok(drizzle.density < rain.density && drizzle.speed < rain.speed && drizzle.length < rain.length);
  assert.ok(downpour.density > rain.density && downpour.length > rain.length && downpour.speed > rain.speed);
  assert.equal(hail.kind, 1);
  assert.ok(hail.size > rain.size && hail.splash > rain.splash);
  assert.equal(snow.kind, 2);
  assert.ok(snow.softness > 0.5 && snow.speed < drizzle.speed && snow.windBias >= rain.windBias);
});

test("sliders scale density and speed; wind leans the fall", () => {
  const base = resolveRainLook(readConfig({ system: { effectType: EFFECT_RAIN, rainStyle: RAIN_RAIN } }));
  assert.ok(Math.abs(base.density - RAIN_PRESETS[RAIN_RAIN].density * 0.7) < 1e-12);
  const dense = resolveRainLook({ rainStyle: RAIN_RAIN, rainDensity: 100, rainSpeed: 100, rainWind: 0, rainWindStrength: 0 });
  assert.equal(dense.density, RAIN_PRESETS[RAIN_RAIN].density);
  assert.ok(dense.speed > base.speed);
  assert.ok(Math.abs(dense.windX) < 0.05 && dense.windY > 0.99);

  const lean = resolveRainLook({ rainStyle: RAIN_RAIN, rainDensity: 70, rainSpeed: 55, rainWind: 45, rainWindStrength: 100 });
  assert.ok(lean.windX > 0.4 && lean.windY > 0.4);

  const left = resolveRainLook({ rainStyle: RAIN_DRIZZLE, rainWind: -40, rainWindStrength: 80 });
  assert.ok(left.windX < 0);
});

test("a custom color replaces the style color", () => {
  const custom = resolveRainLook({ rainStyle: RAIN_SNOW, rainCustomColor: true, rainColor: "#ff0000" });
  assert.deepEqual(custom.color, [1, 0, 0]);
  const off = resolveRainLook({ rainStyle: RAIN_SNOW, rainCustomColor: false, rainColor: "#ff0000" });
  assert.deepEqual(off.color, hexRgb(RAIN_PRESETS[RAIN_SNOW].color));
});

test("rain places no flame sprites and no embers", () => {
  const config = { ...readConfig({ system: { effectType: EFFECT_RAIN, emberAmount: 80 } }), fieldRenderer: "legacy" };
  assert.equal(wantedFlameCount(config, 10000, 100), 0);
  assert.equal(wantedEmberCount(config, 10, 10000, 100), 0);
});

test("the sheet shows the rain fields, and the color only with Custom Color", () => {
  const plain = visibleFields({ effectType: EFFECT_RAIN, rainCustomColor: false });
  for (const name of ["rainStyle", "rainDensity", "rainSpeed", "rainWind", "rainWindStrength", "rainCustomColor", "opacity"]) {
    assert.ok(plain.includes(name), name);
  }
  assert.ok(!plain.includes("rainColor") && !plain.includes("liquidStyle") && !plain.includes("smokeColor"));
  assert.ok(visibleFields({ effectType: EFFECT_RAIN, rainCustomColor: true }).includes("rainColor"));
  assert.ok(!visibleFields({ effectType: "smoke" }).includes("rainStyle"));

  const dom = new JSDOM(`<form>
    <div class="form-group"><select name="system.effectType"><option value="${EFFECT_RAIN}" selected></option></select></div>
    <div class="form-group"><input type="checkbox" name="system.rainCustomColor"></div>
    <div class="form-group"><input name="system.rainColor" value="#ff0000"></div>
    <div class="form-group"><input name="system.rainDensity" value="70"></div>
  </form>`);
  const form = dom.window.document.querySelector("form");
  const row = (name) => form.querySelector(`[name="system.${name}"]`).closest(".form-group").style.display;
  applyFieldVisibility(form);
  assert.equal(row("rainColor"), "none");
  assert.equal(row("rainDensity"), "");
  form.querySelector('[name="system.rainCustomColor"]').checked = true;
  applyFieldVisibility(form);
  assert.equal(row("rainColor"), "");
});

test("the behavior form draft carries the rain fields", () => {
  const values = {
    "system.effectType": { value: EFFECT_RAIN },
    "system.rainStyle": { value: RAIN_HAIL },
    "system.rainDensity": { value: "88" },
    "system.rainSpeed": { value: "40" },
    "system.rainWind": { value: "-20" },
    "system.rainWindStrength": { value: "60" },
    "system.rainCustomColor": { value: "on", checked: true },
    "system.rainColor": { value: "#abcdef" },
  };
  const form = {
    querySelector(selector) {
      const name = /name="([^"]+)"/.exec(selector)?.[1];
      return values[name] ?? null;
    },
  };
  const draft = readDraft(form).system;
  assert.equal(draft.rainStyle, RAIN_HAIL);
  assert.equal(draft.rainDensity, 88);
  assert.equal(draft.rainSpeed, 40);
  assert.equal(draft.rainWind, -20);
  assert.equal(draft.rainWindStrength, 60);
  assert.equal(draft.rainCustomColor, true);
  assert.equal(draft.rainColor, "#abcdef");
});

test("rain fragment is generative, high precision and draws no light", () => {
  assert.match(RAIN_FRAGMENT, /precision highp float/);
  assert.match(RAIN_FRAGMENT, /uniform sampler2D uDepth/);
  assert.match(RAIN_FRAGMENT, /layerPrecipitation/);
  assert.doesNotMatch(RAIN_FRAGMENT, /\bout\b|\bround\b/);
  assert.doesNotMatch(RAIN_FRAGMENT, /mainImage|iTime|iResolution|iChannel|SCREEN_TEXTURE|TIME|43758/);
  assert.doesNotMatch(RAIN_FRAGMENT, /PointSource|LightSource|AmbientLight|createLight|addLight/);
  assert.match(RAIN_FRAGMENT, /planeHash/);
});

test("createRainSurface feeds the resolved look into its uniforms", () => {
  const calls = { destroyedTextures: 0 };
  const PIXI = {
    VERSION: "7.4.3",
    Texture: { WHITE: { white: true }, fromBuffer: () => ({ destroy: () => { calls.destroyedTextures += 1; } }) },
    MeshGeometry: class {},
    Mesh: class {
      constructor(geometry, shader) {
        this.shader = shader;
        this.position = { set: () => {} };
      }
      destroy() {
        this.destroyed = true;
      }
    },
    Shader: { from: (vertex, fragment, uniforms) => ({ fragment, uniforms }) },
  };
  const bounds = { x: 0, y: 0, width: 200, height: 200 };
  const depth = computeEdgeDepth(bounds, () => true, 20);
  const surface = createRainSurface(PIXI, bounds, depth);
  const look = resolveRainLook({ rainStyle: RAIN_DOWNPOUR, rainDensity: 100, rainSpeed: 100, rainWind: 30, rainWindStrength: 50 });
  surface.update({
    time: 1.5,
    opacity: 0.8,
    look,
    seed: 0.3,
    cellSize: 100,
    worldMinX: 0,
    worldMinY: 0,
    worldWidth: 200,
    worldHeight: 200,
  });
  const uniforms = surface.display.shader.uniforms;
  assert.equal(uniforms.uDensity, look.density);
  assert.equal(uniforms.uSpeed, look.speed);
  assert.equal(uniforms.uKind, 0);
  assert.equal(uniforms.uLength, look.length);
  assert.equal(uniforms.uFall[0], Math.fround(look.windX));
  assert.equal(uniforms.uDepthRange, depth.maxDistance);
  surface.destroy();
  assert.equal(calls.destroyedTextures, 1);
});

test("rain labels exist in both languages and the system copy matches the module", () => {
  for (const lang of ["en", "de"]) {
    const moduleLang = JSON.parse(fs.readFileSync(path.join(here, "..", "lang", `${lang}.json`), "utf8"));
    const rootLang = JSON.parse(fs.readFileSync(path.join(here, "..", "..", "..", "lang", `${lang}.json`), "utf8"));
    const text = moduleLang.DF_PARTICLE_EFFECTS;
    assert.ok(text.EFFECTS.rain);
    for (const style of RAIN_STYLES) assert.ok(text.RAIN_STYLE[style], `${lang} ${style}`);
    for (const field of ["rainStyle", "rainDensity", "rainSpeed", "rainWind", "rainWindStrength", "rainCustomColor", "rainColor"]) {
      assert.ok(text.FIELDS[field]?.label && text.FIELDS[field]?.hint, `${lang} ${field}`);
    }
    assert.deepEqual(rootLang.DF_PARTICLE_EFFECTS, text);
  }
});

function hexRgb(hex) {
  const number = Number.parseInt(hex.slice(1), 16);
  return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255];
}
