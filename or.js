/* DY SHOP 3D – офроуд рамка за снимка 10×15 с надпис по избор.
   Преглед отпред (2D) и STL на надписа – в координатите на рамката (застава сам на мястото си).
   Ползва геометрията от kc.js (DYKC.geo). Размери в мм. */
(function () {
  'use strict';
  const K = () => window.DYKC;
  const KINDS = [
    { id: 'tread', name: 'Протектор', z: 3, w: 140 },
    { id: 'plate', name: 'Рифелова ламарина', z: 3.6, w: 124 }
  ];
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
    return { blob: K().geo.stlBin(tris, 'offroad nadpis'), name: (g.id === 'tread' ? '1-protektor' : '2-rifelova_lamarina') + '_nadpis_' + (lat(L[0]) || 'moy') + '.stl', frame: (g.id === 'tread' ? '1-protektor_ramka' : '2-rifelova_lamarina_ramka') + '.stl', back: o.m ? '3-gryb_s_planina (3 части)' : '3-gryb_za_snimkata' };
  }

  /* ---- преглед отпред: цялата рамка (и гумата) ---- */
  const shade = (hex, f, add) => {
    const n = parseInt(String(hex || '#777').slice(1).padEnd(6, '0').slice(0, 6), 16);
    const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f + (add || 0))));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function strips(k) { const S = [[-77, -72.5, 77, -54.1, 0], [-91.5, -67, -73.1, 57, 1], [73.1, -67, 91.5, 57, 1]]; if (k === 'plate') S.push([-77, 44.1, 77, 64, 0]); return S; }   // [x0, y0, x1, y1, вертикална] в canvas координати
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
    const vb = [-98, -79, 98, o.g ? 102 : 79], s = Math.min(cv.width / (vb[2] - vb[0]), cv.height / (vb[3] - vb[1]));
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2 - (vb[1] + vb[3]) / 2 * s);
    c.save(); c.shadowColor = '#0006'; c.shadowBlur = 6 * s / dpr; c.shadowOffsetY = 2;
    c.fillStyle = fc; rr(c, -94, -75, 188, 150, 7); c.fill(); c.restore();
    texture(c, g.id, fc);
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
    [[-84, -65], [84, -65], [-84, 62], [84, 62]].forEach(([x, y]) => bolt(c, x, y, fc));
    c.fillStyle = c.strokeStyle = tc; text(c, F, L, g.w, o.bold);
    if (o.g) tire(c);
    return { w: 188, h: 150 };
  }

  window.DYOR = { KINDS, FONTS, MAX1, MAX2, kind, clean, lines, render, stl, lat };
})();
