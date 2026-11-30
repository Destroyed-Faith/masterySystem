import {
  behaviorTypeId,
  CRACK_DEFAULT_GLOW,
  CRACK_ORIGIN_CENTER,
  CRACK_RESET_CLOSE,
  EFFECT_NATURAL_FIRE,
  FIRE_STYLE_AREA,
  FREEZE_ONCE,
  LIQUID_DEFAULT_COLOR,
  LIQUID_LAVA,
  LOOP_RESET_THAW,
  RAIN_DEFAULT_COLOR,
  RAIN_RAIN,
  RESTRAINT_DEFAULT_COLOR,
  RESTRAINT_WEB,
  SERPENT_MOTION_SLITHER,
  SMOKE_DEFAULT_COLOR,
  STRAND_LAYOUT_CURVED,
  STRAND_MOTION_WRITHE,
} from "./constants.mjs";
import { applyFieldVisibility } from "./field-visibility.mjs";

/**
 * While the behavior sheet is open, mirror its fields onto the map.
 * Nothing is written. Closing the sheet drops the preview.
 */
export function registerPreview(renderer) {
  const HooksApi = globalThis.Hooks;
  if (!HooksApi) return;

  HooksApi.on("renderRegionBehaviorConfig", (app) => {
    const behavior = app?.document;
    if (!isParticleBehavior(behavior)) return;
    const form = findForm(app);
    if (!form) return;
    const apply = () => renderer.setPreview(behavior, readDraft(form));
    const showFields = () => {
      try {
        applyFieldVisibility(form);
      } catch (error) {
        console.warn("df-particle-effects | field visibility failed.", error);
      }
    };
    if (form.dataset.dfFirePreview !== "1") {
      form.dataset.dfFirePreview = "1";
      let timer = 0;
      const schedule = () => {
        globalThis.clearTimeout(timer);
        timer = globalThis.setTimeout(apply, 70);
      };
      form.addEventListener("input", schedule);
      form.addEventListener("change", () => {
        showFields();
        schedule();
      });
    }
    showFields();
    apply();
  });

  HooksApi.on("closeRegionBehaviorConfig", (app) => {
    const behavior = app?.document;
    if (!isParticleBehavior(behavior)) return;
    renderer.clearPreview(behavior);
  });
}

function isParticleBehavior(behavior) {
  return behavior?.type === behaviorTypeId();
}

function findForm(app) {
  const form = app?.form;
  if (form?.tagName === "FORM") return form;
  const element = app?.element;
  if (element?.tagName === "FORM") return element;
  return element?.querySelector?.("form") ?? null;
}

