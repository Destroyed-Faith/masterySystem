import { readFileSync, writeFileSync } from 'node:fs';

const path = 'd:/Dev/VTT/Mastery System/docs/Rules/Canonical/Players_Handbook.md';
let ph = readFileSync(path, 'utf8');

function mustReplace(haystack, oldText, newText, label) {
  if (!haystack.includes(oldText)) {
    console.warn('skip missing:', label);
    return haystack;
  }
  return haystack.replace(oldText, newText);
}

ph = mustReplace(
  ph,
  `Alchemist Potions are normal **Active Buffs** and follow the universal free Preparation Phase activation, one-activation-per-Combat limit and MR-Round duration. Only one may be active at a time. Activating a second Potion or replacing a Potion with another Buff in the same Combat is not allowed without an explicit exception. The Potion name is only the Artifact's flavour name; the mechanical Power is the listed existing Active Buff.`,
  `Alchemist Potions are normal **Active Buffs** and follow the universal free Preparation Phase activation, one-maintained-Buff limit, voluntary end, free Preparation replacement (including after Stone Confirmation), and MR-Round duration. Only one Buff may be active at a time. Replacing a Potion with another Buff ends the previous Potion first and does not restore already consumed limited-use resources. The Potion name is only the Artifact's flavour name; the mechanical Power is the listed existing Active Buff.`,
  'Alchemist Potions',
);

ph = mustReplace(
  ph,
  `A Special Aura is **not a placed Zone**. It is an **Active Buff** with **Self range and a radius centered on its caster**; the radius moves with them. It is a self-centered melee-radius area, **not a Melee Attack or an attack-delivery roll**. It is activated freely in the Preparation Phase, uses the normal one-Active-Buff-per-Combat restriction, lasts **MR complete Rounds**, and costs no Attack Actions to sustain. It applies its printed Special automatically with the same **one application per Aura/creature/Combat Round** rule. **The Aura caster alone is immune to their own Aura; every other creature in the radius, including allies and Summons, is affected**, without target selection or further exceptions. Special Auras make no Attack/Casting/Damage Roll and grant no Weapon or Spell Focus Damage. See the new Special Aura Active Buff entries for Power-Level values.`,
  `A Special Aura is **not a placed Zone**. It is an **Active Buff** with **Self range and a radius centered on its caster**; the radius moves with them. It is a self-centered melee-radius area, **not a Melee Attack or an attack-delivery roll**. It is activated freely in the Preparation Phase under the normal Active Buff lifecycle (one maintained Buff, voluntary end, free Preparation replace including after Stone Confirmation). The catalogue contains **fourteen** named Special Aura Powers, each with one fixed printed Special. It lasts **MR complete Rounds** and costs no Attack Actions to sustain. It applies its printed Special automatically with the same **one application per Aura/creature/Combat Round** rule. **The Aura caster alone is immune to their own Aura; every other creature in the radius, including allies and Summons, is affected**, without target selection or further exceptions. Special Auras make no Attack/Casting/Damage Roll and grant no Weapon or Spell Focus Damage. See the Special Aura Active Buff entries for Power-Level values.`,
  'Special Auras summary',
);

ph = mustReplace(
  ph,
  `Activate **at most one Active Buff per Combat** during **Preparation**, for **no Attack Action or Stone cost**. It lasts **MR full Rounds**, including the activation Round, and cannot be replaced, switched, refreshed or reactivated in the same Combat. Eligible Temporary HP/Damage Negation pools still refresh during Preparation while the Buff remains active, under their printed rules.`,
  `Activate or replace **one maintained Active Buff** during **Preparation**, for **no Attack Action or Stone cost**, including after Stone Confirmation. End it voluntarily at any time. There is no general per-Combat activation limit. It lasts **MR full Rounds**, including the activation Round. Replacing or reactivating does not refill already consumed limited-use resources. Eligible Temporary HP/Damage Negation pools still refresh during Preparation while the Buff remains active, under their printed rules.`,
  'Quick Reference Active Buffs',
);

writeFileSync(path, ph);
console.log('PH patched');
