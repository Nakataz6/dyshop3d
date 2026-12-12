// Тегли новите (криптирани) поръчки от ntfy.sh и ги пази в orders.json.
// Поръчките остават заключени – само DY Контрол с паролата може да ги прочете.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const data = JSON.parse(readFileSync('data.json', 'utf8'));
const topic = data.orders && data.orders.topic;
if (!topic) { console.log('Поръчките не са включени.'); process.exit(0); }
const ords = existsSync('orders.json') ? JSON.parse(readFileSync('orders.json', 'utf8')) : {};
ords.list = Array.isArray(ords.list) ? ords.list : []; ords.gone = ords.gone || []; ords.last = ords.last || 0; ords.lastIds = ords.lastIds || [];
const known = new Set([...ords.list.map(o => o.id), ...ords.gone, ...ords.lastIds]);
const since = ords.last ? String(ords.last) : '12h';
const r = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}/json?poll=1&since=${since}`);
if (!r.ok) throw new Error('ntfy ' + r.status);
let n = 0;
for (const l of (await r.text()).split('\n')) {
  let m; try { m = JSON.parse(l); } catch { continue; }
  if (m.event !== 'message' || !/^dy1z?\./.test(m.message || '')) continue;
  if (m.time > ords.last) { ords.last = m.time; ords.lastIds = []; }
  if (m.time === ords.last && !ords.lastIds.includes(m.id)) ords.lastIds.push(m.id);
  if (known.has(m.id)) continue;
  known.add(m.id); ords.list.push({ id: m.id, time: m.time, enc: m.message, st: 'new' }); n++;
}
ords.list.sort((a, b) => b.time - a.time);
if (n || !existsSync('orders.json')) writeFileSync('orders.json', JSON.stringify(ords) + '\n');
console.log('Нови поръчки:', n);
