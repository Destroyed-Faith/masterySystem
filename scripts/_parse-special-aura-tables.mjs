import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('C:/Users/navar/Downloads/Active_Buffs.md', 'utf8');
const re =
  /<h3 id="active-buff-([a-z]+)-aura">Active Buff: ([^<]+)<\/h3>[\s\S]*?\| \*\*Level\*\* \|([\s\S]*?)(?=\n\}\}|\n\\page|<h3 )/g;
const out = {};
let m;
while ((m = re.exec(src))) {
  const key = m[1];
  const name = m[2].trim();
  const table = m[3];
  const rows = [];
  for (const line of table.split('\n')) {
    const rm = line.match(
      /^\| \*\*(\d+)\*\* \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (.+) \|$/,
    );
    if (!rm) continue;
    const pl = Number(rm[1]);
    const type = rm[2].trim();
    const aoe = rm[4].trim();
    const effect = rm[6].trim();
    if (/Unavailable/i.test(type)) {
      rows.push({ pl, unavailable: true });
      continue;
    }
    const rad = (aoe.match(/Radius\s+(\d+)\s*m/i) || [])[1];
    const sp = effect.match(/\*\*([A-Za-z]+)\((\d+)\)\*\*/);
    rows.push({
      pl,
      radiusM: Number(rad),
      special: String(sp?.[1] || key).toLowerCase(),
      rank: Number(sp?.[2] || 0),
    });
  }
  out[key] = { name, rows };
}
writeFileSync(
  'd:/Dev/VTT/Mastery System/scripts/_special-aura-tables.json',
  JSON.stringify(out, null, 2),
);
console.log('auras', Object.keys(out).sort().join(', '));
console.log('count', Object.keys(out).length);
for (const [k, v] of Object.entries(out)) {
  const avail = v.rows.filter((r) => !r.unavailable);
  console.log(
    k,
    'unavailable',
    v.rows.filter((r) => r.unavailable).map((r) => r.pl).join(','),
    'sample',
    JSON.stringify(avail[0]),
    '→',
    JSON.stringify(avail[avail.length - 1]),
  );
}
