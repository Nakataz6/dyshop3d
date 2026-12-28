/* DY SHOP 3D – офроуд рамка за снимка 10×15 с надпис по избор.
   Преглед отпред (2D) и STL на надписа – в координатите на рамката (застава сам на мястото си).
   Ползва геометрията от kc.js (DYKC.geo). Размери в мм. */
(function () {
  'use strict';
  const K = () => window.DYKC;
  const KINDS = [
    { id: 'tread', name: 'Протектор', z: 3, w: 140 },
    { id: 'plate', name: 'Рифелова ламарина', z: 3.6, w: 124 },
    { id: 'pitch', name: 'Футболен терен', z: 3, w: 140, sport: 1 },
    { id: 'net', name: 'Футболна мрежа', z: 3, w: 136, sport: 1 }
  ];
  const FILES = { tread: ['1-protektor', '1-protektor_ramka.stl'], plate: ['2-rifelova_lamarina', '2-rifelova_lamarina_ramka.stl'],
    pitch: ['5-teren', '5-teren_ramka.stl + 5-teren_linii.stl'], net: ['6-mrezha', '6-mrezha_ramka.stl + 6-mrezha_topki (2 части)'] };
  const FONTS = ['russo', 'kelly', 'dela', 'rubik', 'unbounded', 'montalt', 'pixel'];
  const MAX1 = 26, MAX2 = 34;
  const Y0 = 46.0, Y1 = 64.3;                     // надписът: между y = -64.3 и -46 (над прореза на гумата)
  const MOUNT = [[-94, 67], [-94, 82], [-84, 90], [-76, 96], [-66, 88], [-56, 95], [-42, 108], [-34, 104], [-20, 124], [-12, 116], [-4, 118],
    [8, 104], [18, 100], [30, 112], [40, 118], [50, 108], [60, 102], [70, 94], [80, 98], [88, 90], [94, 84], [94, 67]];   // y нагоре (мм)
  const kind = id => KINDS.find(k => k.id === id) || KINDS[0];
  const clean = (t, n) => String(t || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sht', ъ: 'a', ь: 'y', ю: 'yu', я: 'ya' };
  const lat = t => Array.from(String(t || '').toLowerCase()).map(ch => TR[ch] ?? ch).join('').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  const fontOf = id => K().font(FONTS.includes(id) ? id : 'russo');

  /* o: { k, a (ред 1), b (ред 2), f (шрифт), up (главни), bold, fc, tc (цветове), g (с гума) } */
  function lines(o) {
    const f = (t, n) => { t = clean(t, n); return o.up !== false ? t.toLocaleUpperCase('bg') : t; };
    return [f(o.a, MAX1), f(o.b, MAX2)].filter(Boolean);
  }
  /* рисува надписа; canvas: y надолу = -y на рамката */
  function text(c, F, L, W, bold) {
    if (!L.length) return;
    const cy = (Y0 + Y1) / 2, rows = L.length === 1 ? [[L[0], 12.5, cy]] : [[L[0], 9.5, cy - 4.4], [L[1], 6.5, cy + 5.2]];
    c.lineJoin = 'round'; c.lineWidth = .5;
    rows.forEach(([t, h, y]) => {
      const m = K().geo.measure(t, F), k = Math.min(h / Math.max(m.a + Math.max(0, m.d), 1), W / Math.max(m.l + m.r, 1));
      c.font = `${F.w} ${100 * k}px "${F.fam}"`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      const x = -(m.r - m.l) / 2 * k, yy = y + (m.a - m.d) / 2 * k;
      c.fillText(t, x, yy); if (bold) c.strokeText(t, x, yy);
    });
  }
  async function ready(o) { await K().ready(fontOf(o.f).id); }

  async function stl(o) {
    if (!window.earcut) throw new Error('earcut');
    await ready(o);
    const g = kind(o.k), F = fontOf(o.f), L = lines(o);
    if (!L.length) throw new Error('няма надпис');
    const M = K().geo.maskBox([-80, Y0 - 3, 80, Y1 + 3], c => text(c, F, L, g.w, o.bold));
    const tris = K().geo.extrude(M, g.z, g.z + 1, []);
    if (!tris.length) throw new Error('празно');
    return { blob: K().geo.stlBin(tris, 'offroad nadpis'), name: FILES[g.id][0] + '_nadpis_' + (lat(L[0]) || 'moy') + '.stl', frame: FILES[g.id][1], back: o.m && !g.sport ? '3-gryb_s_planina (3 части)' : '3-gryb_za_snimkata', stand: o.g ? (g.sport ? '7-stoyka_topka (2 части)' : '4-stoyka_guma') : '' };
  }

  /* ---- преглед отпред: цялата рамка (и гумата) ---- */
  const shade = (hex, f, add) => {
    const n = parseInt(String(hex || '#777').slice(1).padEnd(6, '0').slice(0, 6), 16);
    const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f + (add || 0))));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function strips(k) { const S = [[-72.5, -72.5, 72.5, -54.1, 0], [-91.5, -53.1, -73.1, 54.5, 1], [73.1, -53.1, 91.5, 54.5, 1]]; if (k === 'plate') S.push([-72.5, 44.1, 72.5, 64, 0]); return S; }   // [x0, y0, x1, y1, вертикална] в canvas координати
  const lum = hex => { const n = parseInt(String(hex || '#777').slice(1).padEnd(6, '0').slice(0, 6), 16); return (.3 * (n >> 16 & 255) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255; };
  function texture(c, k, fc) {
    const dark = lum(fc) < .35, up = dark ? 1.9 : .86, ln = dark ? .5 : .7;
    c.save();
    strips(k).forEach(([x0, y0, x1, y1, v]) => {
      c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
      if (k === 'tread') {
        c.fillStyle = dark ? shade(fc, 1, 30) : shade(fc, up); c.strokeStyle = shade(fc, ln); c.lineWidth = .5;
        const L = v ? y1 - y0 : x1 - x0, W = v ? x1 - x0 : y1 - y0, n = Math.floor(L / 11), t = Math.tan(30 * Math.PI / 180);
        for (let i = 0; i <= n; i++) {
          const s = (L - n * 11) / 2 + i * 11;
          for (const side of [1, -1]) {
            const off = side * 2.75, ya = side > 0 ? W / 2 + .8 : 0, yb = side > 0 ? W : W / 2 - .8, cy = W / 2;
            const P = [[s + off - 2.8 + (ya - cy) * t * side, ya], [s + off + 2.8 + (ya - cy) * t * side, ya], [s + off + 2.8 + (yb - cy) * t * side, yb], [s + off - 2.8 + (yb - cy) * t * side, yb]];
            c.beginPath(); P.forEach(([u, w], j) => { const X = v ? x0 + w : x0 + u, Y = v ? y0 + u : y0 + w; j ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); c.stroke();
          }
        }
      } else {
        c.fillStyle = dark ? shade(fc, 1, 26) : shade(fc, .9); c.strokeStyle = shade(fc, ln); c.lineWidth = .35;
        let i = 0;
        for (let gx = x0 - 8; gx < x1 + 8; gx += 8, i++) { let j = 0; for (let gy = y0 - 8; gy < y1 + 8; gy += 8, j++) {
          c.save(); c.translate(gx, gy); c.rotate(((i + j) % 2 ? -45 : 45) * Math.PI / 180);
          c.beginPath(); c.moveTo(-3.6, 0); c.lineTo(0, -1.15); c.lineTo(3.6, 0); c.lineTo(0, 1.15); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
      }
      c.restore();
    });
    c.restore();
  }
  function pitchLines(c) {
    c.save(); c.strokeStyle = '#f4f4f2'; c.lineWidth = 1.2;
    const L = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, -y0); c.lineTo(x1, -y1); c.stroke(); };
    const box = (x0, y0, x1, y1) => { c.strokeRect(Math.min(x0, x1), -Math.max(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); };
    c.beginPath(); c.rect(-200, -200, 400, 400); c.rect(-72.4, -53.4, 144.8, 96.8); c.clip('evenodd');
    c.beginPath(); c.rect(-95, -71, 190, 115.9); c.clip();
    box(-88, -44.6, 88, 70); L(0, -44.6, 0, 70); c.beginPath(); c.arc(0, -5, 58, 0, 7); c.stroke();
    for (const s of [1, -1]) {
      box(s * 88, -19, s * 74, 29); box(s * 88, -6, s * 82, 16); c.lineWidth = 1; box(s * 88, -1, s * 91.6, 11); c.lineWidth = 1.2;
      for (const y of [70, -44.6]) { c.beginPath(); c.arc(s * 88, -y, 4.5, 0, 7); c.stroke(); }
    }
    c.restore();
  }
  function netTex(c, fc) {
    const dark = lum(fc) < .35;
    c.save(); c.strokeStyle = dark ? shade(fc, 1, 34) : shade(fc, .82); c.lineWidth = 1;
    strips('tread').forEach(([x0, y0, x1, y1]) => {
      c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
      for (let k = -260; k < 260; k += 7) { c.beginPath(); c.moveTo(x0 - 5, k + x0 - 5); c.lineTo(x1 + 5, k + x1 + 5); c.moveTo(x0 - 5, k - x0 + 5); c.lineTo(x1 + 5, k - x1 - 5); c.stroke(); }
      c.restore();
    });
    c.restore();
  }
  function ballIcon(c, x, y, r) {
    c.save(); c.fillStyle = '#f4f4f2'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.clip();
    const pg = (cx, cy, rr, rot) => { c.beginPath(); for (let i = 0; i < 5; i++) { const a = (rot + 72 * i) * Math.PI / 180; c.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } c.closePath(); c.fill(); };
    c.fillStyle = '#1b1b1e'; pg(x, y, r * .36, -90);
    for (let i = 0; i < 5; i++) { const a = (-90 + 72 * i + 36) * Math.PI / 180; pg(x + r * .95 * Math.cos(a), y + r * .95 * Math.sin(a), r * .32, (-90 + 72 * i + 36) + 180); }
    c.restore();
    c.save(); c.strokeStyle = '#0003'; c.lineWidth = r * .06; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.restore();
  }
  function bolt(c, x, y, fc) {
    c.fillStyle = shade(fc, .7); c.beginPath(); c.arc(x, y, 6.5, 0, 7); c.fill();
    c.fillStyle = shade(fc, 1.35); c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(x + 4.6 * Math.cos(a), y + 4.6 * Math.sin(a)); } c.closePath(); c.fill();
    c.fillStyle = shade(fc, .5); c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill();
  }
  function tire(c) {
    const R = 50, top = 66, H = 32;
    c.save();
    c.fillStyle = '#1b1c1f'; rr(c, -R, top, 2 * R, H, 7); c.fill();
    c.clip();
    c.fillStyle = '#2c2e33';
    for (let i = -5; i <= 5; i++) { const x = i * 9.4 - 3.2; rr(c, x, top + 2.5, 6.4, 12.5, 1.2); c.fill(); rr(c, x + 4.7, top + 17, 6.4, 12.5, 1.2); c.fill(); }
    const g = c.createLinearGradient(-R, 0, R, 0); g.addColorStop(0, '#0008'); g.addColorStop(.2, '#0000'); g.addColorStop(.8, '#0000'); g.addColorStop(1, '#0008');
    c.fillStyle = g; rr(c, -R, top, 2 * R, H, 7); c.fill();
    c.restore();
  }
  /* photo – по желание: картинка (снимката на клиента) – показва се само тук */
  async function render(cv, o, photo) {
    await ready(o);
    const g = kind(o.k), F = fontOf(o.f), L = lines(o), fc = o.fc || '#2b2d33', tc = o.tc || '#f2a516';
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = cv.clientWidth || 300, ch = cv.clientHeight || 240;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    const vb = [-98, -79, 98, o.g ? (g.sport ? 158 : 102) : 79], s = Math.min(cv.width / (vb[2] - vb[0]), cv.height / (vb[3] - vb[1]));
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2 - (vb[1] + vb[3]) / 2 * s);
    c.save(); c.shadowColor = '#0006'; c.shadowBlur = 6 * s / dpr; c.shadowOffsetY = 2;
    c.fillStyle = fc; rr(c, -94, -75, 188, 150, 7); c.fill(); c.restore();
    if (g.id === 'pitch') pitchLines(c); else if (g.id === 'net') netTex(c, fc); else texture(c, g.id, fc);
    /* снимката (прозорец 140 × 92) */
    c.save(); rr(c, -70, -51, 140, 92, .6); c.clip();
    if (photo && photo.width) {
      const k = Math.max(148 / photo.width, 100 / photo.height), w = photo.width * k, h = photo.height * k;
      c.drawImage(photo, -w / 2, -5 - h / 2, w, h);
    } else {
      const gr = c.createLinearGradient(0, -51, 0, 41); gr.addColorStop(0, '#8fb7d9'); gr.addColorStop(.55, '#d9e4c8'); gr.addColorStop(.56, '#7c8f4e'); gr.addColorStop(1, '#4f5f2e');
      c.fillStyle = gr; c.fillRect(-70, -51, 140, 92);
      c.fillStyle = '#ffffffcc'; c.font = '600 7px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('📷 твоята снимка', 0, -2);
    }
    c.restore();
    c.strokeStyle = shade(fc, .5); c.lineWidth = 1.6; c.strokeRect(-70.8, -51.8, 141.6, 93.6);
    if (g.id === 'plate') { c.fillStyle = shade(fc, 1.12); rr(c, -66, 45, 132, 20.5, 3); c.fill(); }
    [[-84, -65], [84, -65], [-84, 62], [84, 62]].forEach(([x, y]) => g.id === 'net' ? ballIcon(c, x, y, 7.5) : g.id === 'pitch' ? (c.fillStyle = shade(fc, .88), c.beginPath(), c.arc(x, y, 4.2, 0, 7), c.fill()) : bolt(c, x, y, fc));
    c.fillStyle = c.strokeStyle = tc; text(c, F, L, g.w, o.bold);
    if (o.g) { if (g.sport) ballIcon(c, 0, 111, 45); else tire(c); }
    return { w: 188, h: 150 };
  }

  /* ---- всичко за поръчката в един ZIP: надпис + рамка + гръб + стойка + упътване ---- */
  const PARTS = { tread: ['1-protektor_ramka.stl'], plate: ['2-rifelova_lamarina_ramka.stl'],
    pitch: ['5-teren_ramka.stl', '5-teren_linii.stl'], net: ['6-mrezha_ramka.stl', '6-mrezha_topki_1-byalo.stl', '6-mrezha_topki_2-cherno.stl'] };
  function partList(o) {
    const g = kind(o.k), f = PARTS[g.id].slice();
    const back = o.m && !g.sport ? ['3-gryb_s_planina_1-osnova.stl', '3-gryb_s_planina_2-planina.stl', '3-gryb_s_planina_3-snyag.stl'] : ['3-gryb_za_snimkata.stl'];
    const st = o.g ? (g.sport ? ['7-stoyka_topka_1-byalo.stl', '7-stoyka_topka_2-cherni_petoagalnitsi.stl'] : ['4-stoyka_guma.stl']) : [];
    return { frame: f, back, stand: st };
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {                    /* без компресия (STORE), имена в UTF-8 */
    const enc = new TextEncoder(), chunks = [], dir = []; let off = 0;
    for (const [name, data] of files) {
      const nm = enc.encode(name), crc = crc32(data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(12, 0x5C21, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
      chunks.push(new Uint8Array(h.buffer), nm, data);
      const d = new DataView(new ArrayBuffer(46));
      d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x0800, true); d.setUint16(14, 0x5C21, true);
      d.setUint32(16, crc, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nm.length, true); d.setUint32(42, off, true);
      dir.push(new Uint8Array(d.buffer), nm);
      off += 30 + nm.length + data.length;
    }
    const size = dir.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...chunks, ...dir, new Uint8Array(e.buffer)], { type: 'application/zip' });
  }
  async function bundle(o, base) {
    const t = await stl(o), g = kind(o.k), P = partList(o), all = [...P.frame, ...P.back, ...P.stand];
    /* надписът е слят с рамката: един STL (буквите влизат 0.4 мм в рамката) */
    const F = fontOf(o.f), TL = lines(o);
    const txt = K().geo.extrude(K().geo.maskBox([-80, Y0 - 3, 80, Y1 + 3], c => text(c, F, TL, g.w, o.bold)), g.z - .4, g.z + 1, []);
    const merged = P.frame[0].replace('.stl', '_s_nadpis_' + (lat(TL[0]) || 'moy') + '.stl');
    const got = await Promise.all(all.map(async f => {
      const r = await fetch((base || 'stl/ramki/') + f + '?v=2', { cache: 'force-cache' });
      if (!r.ok) throw new Error('липсва ' + f);
      const u = new Uint8Array(await r.arrayBuffer());
      if (f !== P.frame[0]) return [f, u];
      return [merged, new Uint8Array(await K().geo.stlBin(K().parseSTL(u.buffer).concat(txt), 'DY ramka s nadpis').arrayBuffer())];
    }));
    const L = lines(o), readme = [
      'DY SHOP 3D – рамка за снимка 10×15: ' + L.join(' / '), '',
      'ПРЕДНА ЧАСТ (лицето нагоре, без подпори)' + (P.frame.length > 1 ? ' – отвори тези файлове ЗАЕДНО в Bambu Studio → „Да“ (един обект с части):' : ':'),
      '   ' + merged + '   ← рамката с надписа (слети в един файл)', ...P.frame.slice(1).map(f => '   ' + f),
      P.frame.length > 1 ? '   Дай цвят на всяка част (' + (g.id === 'pitch' ? 'линии – бял' : 'топки – бяло и черно') + ').' : '',
      '   Надписът е част от рамката. За друг цвят: оцвети буквите с четката (Color painting) – буквите са 1 мм над рамката.', '',
      'ГРЪБ (щифтовете нагоре):', ...P.back.map(f => '   ' + f), P.back.length > 1 ? '   Трите заедно → „Да“ → основа, планина, сняг в различни цветове. Печата се с планината надолу.' : '', '',
      ...(P.stand.length ? ['СТОЙКА (легнала, без подпори, 10–15 % пълнеж):', ...P.stand.map(f => '   ' + f), P.stand.length > 1 ? '   Двете заедно → „Да“ → бяло + черно.' : '', ''] : []),
      'Сглобяване: снимката в гнездото на гърба → рамката отгоре (щифтовете щракват) → долния ръб в стойката.'
    ].join('\r\n');
    const files = [...got, ['ПРОЧЕТИ-МЕ.txt', new TextEncoder().encode('\ufeff' + readme)]];
    return { blob: zip(files), name: 'DY_ramka_' + (lat(L.join('_')) || 'moy').slice(0, 40) + '.zip', count: files.length - 1 };
  }

  /* ---- 3D: сглобена рамка (рамка + части + надпис + снимка + гръб) в стойката ---- */
  const stlCache = {};
  const loadSTL = (f, base) => stlCache[f] || (stlCache[f] = fetch((base || 'stl/ramki/') + f + '?v=2', { cache: 'force-cache' })
    .then(r => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }).then(b => K().parseSTL(b)).catch(e => { delete stlCache[f]; throw e; }));
  function textTris(o) {
    const g = kind(o.k), F = fontOf(o.f), L = lines(o);
    if (!L.length) return [];
    return K().geo.extrude(K().geo.maskBox([-80, Y0 - 3, 80, Y1 + 3], c => text(c, F, L, g.w, o.bold)), g.z, g.z + 1, []);
  }
  function slab(x0, y0, x1, y1, z0, z1) {
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    return [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]].map(t => t.map(i => v[i]));
  }
  async function mesh3d(o, base) {
    await ready(o);
    const g = kind(o.k), P = partList(o), fc = o.fc || '#2b2d33', tc = o.tc || '#f2a516', W = '#f4f4f2', B = '#1b1b1e';
    const sport = !!g.sport, top = sport ? 82 : 32;                  // горе на стойката (топка / гума)
    const th = 78 * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th);
    const sb = [-9 * Math.sin(12 * Math.PI / 180) + 1.5, top - 9 * Math.cos(12 * Math.PI / 180) + .2];
    const yb = -75 * ct - 2.5 * st, zb = -75 * st + 2.5 * ct, ty = sb[0] - yb, tz = sb[1] - zb;
    /* рамка: наклонена назад и пъхната в прореза; после (x, y, z) → (x, z, -y): Y нагоре, Z към нас */
    const fr = zo => T => T.map(t => t.map(([x, y, z]) => { z += zo; const Y = y * ct - z * st + ty, Z = y * st + z * ct + tz; return [x, Z, -Y]; }));
    const sw = T => T.map(t => t.map(([x, y, z]) => [x, z, -y]));
    const colFor = f => /linii|topki_1|byalo/.test(f) ? W : /topki_2|cherno|cherni/.test(f) ? B : /planina_2/.test(f) ? '#6f7480' : /snyag/.test(f) ? W : /guma/.test(f) ? '#1f1f22' : fc;
    const all = await Promise.all([...P.frame, ...P.back, ...P.stand].map(f => loadSTL(f, base).then(T => [f, T])));
    const parts = [];
    all.forEach(([f, T]) => {
      if (P.frame.includes(f)) parts.push({ tris: fr(2)(T), c: colFor(f) });
      else if (P.back.includes(f)) parts.push({ tris: fr(0)(T), c: /planina_2|snyag/.test(f) ? colFor(f) : fc });
      else parts.push({ tris: sw(T), c: colFor(f) });
    });
    parts.push({ tris: fr(2)(textTris(o)), c: tc });
    parts.push({ tris: fr(0)(slab(-74, -45, 74, 55, 1.5, 1.8)), c: '#9cc3e6' });
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    parts.forEach(q => q.tris.forEach(t => t.forEach(v => { for (let k = 0; k < 3; k++) { if (v[k] < a[k]) a[k] = v[k]; if (v[k] > b[k]) b[k] = v[k]; } })));
    return { parts, ctr: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dims: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] };
  }

  window.DYOR = { mesh3d, bundle, partList, FILES, KINDS, FONTS, MAX1, MAX2, kind, clean, lines, render, stl, lat };
})();
