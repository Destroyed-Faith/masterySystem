import { getTemplate } from '../src/utils/powers/index.ts';
import { renderRange, renderAoe, renderDuration, renderSpecials } from '../src/utils/power-rendering.ts';
const ids = process.argv.slice(2);
for (const id of ids) {
  const t = getTemplate(id);
  if (!t) { console.log(id, 'MISSING'); continue; }
  console.log('==', id, '|', t.name, '| tags', JSON.stringify(t.tags || []), '| fluff:', String(t.fluff || '').slice(0, 140));
  for (const pl of ['1', '2', '3', '4', '8', '10', '16']) {
    const l = t.levels?.[pl];
    if (!l) continue;
    console.log('  PL' + pl, renderRange(l.range), '/', renderAoe(l.aoe), '/', renderDuration(l.duration), '|', renderSpecials(l.specials || []), '|', String(l.effect?.text || '').slice(0, 170).replace(/\n/g, ' '), '| mech', JSON.stringify(l.mechanics || {}).slice(0, 200));
  }
}
