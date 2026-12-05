import { readFileSync, writeFileSync } from 'fs';
const a = JSON.parse(readFileSync('scripts/_batch9j-aura-check.json', 'utf8'));
const sps = [...new Set(a.results.map((r) => r.special))];
const L = [];
L.push('| Aura | ' + Array.from({ length: 16 }, (_, i) => 'PL' + (i + 1)).join(' | ') + ' | Canonical = recompute = JSON = template | Runtime ID |');
L.push('|---|' + Array.from({ length: 16 }, () => ':--:').join('|') + '|---|---|');
for (const sp of sps) {
  const rs = a.results.filter((r) => r.special === sp);
  const cells = rs.map((r) => (r.canonical.available ? `**${r.canonical.rank}**@${r.canonical.radiusM}m` : '—'));
  const ok = rs.every((r) => r.status === 'MATCH') ? 'MATCH (16/16)' : 'MISMATCH: ' + rs.filter((r) => r.status !== 'MATCH').map((r) => 'PL' + r.pl).join(',');
  L.push(`| ${sp[0].toUpperCase() + sp.slice(1)} Aura | ${cells.join(' | ')} | ${ok} | \`ab-${sp}-aura\` |`);
}
L.push('');
L.push('Legend: **X**@Rm = Special(X) at radius R m as printed in Canonical `Active_Buffs.md` (parsed independently per `<h3 id="active-buff-…-aura">` table); — = Unavailable (template carries `specialAuraUnavailable: true`, no `activeSpecialAura` payload). Recompute = printed PP formula (×1.0; radius 2 m PL 1–8 / 3 m PL 9–16; Ruin 2 m fixed; Root(1) invalid; budget 40 + 30·(PL−1)). Source: `scripts/_batch9j-aura-check.json`.');
writeFileSync('scripts/_batch9j-appendix-b.md', L.join('\n') + '\n');
console.log('ok', sps.length);
