const C = globalThis.crypto.subtle;
const b64u = b => { let s = ''; b = new Uint8Array(b); for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function squeeze(bytes, how) { if (typeof CompressionStream == 'undefined') return null; return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new (how ? CompressionStream : DecompressionStream)('deflate-raw'))).arrayBuffer()); }
/* клиент */
async function seal(pubB64, obj) {
  const pub = await C.importKey('raw', ub64u(pubB64), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const eph = await C.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
  const k = await C.deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  let pt = new TextEncoder().encode(JSON.stringify(obj)), tag = 'dy1';
  const z = await squeeze(pt, 1).catch(() => null); if (z && z.length < pt.length) { pt = z; tag = 'dy1z'; }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await C.encrypt({ name: 'AES-GCM', iv }, k, pt);
  return [tag, b64u(await C.exportKey('raw', eph.publicKey)), b64u(iv), b64u(ct)].join('.');
}
/* админ */
async function makeKeys(pass) {
  const kp = await C.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
  const pkcs8 = new Uint8Array(await C.exportKey('pkcs8', kp.privateKey));
  return { pub: b64u(await C.exportKey('raw', kp.publicKey)), key: await wrap(pkcs8, pass), pkcs8: b64u(pkcs8) };
}
async function passKey(pass, salt) {
  const base = await C.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return C.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function wrap(bytes, pass) { const s = crypto.getRandomValues(new Uint8Array(16)), i = crypto.getRandomValues(new Uint8Array(12)); return { s: b64u(s), i: b64u(i), c: b64u(await C.encrypt({ name: 'AES-GCM', iv: i }, await passKey(pass, s), bytes)) }; }
async function unwrap(w, pass) { return b64u(await C.decrypt({ name: 'AES-GCM', iv: ub64u(w.i) }, await passKey(pass, ub64u(w.s)), ub64u(w.c))); }
async function open(pkcs8B64, msg) {
  const [tag, e, iv, ct] = msg.split('.');
  const priv = await C.importKey('pkcs8', ub64u(pkcs8B64), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
  const epk = await C.importKey('raw', ub64u(e), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const k = await C.deriveKey({ name: 'ECDH', public: epk }, priv, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let pt = new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: ub64u(iv) }, k, ub64u(ct)));
  if (tag === 'dy1z') pt = await squeeze(pt, 0);
  return JSON.parse(new TextDecoder().decode(pt));
}
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
const ks = await makeKeys('test-parola');
const topic = 'dyshop3d-test' + Math.random().toString(36).slice(2, 12);
mkdirSync('/tmp/w', { recursive: true });
writeFileSync('/tmp/w/data.json', JSON.stringify({ orders: { topic, pub: ks.pub } }));
const msg = await seal(ks.pub, { k: 'cart', n: 'Тест', p: '0888', t: 'Здравей! Тестова поръчка' });
const r = await fetch('https://ntfy.sh/' + topic, { method: 'POST', body: msg });
console.log('post', r.status, (await r.json()).id);
let n = 0;
for (let i = 0; i < 6 && !n; i++) {
  await new Promise(ok => setTimeout(ok, 5000));
  execSync('node ' + process.cwd() + '/tools/pull-orders.mjs', { cwd: '/tmp/w', stdio: 'inherit' });
  n = JSON.parse(readFileSync('/tmp/w/orders.json', 'utf8')).list.length;
}
const o = JSON.parse(readFileSync('/tmp/w/orders.json', 'utf8'));
const d = o.list[0] ? await open(await unwrap(ks.key, 'test-parola'), o.list[0].enc) : null;
console.log(`::notice::E2E list=${o.list.length} decrypted=${d && d.t}`);
execSync('node ' + process.cwd() + '/tools/pull-orders.mjs', { cwd: '/tmp/w', stdio: 'inherit' });
console.log('::notice::second run list=' + JSON.parse(readFileSync('/tmp/w/orders.json', 'utf8')).list.length);