export function readDraft(form) {
  return {
    disabled: checked(form, "disabled"),
    system: {
      enabled: checked(form, "system.enabled", true),
      effectType: text(form, "system.effectType") || EFFECT_NATURAL_FIRE,
      fireStyle: text(form, "system.fireStyle") || FIRE_STYLE_AREA,
      arrangement: text(form, "system.arrangement") || "field",
      density: numberValue(form, "system.density", 40),
      flameScale: numberValue(form, "system.flameScale", 1),
      flameSpeed: numberValue(form, "system.flameSpeed", 1),
      opacity: numberValue(form, "system.opacity", 0.9),
      emberAmount: numberValue(form, "system.emberAmount", 20),
      edgeFade: numberValue(form, "system.edgeFade", 5),
      freezeMode: text(form, "system.freezeMode") || FREEZE_ONCE,
      freezeDuration: numberValue(form, "system.freezeDuration", 2),
      holdTime: numberValue(form, "system.holdTime", 2.5),
      loopReset: text(form, "system.loopReset") || LOOP_RESET_THAW,
      edgeBias: numberValue(form, "system.edgeBias", 70),
      crystalSize: numberValue(form, "system.crystalSize", 1),
      refraction: numberValue(form, "system.refraction", 40),
      smokeColor: text(form, "system.smokeColor") || SMOKE_DEFAULT_COLOR,
      smokeDensity: numberValue(form, "system.smokeDensity", 60),
      smokeScale: numberValue(form, "system.smokeScale", 1),
      driftSpeed: numberValue(form, "system.driftSpeed", 0.5),
      driftDirection: numberValue(form, "system.driftDirection", 90),
      edgeSoftness: numberValue(form, "system.edgeSoftness", 1),
      crackMode: text(form, "system.crackMode") || FREEZE_ONCE,
      crackDuration: numberValue(form, "system.crackDuration", 1.5),
      crackHold: numberValue(form, "system.crackHold", 3),
      crackReset: text(form, "system.crackReset") || CRACK_RESET_CLOSE,
      crackOrigin: text(form, "system.crackOrigin") || CRACK_ORIGIN_CENTER,
      crackScale: numberValue(form, "system.crackScale", 1),
      crackWidth: numberValue(form, "system.crackWidth", 1),
      glowColor: text(form, "system.glowColor") || CRACK_DEFAULT_GLOW,
      glowStrength: numberValue(form, "system.glowStrength", 60),
      shake: numberValue(form, "system.shake", 30),
      dust: numberValue(form, "system.dust", 40),
      liquidStyle: text(form, "system.liquidStyle") || LIQUID_LAVA,
      liquidFlow: numberValue(form, "system.liquidFlow", 100),
      liquidViscosity: numberValue(form, "system.liquidViscosity", 100),
      liquidBubbles: numberValue(form, "system.liquidBubbles", 100),
      liquidGlow: numberValue(form, "system.liquidGlow", 100),
      liquidDistortion: numberValue(form, "system.liquidDistortion", 100),
      liquidCrust: numberValue(form, "system.liquidCrust", 100),
      liquidCustomColor: checked(form, "system.liquidCustomColor"),
      liquidColor: text(form, "system.liquidColor") || LIQUID_DEFAULT_COLOR,
      restraintStyle: text(form, "system.restraintStyle") || RESTRAINT_WEB,
      restraintCustomColor: checked(form, "system.restraintCustomColor"),
      restraintColor: text(form, "system.restraintColor") || RESTRAINT_DEFAULT_COLOR,
      restraintAnimation: numberValue(form, "system.restraintAnimation", 50),
      restraintThickness: numberValue(form, "system.restraintThickness", 1),
      restraintDensity: numberValue(form, "system.restraintDensity", 80),
      webRadials: numberValue(form, "system.webRadials", 16),
      webRings: numberValue(form, "system.webRings", 12),
      vineVariation: numberValue(form, "system.vineVariation", 50),
      vineTwist: numberValue(form, "system.vineTwist", 50),
      vineThorns: numberValue(form, "system.vineThorns", 30),
      strandCount: numberValue(form, "system.strandCount", 3),
      strandLayout: text(form, "system.strandLayout") || STRAND_LAYOUT_CURVED,
      strandMotion: text(form, "system.strandMotion") || STRAND_MOTION_WRITHE,
      chainWeight: numberValue(form, "system.chainWeight", 60),
      serpentCount: numberValue(form, "system.serpentCount", 1),
      serpentMotion: text(form, "system.serpentMotion") || SERPENT_MOTION_SLITHER,
      serpentScales: numberValue(form, "system.serpentScales", 60),
      rainStyle: text(form, "system.rainStyle") || RAIN_RAIN,
      rainDensity: numberValue(form, "system.rainDensity", 70),
      rainSpeed: numberValue(form, "system.rainSpeed", 55),
      rainWind: numberValue(form, "system.rainWind", 12),
      rainWindStrength: numberValue(form, "system.rainWindStrength", 35),
      rainCustomColor: checked(form, "system.rainCustomColor"),
      rainColor: text(form, "system.rainColor") || RAIN_DEFAULT_COLOR,
      randomSeed: text(form, "system.randomSeed"),
    },
  };
}

function field(form, name) {
  return form?.querySelector?.(`[name="${name}"]`) ?? null;
}

function checked(form, name, fallback = false) {
  const element = field(form, name);
  if (!element) return fallback;
  return element.checked === true;
}

function text(form, name) {
  const element = field(form, name);
  return element ? String(element.value ?? "") : "";
}

function numberValue(form, name, fallback) {
  const element = field(form, name);
  if (!element) return fallback;
  const number = Number(element.value);
  return Number.isFinite(number) ? number : fallback;
}
