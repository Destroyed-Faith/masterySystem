import { describe, expect, it } from 'vitest';
import { buildCharacterPrintContext } from '../src/sheets/character-print';

function mockCharacter(mr = 2, overrides: Record<string, unknown> = {}) {
  return {
    type: 'character',
    name: 'Tester',
    system: {
      mastery: { rank: mr },
      attributes: {
        might: { value: 16 },
        agility: { value: 8 },
        vitality: { value: 8 },
        intellect: { value: 8 },
        resolve: { value: 8 },
        influence: { value: 8 },
        wits: { value: 8 },
      },
      combat: {
        speed: 8,
        armor: 0,
        evade: 10,
        evadeTotal: 12,
        armorTotal: 4,
        initiativeMasteryRank: mr,
        initiativeD8FromMechanics: 0,
      },
      health: {
        bars: [
          { name: 'Healthy', max: 8, current: 8, penalty: 0 },
          { name: 'Bruised', max: 8, current: 8, penalty: -1 },
        ],
      },
      stress: { bars: [{ name: 'Healthy', max: 4, current: 4 }] },
      skills: { intimidation: 2, athletics: 1, lore: 0 },
      skillsSpent: {},
      disadvantages: [],
      stonePools: {
        might: { max: 2, current: 2 },
        agility: { max: 1, current: 1 },
      },
      faithFractures: { current: 0, maximum: 8 },
      ...overrides,
    },
    items: [],
  };
}

