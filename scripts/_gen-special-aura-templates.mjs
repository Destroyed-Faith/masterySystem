import { readFileSync, writeFileSync } from 'node:fs';

const tables = JSON.parse(
  readFileSync('d:/Dev/VTT/Mastery System/scripts/_special-aura-tables.json', 'utf8'),
);

const order = [
  'blight',
  'challenge',
  'corrode',
  'disoriented',
  'expose',
  'hex',
  'lacerate',
  'mark',
  'root',
  'ruin',
  'slow',
  'soulburn',
  'sundered',
  'weaken',
];

function titled(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const entries = order.map((key) => {
  const { name, rows } = tables[key];
  const rowLines = rows
    .map((r) => {
      if (r.unavailable) return '        null,';
      return `        { radiusM: ${r.radiusM}, rank: ${r.rank} },`;
    })
    .join('\n');
  return `    make('ab-${key}-aura', '${name}', '${key}', [\n${rowLines}\n    ], '${titled(key)}'),`;
});

const fn = `/** Canonical Special Aura progressions (14 Powers). \`null\` = Unavailable. Source: docs/Rules/Canonical/Active_Buffs.md */
function specialAuraTemplates(): PowerTemplate[] {
    type Row = { radiusM: number; rank: number } | null;

    const make = (
        templateId: string,
        templateName: string,
        special:
            | 'blight'
            | 'challenge'
            | 'corrode'
            | 'disoriented'
            | 'expose'
            | 'hex'
            | 'lacerate'
            | 'mark'
            | 'root'
            | 'ruin'
            | 'slow'
            | 'soulburn'
            | 'sundered'
            | 'weaken',
        table: Row[],
        titled: string,
    ): PowerTemplate => ({
        templateId,
        templateName,
        name: \`Active Buff: \${templateName}\`,
        subfamily: 'special-aura',
        category: 'activeBuff',
        tags: [],
        fluff: \`A moving, indiscriminate \${titled}(X) field centered on its owner. Automatic Special application; owner immune; allies are not. Free Preparation activation; occupies the single Active Buff slot; no maintenance Actions.\`,
        cost: { action: 'attack' },
        roll: { kind: 'none' },
        levels: buildLevels((lvl) => {
            const row = table[lvl - 1];
            if (!row) {
                return activeBuffRow({
                    duration: DURATION_MR_ROUNDS,
                    effectText: \`Not enough PP for a legal **\${templateName}** at this Power Level.\`,
                    mechanics: { specialAuraUnavailable: true, duration: 'masteryRankRounds' },
                });
            }
            return activeBuffRow({
                aoe: {
                    shape: 'aura',
                    radiusM: row.radiusM,
                    targetFilter: 'allCreatures',
                    center: 'self',
                },
                duration: DURATION_MR_ROUNDS,
                effectText: \`Apply **\${titled}(\${row.rank})** automatically to every creature in the Aura (excluding its caster), once per Round.\`,
                specials: [{ key: special, rank: row.rank }],
                mechanics: {
                    activeSpecialAura: {
                        special,
                        rank: row.rank,
                        radiusM: row.radiusM,
                    },
                    duration: 'masteryRankRounds',
                },
            });
        }),
    });

    return [
${entries.join('\n')}
    ];
}
`;

writeFileSync('d:/Dev/VTT/Mastery System/scripts/_special-aura-templates.snippet.ts', fn);
console.log('wrote snippet', entries.length);