describe('character print table sheet', () => {
  it('defaults Basic Reactions on and Basic Attack off', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2)) as any;
    const activeNames = (ctx.battle?.active ?? []).map((p: any) => p.name);
    const reactionNames = (ctx.battle?.reactions ?? []).map((p: any) => p.name);
    expect(activeNames).not.toContain('Basic Attack');
    expect(reactionNames).toEqual(expect.arrayContaining(['Dive for Cover']));
    expect(reactionNames).not.toContain('Guard');
    expect(ctx.battle?.includeStandardManeuvers).toBe(true);
    expect(ctx.battle?.showBasicAttack).toBe(false);
    expect(ctx.specialRecovery).toBe(2);
    expect(ctx.specialCap).toBeUndefined();
    expect(ctx.pageTotal).toBe(3);
    expect(ctx.includeModules).toBe(false);
    expect(ctx.battle.activeBuffDuration).toBe(2);
    expect(ctx.battle.activeBuffRoundBoxes).toEqual([1, 2]);
  });

  it('scales Active Buff round boxes to Mastery Rank', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(4)) as any;
    expect(ctx.battle.activeBuffDuration).toBe(4);
    expect(ctx.battle.activeBuffRoundBoxes).toEqual([1, 2, 3, 4]);
  });

  it('can omit standard maneuvers when explicitly disabled', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2), {
      includeStandardManeuvers: false,
    }) as any;
    const activeNames = (ctx.battle?.active ?? []).map((p: any) => p.name);
    const reactionNames = (ctx.battle?.reactions ?? []).map((p: any) => p.name);
    expect(activeNames).not.toContain('Basic Attack');
    expect(reactionNames).not.toContain('Guard');
    expect(ctx.battle?.includeStandardManeuvers).toBe(false);
  });

  it('never seeds Basic Attack, even with the deprecated showBasicAttack option', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(3), { showBasicAttack: true }) as any;
    const active = ctx.battle?.active ?? [];
    expect(active.map((p: any) => p.name)).not.toContain('Basic Attack');
    const reactions = ctx.battle?.reactions ?? [];
    // v0.9.9.6: only Dive for Cover remains as a Basic Reaction.
    expect(reactions.map((r: any) => r.name)).toEqual(['Dive for Cover']);
    expect(reactions[0]?.damageRoll).toBe('Move 6 m');
    expect(ctx.battle?.showBasicAttack).toBe(false);
  });

  it('prints Professions with Perception elevated and no legacy Skill grid', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2)) as any;
    expect(ctx.perceptionSpecialization?.name).toBe('Perception');
    expect(ctx.perceptionSpecialization?.rank).toBe(2);
    for (const key of ['learnedSkills', 'skillCategories', 'perceptionSkill', 'skillsByGroup', 'showSpecializations']) {
      expect(ctx[key]).toBeUndefined();
    }

    expect(ctx.coreCombat.evade).toBe(12);
    expect(ctx.coreCombat.armor).toBe(4);
    expect(ctx.coreCombat.movement).toBe('8 m');
    expect(ctx.coreCombat.attack).toMatch(/16k2/);
    // No equipped weapon on the mock — Weapon Damage is empty, not MR bonus dice.
    expect(String(ctx.coreCombat.damage)).toBe('—');
    // Defensive secondaries always print (0 / 0% when passives are absent).
    expect(ctx.coreCombat.damageNegation).toBe(0);
    expect(ctx.coreCombat.damageReduction).toBe('0%');
    expect(ctx.coreCombat.parry).toBe(0);
  });

  it('prints Damage Negation, Damage Reduction, and Parry from combat totals', () => {
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, {
        combat: {
          speed: 8,
          armor: 0,
          evade: 10,
          evadeTotal: 12,
          armorTotal: 4,
          initiativeMasteryRank: 2,
          initiativeD8FromMechanics: 0,
          damageNegationReserve: 4,
          damageReductionPct: 20,
          parryPool: 3,
        },
      }),
    ) as any;
    expect(ctx.coreCombat.damageNegation).toBe(4);
    expect(ctx.coreCombat.damageReduction).toBe('20%');
    expect(ctx.coreCombat.parry).toBe(3);
  });

  it('keeps Core Combat defenses as flat totals (not nested under Attack/Evade)', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2)) as any;
    // Enumeration strip values — always present for table play pencil marks.
    expect(ctx.coreCombat).toEqual(
      expect.objectContaining({
        attack: expect.any(String),
        damage: expect.any(String),
        evade: expect.any(Number),
        armor: expect.any(Number),
        movement: expect.any(String),
        damageNegation: expect.any(Number),
        damageReduction: expect.any(String),
        parry: expect.any(Number),
      }),
    );
  });

  it('derives Reroll Points from Disadvantages (not a stale Faith Fractures max)', () => {
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, {
        disadvantages: [
          { id: 'hunted', points: 1, details: { rank: '2' } },
          { id: 'unluck', points: 1, details: { rank: '1' } },
        ],
        // Stale / default pool — print must ignore this when disadvantages exist.
        faithFractures: { current: 2, maximum: 8 },
      }),
    ) as any;
    // hunted rank 2 = 2 pts, unluck rank 1 = 1 pt → 3 total
    expect(ctx.disadvantagePoints).toBe(3);
    expect(ctx.rerollPoints.maximum).toBe(3);
    expect(ctx.rerollPoints.current).toBe(2);
    expect(ctx.rerollPoints.boxes).toHaveLength(3);
    expect(ctx.rerollPoints.boxes.every((b: any) => b.state === 'available')).toBe(true);
    expect(ctx.rerollBoxes).toHaveLength(3);
    expect(ctx.faithFractures).toEqual({ current: 2, maximum: 3 });
  });

  it('falls back to Faith Fractures when no disadvantages are present', () => {
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, { faithFractures: { current: 5, maximum: 8 }, disadvantages: [] }),
    ) as any;
    expect(ctx.disadvantagePoints).toBe(0);
    expect(ctx.rerollPoints.current).toBe(5);
    expect(ctx.rerollPoints.maximum).toBe(8);
    expect(ctx.rerollPoints.boxes).toHaveLength(8);
    expect(ctx.rerollPoints.boxes.every((b: any) => b.state === 'available')).toBe(true);
  });

  it('builds a stone dashboard with cube-zone copy and pools', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(3)) as any;
    expect(ctx.stoneDashboard.regeneration).toBe(3);
    expect(ctx.stoneDashboard.iniStoneCost).toBe(12);
    expect(ctx.stoneDashboard.initiative).toBe('3d8');
    expect(ctx.stoneDashboard.exhaustedSlots.length).toBeGreaterThanOrEqual(6);
    const might = ctx.stoneDashboard.pools.find((p: any) => p.key === 'might');
    expect(might.max).toBe(2);
    expect(might.slots.length).toBe(2);
    expect(might.generation).toBe(2);
    expect(ctx.stoneDashboard.hasStonePowers).toBe(true);
    expect(ctx.stoneDashboard.powerGroups.length).toBeGreaterThan(0);
    const mightGroup = ctx.stoneDashboard.powerGroups.find((g: any) => g.key === 'might');
    expect(mightGroup).toBeTruthy();
    const melee = mightGroup.powers.find((p: any) => p.name === 'Damage');
    expect(melee.summary).toMatch(/2\/4\/8\/16/);
    // Normal Ability: T1–T4 (1/2/4/8) — T4 fits as a 4×2 write-in grid.
    expect(melee.paymentTiers.map((t: any) => t.label)).toEqual(['T1', 'T2', 'T3', 'T4']);
    expect(melee.paymentTiers.map((t: any) => t.layout)).toEqual(['t1', 't2', 't3', 't4']);
    expect(melee.paymentTiers.map((t: any) => t.boxes.length)).toEqual([1, 2, 4, 8]);
    const parry = mightGroup.powers.find((p: any) => /parry/i.test(p.name));
    expect(parry.summary).toMatch(/\+2 per Rank/i);
    // Premium Ability: T1–T4 incremental costs 2/4/6/8 (cumulative 2/6/12/20).
    expect(parry.paymentTiers.map((t: any) => t.label)).toEqual(['T1', 'T2', 'T3', 'T4']);
    expect(parry.paymentTiers.map((t: any) => t.boxes.length)).toEqual([2, 4, 6, 8]);
    expect(parry.oncePerCombat).toBe(false);

    const witsGroup = ctx.stoneDashboard.powerGroups.find((g: any) => g.key === 'wits');
    const initiativeBoost = witsGroup.powers.find((p: any) => /initiative boost/i.test(p.name));
    expect(initiativeBoost.oncePerCombat).toBe(true);
    const phasing = witsGroup.powers.find((p: any) => /^phasing$/i.test(p.name));
    expect(phasing.oncePerCombat).toBe(true);
    expect(phasing.paymentTiers[0].label).toBe('T1');
    expect(phasing.paymentTiers.map((t: any) => t.boxes.length)).toEqual([2, 4, 6, 8]);
    expect(phasing.summary).toMatch(/\+1 per Rank/i);
    const vitalityGroup = ctx.stoneDashboard.powerGroups.find((g: any) => g.key === 'vitality');
    const tempHp = vitalityGroup.powers.find((p: any) => /temporary hp/i.test(p.name));
    expect(tempHp.oncePerCombat).toBe(true);
    const onceNames = ctx.stoneDashboard.powerGroups
      .flatMap((g: any) => g.powers)
      .filter((p: any) => p.oncePerCombat)
      .map((p: any) => p.name)
      .sort();
    expect(onceNames).toEqual(
      [
        'Active Buff Empowerment',
        'Colorless Recovery',
        'Maximization',
        'Initiative Boost',
        'Phasing',
        'Temporary HP',
      ].sort(),
    );
    expect(ctx.stoneDashboard.combatReflexes).toBeUndefined();
  });

  it('prints no Martial Skills, even when legacy skill data is still on the actor', () => {
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, {
        skills: { intimidation: 2, meleeWeapons: 4, combatReflexes: 4, defensiveCombat: 4 },
      }),
    ) as any;
    expect(ctx.learnedSkills).toBeUndefined();
    expect(JSON.stringify(ctx.specializationGroups)).not.toMatch(/meleeWeapons|combatReflexes|defensiveCombat/);
    expect(ctx.stoneDashboard.combatReflexes).toBeUndefined();
    // Attack prints the physical Attribute pool — Might 16 keep MR 2 — not a Skill.
    expect(ctx.coreCombat.attack).toBe('16k2');
  });

  it('summarizes stone powers like Quick Play (short + per Rank / list)', async () => {
    const { summarizeStonePowerPrint } = await import('../src/sheets/character-print');
    expect(
      summarizeStonePowerPrint({
        id: 'generic.extraAttack',
        name: 'Extra Attack',
        description: 'Premium. Gain additional Attack Actions this round (R1–R4: +1/+2/+3/+4).',
        tiers: [
          { value: 1, description: 'Gain 1 additional Attack Action this round.' },
          { value: 2 },
          { value: 3 },
          { value: 4 },
        ],
      }),
    ).toMatch(/\+1 per Rank/i);
    expect(
      summarizeStonePowerPrint({
        id: 'agility.crit',
        name: 'Crit',
        description: 'A number of your attacks…',
        tiers: [{ value: 1 }, { value: 2 }, { value: 3 }, { value: 4 }],
      }),
    ).toMatch(/One attack per Rank/i);
    expect(
      summarizeStonePowerPrint({
        id: 'resolve.ward',
        name: 'Ward (incoming Specials −X)',
        description: 'Ward reduces every incoming hostile Special(X).',
        tiers: [{ value: 2 }, { value: 4 }],
      }),
    ).toMatch(/incoming hostile Specials/i);
    expect(
      summarizeStonePowerPrint({
        id: 'influence.regeneration',
        name: 'Regeneration + Movement',
        description: 'Choose one player.',
        tiers: [{ value: 8 }, { value: 16 }],
      }),
    ).toMatch(/Regeneration\(8\/16\/32\/64\)/);
  });

  it('opts into equipment modules when requested', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2), { includeModules: true }) as any;
    expect(ctx.includeModules).toBe(true);
    expect(ctx.pageTotal).toBe(3);
  });

  it('prints Health totals with write-in lost fields (no Stress track)', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2)) as any;
    expect(ctx.healthBars[0].max).toBe(8);
    expect(ctx.healthBars[0].boxes).toBeUndefined();
    expect(ctx.abilities[0].poolTiers.map((t: any) => t.label)).toEqual([
      '10%',
      '20%',
      '40%',
      '50%',
    ]);
    expect(ctx.abilities[0].ladder).toBeUndefined();
    expect(ctx.lifetimeProgression.lineSlots).toBe(22);
    expect(ctx.lifetimeProgression.rows[0]).toHaveLength(22);
    expect(ctx.lifetimeProgression.rows[0][0].label).toBe('Start');
    expect(ctx.lifetimeProgression.rows[0][2].label).toBe('20');
    expect(ctx.lifetimeProgression.rows[0][21].label).toBe('400');
  });

  it('prints Perception elevated first with Spec-style Advantage + pips', () => {
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, {
        progression: { rulesSchemaVersion: 'df-2026' },
        specializations: [
          { id: 'acro', name: 'Acrobatics', field: 'physical', scope: 'Grace', rank: 2 },
        ],
      }),
    ) as any;
    expect(ctx.perceptionSpecialization).toBeTruthy();
    expect(ctx.perceptionSpecialization.name).toBe('Perception');
    expect(ctx.perceptionSpecialization.rank).toBe(2);
    // Rank 2 Training Advantage (Free Raises / "N paid" retired).
    expect(ctx.perceptionSpecialization.raises).toBe('Reroll initial dice showing 1–2');
    expect(ctx.perceptionSpecialization.pips.filter((p: any) => p.filled)).toHaveLength(2);
    const all = (ctx.specializationGroups ?? []).flatMap((g: any) => g.specs);
    expect(all.find((s: any) => s.name === 'Perception')).toBeUndefined();
  });

  it('prints all eight Stone Power attribute rows (never truncates empty pools)', () => {
    const ctx = buildCharacterPrintContext(mockCharacter(2)) as any;
    expect(ctx.stoneDashboard.powerGroups.map((g: any) => g.key)).toEqual([
      'generic',
      'might',
      'agility',
      'vitality',
      'intellect',
      'resolve',
      'influence',
      'wits',
    ]);
    const wits = ctx.stoneDashboard.powerGroups.find((g: any) => g.key === 'wits');
    const names = wits.powers.map((p: any) => p.name);
    // Phasing leads Wits; remaining Once-per-combat powers stay trailing.
    expect(names[0]).toMatch(/^phasing$/i);
    expect(wits.powers[0].oncePerCombat).toBe(true);
    const iniBoostIdx = names.findIndex((n: string) => /initiative boost/i.test(n));
    expect(iniBoostIdx).toBe(names.length - 1);
  });

  it('places Disadvantages under Attributes, Expressions under Health; Skills full width', () => {
    const { readFileSync } = require('node:fs');
    const { join } = require('node:path');
    const hbs = readFileSync(join(process.cwd(), 'templates/actor/character-print.hbs'), 'utf8');
    const page1End = hbs.indexOf('print-page-stones');
    const page1 = hbs.slice(0, page1End);
    const body = page1.indexOf('cp-page1-body');
    const left = page1.indexOf('cp-col-left');
    const right = page1.indexOf('cp-col-right');
    const abilities = page1.indexOf('cp-abilities');
    const disadv = page1.indexOf('cp-disadvantages');
    const vitals = page1.indexOf('cp-vitals-compact');
    const exprs = page1.indexOf('cp-minor-expressions');
    const learned = page1.indexOf('cp-learned-skills-full');
    expect(body).toBeGreaterThan(-1);
    expect(left).toBeGreaterThan(body);
    expect(abilities).toBeGreaterThan(left);
    expect(disadv).toBeGreaterThan(abilities);
    expect(right).toBeGreaterThan(left);
    expect(vitals).toBeGreaterThan(right);
    expect(exprs).toBeGreaterThan(vitals);
    expect(learned).toBeGreaterThan(exprs);
    expect(page1.indexOf('cp-expertise-row')).toBe(-1);
    expect(hbs).toContain('cp-vital-total');
    expect(hbs).toContain('Lost Health Points');
    expect(hbs).not.toContain('Lost Stress');
    expect(page1).not.toContain('cp-stress');
    expect(page1).not.toContain('cp-ability-ladder');
    expect(hbs).toContain('cp-battle-buffs-block');
    expect(hbs).toContain('cp-battle-weapon-sets');
    expect(hbs).toContain('cp-perception-block');
    expect(hbs).toContain('perceptionSpecialization');
    expect(hbs).toContain('cp-sd-ini-sep');
    expect(hbs).toContain('cp-sd-ini-seg-regen');
    expect(hbs).not.toContain('cp-sd-exhausted');
    expect(hbs).toContain('cp-echo-imprints');
    expect(hbs.indexOf('cp-echo-imprints')).toBeGreaterThan(hbs.indexOf('cp-col-right'));
    expect(hbs).toContain('Minor Expressions');
    expect(hbs).toContain('>Uses</span>');
    expect(hbs).not.toContain('Nutzungen / Rast');
    expect(hbs).not.toContain('cp-rerolls');
  });

  it('stacks Stone Power groups as full-width rows in CSS', () => {
    const { readFileSync } = require('node:fs');
    const { join } = require('node:path');
    const css = readFileSync(join(process.cwd(), 'styles/character-print.css'), 'utf8');
    expect(css).toMatch(/\.cp-sd-power-groups\s*\{[^}]*flex-direction:\s*column/s);
    expect(css).toMatch(/\.cp-sd-power-list\s*\{[^}]*grid-template-columns:\s*repeat\(4/s);
    expect(css).toMatch(/\.cp-sd-power-tiers\s*\{[^}]*flex-direction:\s*row/s);
    expect(css).toMatch(/\.cp-sd-boxes\.is-n4\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*6mm\)/s);
    expect(css).toMatch(/\.cp-sd-boxes\.is-n6\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*6mm\)/s);
    expect(css).toMatch(/\.cp-sd-boxes\.is-n8\s*\{[^}]*grid-template-columns:\s*repeat\(4,\s*6mm\)/s);
    expect(css).toMatch(/\.cp-sd-boxes\.is-t2\.is-n2\s*,[\s\S]*?\{[^}]*grid-template-columns:\s*6mm/);
    expect(css).toMatch(/\.cp-sd-power-summary\s*\{[^}]*display:\s*none/s);
    expect(css).toMatch(/\.cp-sd-powers-title\s*\{[^}]*display:\s*none/s);
    expect(css).toMatch(/\.print-page-1\.print-page-table \.cp-echo-imprints\s*,\s*\.print-page-1\.print-page-table \.cp-perception-block\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/s);
  });

  it('keeps Minor Expressions as a compact shared row in table CSS', () => {
    const { readFileSync } = require('node:fs');
    const { join } = require('node:path');
    const css = readFileSync(join(process.cwd(), 'styles/character-print.css'), 'utf8');
    expect(css).toContain('.print-page-1.print-page-table .cp-minor-list');
    expect(css).toMatch(/\.print-page-1\.print-page-table \.cp-minor-list\s*\{[^}]*flex-direction:\s*row/s);
    expect(css).toMatch(/\.print-page-1\.print-page-table \.cp-minor-body\s*\{[^}]*white-space:\s*nowrap/s);
    expect(css).toMatch(/\.print-page-1\.print-page-table \.cp-echo-imprints \.cp-minor-body\s*\{[^}]*white-space:\s*normal/s);
    expect(css).toMatch(/\.mastery-print\.is-dark:not\(\.is-compact\) \.cp-battle-card-roll\s*\{[^}]*color:\s*#9ec5f5/s);
    expect(css).toMatch(/\.mastery-print\.is-dark:not\(\.is-compact\) \.cp-sd-exhausted\s*\{[^}]*background:\s*#1c1916/s);
    expect(css).toMatch(/\.mastery-print\.is-dark:not\(\.is-compact\) \.cp-sd-exhausted-label\s*\{[^}]*color:\s*#e6e1d6/s);
    expect(css).toMatch(/\.cp-meta-reroll-box\.is-spent::after\s*\{[^}]*content:\s*"×"/s);
    expect(css).not.toMatch(/\.cp-meta-reroll-box\.is-spent\s*\{[^}]*linear-gradient/s);
  });
  it('exposes light and dark body classes for the table sheet', async () => {
    const { characterPrintBodyClass } = await import('../src/sheets/character-print');
    expect(characterPrintBodyClass()).toBe('mastery-print is-light');
    expect(characterPrintBodyClass({ theme: 'light' })).toBe('mastery-print is-light');
    expect(characterPrintBodyClass({ theme: 'dark' })).toBe('mastery-print is-dark');
    expect(characterPrintBodyClass({ layout: 'compact' })).toBe('mastery-print is-compact is-dark');
    expect(characterPrintBodyClass({ blank: true })).toBe('mastery-print is-light is-blank');
  });

  it('prints five Health bars and treats Incapacitated as status', () => {
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, {
        health: {
          bars: [
            { name: 'Healthy', max: 8, current: 0, penalty: 0 },
            { name: 'Bruised', max: 8, current: 0, penalty: -1 },
            { name: 'Injured', max: 8, current: 0, penalty: -2 },
            { name: 'Wounded', max: 8, current: 0, penalty: -4 },
            { name: 'Broken', max: 8, current: 0, penalty: -5 },
            { name: 'Incapacitated', max: 1, current: 0, penalty: -6 },
          ],
        },
      }),
    ) as any;
    expect(ctx.healthBars).toHaveLength(5);
    expect(ctx.healthBars.map((b: any) => b.name)).toEqual([
      'Healthy',
      'Bruised',
      'Injured',
      'Wounded',
      'Broken',
    ]);
    expect(ctx.healthBars.every((b: any) => b.scarred)).toBe(true);
    expect(ctx.incapacitated).toBe(true);
    expect(ctx.healthBars.some((b: any) => /incapacitated/i.test(b.name))).toBe(false);
  });

  it('includes Languages, Schticks, and Architect-free disadvantage effects', async () => {
    const { getDisadvantageDefinition } = await import('../src/system/disadvantages');
    const ctx = buildCharacterPrintContext(
      mockCharacter(2, {
        languages: { known: ['common', 'arcane'] },
        schticks: { ranks: [{ rank: 1, schtickName: 'Lucky' }] },
        disadvantages: [{ id: 'berserkers-curse', label: "Berserker's Curse", points: 2, details: {} }],
      }),
    ) as any;
    expect(ctx.languages.map((l: any) => l.name)).toEqual(expect.arrayContaining(['Common Tongue', 'Arcane']));
    expect(ctx.schticks.some((s: any) => s.schtickName === 'Lucky')).toBe(true);
    expect(ctx.disadvantages[0].effect).toMatch(/TN 6/);
    expect(ctx.disadvantages[0].effect).not.toMatch(/\bGM\b/);
    expect(getDisadvantageDefinition('addiction')?.effect).toMatch(/TN 8/);
    expect(getDisadvantageDefinition('mental-restrictions')?.effect).toMatch(/TN 4/);
  });

  it('builds a blank light fillable sheet context', async () => {
    const { buildBlankCharacterPrintContext, characterPrintBodyClass } = await import(
      '../src/sheets/character-print'
    );
    const ctx = buildBlankCharacterPrintContext() as any;
    expect(ctx.blank).toBe(true);
    expect(ctx.name).toBe('');
    expect(ctx.healthBars).toHaveLength(5);
    expect(ctx.battle.reactions[0].name).toBe('Dive for Cover');
    expect(ctx.stoneDashboard.powerGroups[0].powers[0].paymentTiers).toHaveLength(4);
    expect(characterPrintBodyClass({ blank: true, theme: 'light' })).toContain('is-blank');
  });
});
