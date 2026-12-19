/* DY SHOP 3D – стойка с име: табела с името (контур + букви), плочка с емблема и основа с надпис.
   Частите влизат в процепи на основата – без лепило. Ползва геометрията от kc.js (DYKC.geo). */
(function () {
  'use strict';
  const K = () => window.DYKC;
  /* размери в мм */
  let H = 16, D = 16, M = 8;                                                   // височина на основата и краищата – регулират се (layout ги слага)
  const T = 5, TOP = 1.2, OUT = 4, CL = .25, SW = T + 2 * CL;  // процепите минават през основата – частите стъпват на масата
  const MT = 1, FS = 13, BACK = 6, G = 8, BEDMAX = 248;      // основа: височина, вграден надпис, предна ивица, отзад, краища, между частите
  const CAPS = [34, 30, 26, 22];
  const EMB = [
    { id: 'none', name: 'Без плочка', ic: '✕' },
    { id: 'star', name: 'Звезда', ic: '★' },
    { id: 'heart', name: 'Сърце', ic: '♥' },
    { id: 'ball', name: 'Топка', ic: '⚽' },
    { id: 'crown', name: 'Корона', ic: '👑' },
    { id: 'initial', name: 'Букви', ic: 'AБ' },
    { id: 'num', name: 'Номер', ic: '10' }
  ];
  const MAXN = 12, MAXM = 40;
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  /* букви за плочката: до 4 знака (букви, цифри, & . -) */
  const lettersOf = s => Array.from(clean(s, 12).replace(/[^\p{L}\p{N}&.\-]/gu, '')).slice(0, 4).join('');
  const emb = id => EMB.find(e => e.id === id) || EMB[1];
  const fontOf = id => K().font(id || 'russo');
  const fcss = (F, px) => `${F.w} ${px}px "${F.fam}"`;

  /* ---- разположение на всичко в мм ---- */
  function layout(o) {
    H = D = Math.min(30, Math.max(12, Math.round(+o.bh || 16)));      // височина на основата (процепите минават през нея)
    M = 8 + Math.min(30, Math.max(0, Math.round(+o.bx || 0)));        // основата излиза наляво и надясно
    const F = fontOf(o.font), up = o.up !== false;
    const name = (up ? clean(o.name, MAXN).toLocaleUpperCase('bg') : clean(o.name, MAXN)) || 'ИМЕ';
    const motto = clean(o.motto, MAXM);
    const e = emb(o.emb), tile = e.id !== 'none';
    const m = K().geo.measure(name, F);                 // при 100px
    const TW = Math.min(90, Math.max(50, Math.round(+o.tw || 60)));   // ширина на плочката (регулира се)
    const TV = Math.min(100, Math.max(45, Math.round(+o.th || 62)));  // видима височина на плочката (регулира се)
    const maxPW = BEDMAX - 2 * M - (tile ? TW + G : 0);
    let k = 0;
    for (const cap of CAPS) { k = cap / Math.max(m.a, 1); if ((m.l + m.r) * k + 2 * OUT <= maxPW) break; }
    k = Math.min(k, (maxPW - 2 * OUT) / Math.max(m.l + m.r, 1));
    const tw = (m.l + m.r) * k, a = m.a * k, d = Math.max(0, m.d * k);
    const PW = tw + 2 * OUT;                            // ширина на табелата
    const vb = OUT + a;                                 // основна линия на буквите (отгоре = 0)
    const eb = vb + d + OUT;                            // долу, където табелата излиза от основата
    const P = { name, F, size: 100 * k, x: OUT + m.l * k, vb, PW, eb, PH: eb + D, bar: [OUT * .5, vb - Math.min(a * .35, 10), PW - OUT * .5, eb + D] };
    const BL = M + (tile ? TW + G : 0) + PW + M, BD = BACK + SW + 3 + FS;
    const sv0 = BACK;                                    // процепите (отзад напред)
    const px0 = M + (tile ? TW + G : 0);                 // табелата започва тук (по дължина)
    const XB = tile ? Math.round(Math.max(0, (TV - 50) * .32 + (TW - 60) * .12)) : 0;   // по-голяма плочка → по-дълбока опора отзад
    const B = { BL, BD, XB, XL: M + TW + G / 2, sv0, slots: [[px0 + P.bar[0] - .3, P.bar[2] + px0 + .3]], motto, mu: [M, 2.5, BL - M, H - 2.5] };          // надписът е на предната стена (отгоре надолу)
    let Tl = null;
    if (tile) {                                         // плочка: 3 звездички отгоре, емблема, надпис отдолу
      const tt = clean(o.tt, 10), x = String(o.x || ''), st3 = x.includes('s'), ring = x.includes('r');
      const top = st3 ? 17 : 4, bot = tt ? TV - 17 : TV - 4;
      let s = Math.min(Math.max(42, Math.min(TW, TV) * .72), bot - top, TW - 14); if (ring) s = Math.min(s, bot - top - 7, TW - 20);
      Tl = { e, x0: M, PH: TV + D, cx: TW / 2, cy: (top + bot) / 2 + (st3 || tt ? 0 : 1), s, tt, st3, ring, num: clean(o.num, 3).replace(/\D/g, '') || '10', lt: lettersOf(o.lt) };
    }
    if (Tl) B.slots.unshift([M - .3, M + TW + .3]);
    return { o, F, P, B, Tl, tile, TW, TV, H, M };
  }

  /* ---- рисуване (мм; canvas е мащабиран) ---- */
  const rrect = (c, x0, y0, x1, y1, r, sq) => {   // sq – долните ъгли са прави
    c.beginPath(); c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.arcTo(x1, y0, x1, y0 + r, r);
    if (sq) { c.lineTo(x1, y1); c.lineTo(x0, y1); } else { c.lineTo(x1, y1 - r); c.arcTo(x1, y1, x1 - r, y1, r); c.lineTo(x0 + r, y1); c.arcTo(x0, y1, x0, y1 - r, r); }
    c.lineTo(x0, y0 + r); c.arcTo(x0, y0, x0 + r, y0, r); c.closePath();
  };
  function nameText(c, L) { c.font = fcss(L.F, L.P.size); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; }
  function plateBody(c, L) {
    const P = L.P;
    nameText(c, L); c.lineJoin = 'round'; c.lineWidth = OUT * 2;
    c.strokeText(P.name, P.x, P.vb); c.fillText(P.name, P.x, P.vb);
    const [x0, y0, x1, y1] = P.bar; rrect(c, x0, y0, x1, y1, 3, true); c.fill();
  }
  function plateTop(c, L) { nameText(c, L); c.fillText(L.P.name, L.P.x, L.P.vb); }
  function tileBody(c, L) { const TW = L.TW; rrect(c, 0, 0, TW, L.Tl.PH, 7, true); c.fill(); }
  function star(c, cx, cy, R, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; c.lineTo(cx + rr * Math.cos(q), cy + rr * Math.sin(q)); } c.closePath(); }
  function ngon(c, cx, cy, r, n, rot) { c.beginPath(); for (let i = 0; i < n; i++) { const q = rot + i * 2 * Math.PI / n; c.lineTo(cx + r * Math.cos(q), cy + r * Math.sin(q)); } c.closePath(); }
  function tileTop(c, L) {
    const Tl = L.Tl, TW = L.TW, TV = L.TV;
    c.save(); embDraw(c, L); c.restore();
    if (Tl.ring) { c.lineWidth = 1.8; c.beginPath(); c.arc(Tl.cx, Tl.cy, Tl.s / 2 + 3.2, 0, Math.PI * 2); c.stroke(); }
    if (Tl.st3) [[TW / 2 - TW / 4, 10.5, 4.2], [TW / 2, 9, 5.2], [TW / 2 + TW / 4, 10.5, 4.2]].forEach(([x, y, r]) => { star(c, x, y, r, r * .45); c.fill(); });
    if (Tl.tt) {
      const m = K().geo.measure(Tl.tt, L.F), y0 = TV - 15, y1 = TV - 4;
      const k = Math.min((y1 - y0) / Math.max(m.a + Math.max(0, m.d), 1), (TW - 9) / Math.max(m.l + m.r, 1));
      c.font = fcss(L.F, 100 * k); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
      c.fillText(Tl.tt, TW / 2 - (m.r - m.l) / 2 * k, (y0 + y1) / 2 + (m.a - m.d) / 2 * k);
    }
  }
  function embDraw(c, L) {
    const { e, cx, cy, s } = L.Tl, R = s / 2;
    if (e.id === 'star') { star(c, cx, cy + 1.5, R * 1.08, R * .46); c.fill(); return; }
    if (e.id === 'heart') {
      c.beginPath(); const w = R * 1.05, y0 = cy - R * .55;
      c.moveTo(cx, cy + R * .95);
      c.bezierCurveTo(cx - w * .2, cy + R * .6, cx - w, cy + R * .15, cx - w, y0 + R * .05);
      c.bezierCurveTo(cx - w, y0 - R * .5, cx - w * .2, y0 - R * .55, cx, y0 + R * .05);
      c.bezierCurveTo(cx + w * .2, y0 - R * .55, cx + w, y0 - R * .5, cx + w, y0 + R * .05);
      c.bezierCurveTo(cx + w, cy + R * .15, cx + w * .2, cy + R * .6, cx, cy + R * .95);
      c.fill(); return;
    }
    if (e.id === 'ball') {           // бяла топка с „прозорци“ в цвета на плочката
      c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
      c.save(); c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
      const p = R * .34; ngon(c, cx, cy, p, 5, -Math.PI / 2); c.fill();
      c.lineWidth = 1.3; c.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const q = -Math.PI / 2 + i * 2 * Math.PI / 5, vx = cx + p * Math.cos(q), vy = cy + p * Math.sin(q);
        const ox = cx + R * .98 * Math.cos(q), oy = cy + R * .98 * Math.sin(q);
        c.beginPath(); c.moveTo(vx, vy); c.lineTo(cx + R * .62 * Math.cos(q), cy + R * .62 * Math.sin(q)); c.stroke();
        ngon(c, ox, oy, p * .95, 5, q + Math.PI); c.fill();
      }
      c.restore();
      c.lineWidth = 1.6; c.beginPath(); c.arc(cx, cy, R - .8, 0, Math.PI * 2);   // ръбът да остане цял
      c.save(); c.globalCompositeOperation = 'source-over'; c.stroke(); c.restore();
      return;
    }
    if (e.id === 'crown') {
      const w = R * 1.1, b = cy + R * .55, t = cy - R * .55;
      c.beginPath(); c.moveTo(cx - w, b); c.lineTo(cx - w, t + R * .2); c.lineTo(cx - w * .5, cy - R * .05); c.lineTo(cx, t - R * .05);
      c.lineTo(cx + w * .5, cy - R * .05); c.lineTo(cx + w, t + R * .2); c.lineTo(cx + w, b); c.closePath(); c.fill();
      [[-w, t + R * .2], [0, t - R * .05], [w, t + R * .2]].forEach(([dx, y]) => { c.beginPath(); c.arc(cx + dx, y - R * .1, R * .13, 0, Math.PI * 2); c.fill(); });
      rrect(c, cx - w, b + R * .12, cx + w, b + R * .36, 1.2); c.fill();
      return;
    }
    /* буква или номер в кръг */
    const txt = e.id === 'num' ? L.Tl.num : (L.Tl.lt || (L.P.name.match(/[\p{L}\p{N}]/u) || ['A'])[0]);
    const wide = Array.from(txt).length > 2;           // 3–4 букви: без кръг, през цялата плочка
    if (!wide) { c.lineWidth = 2.6; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke(); }
    const m = K().geo.measure(txt, L.F), hh = wide ? R * (L.Tl.ring ? 1 : 1.25) : R * 1.05, ww = wide ? (L.Tl.ring ? R * 1.75 : L.TW - 10) : R * 1.45;
    const k = Math.min(hh / Math.max(m.a + Math.max(0, m.d), 1), ww / Math.max(m.l + m.r, 1));
    c.font = fcss(L.F, 100 * k); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.fillText(txt, cx - (m.r - m.l) / 2 * k, cy + (m.a - m.d) / 2 * k);
  }
  function baseBody(c, L) {                 // основата с процепите
    const B = L.B;
    rrect(c, 0, 0, B.BL, B.BD, 5); c.fill();
    if (B.XB) { rrect(c, 0, -B.XB, B.XL, B.BD, 5); c.fill(); c.fillRect(B.XL - 6, -.01, 6, 6); }   // опората на плочката – назад
    c.save(); c.globalCompositeOperation = 'destination-out';
    B.slots.forEach(([u0, u1]) => c.fillRect(u0, B.sv0, u1 - u0, SW));
    if (B.motto) c.fillRect(5, B.BD - MT, B.BL - 10, MT + 1);   // място за предната „кожа“ с вградения надпис
    c.restore();
  }
  /* предната стена (1 мм) с дупки за буквите – буквите влизат в тях и са на едно ниво със стената */
  function skin(c, L) {
    c.fillRect(5, 0, L.B.BL - 10, H);
    c.save(); c.globalCompositeOperation = 'destination-out'; mottoText(c, L); c.restore();
  }
  function mottoText(c, L) {
    const B = L.B, [x0, y0, x1, y1] = B.mu, m = K().geo.measure(B.motto, L.F);
    const k = Math.min((y1 - y0) / Math.max(m.a + Math.max(0, m.d), 1), (x1 - x0) / Math.max(m.l + m.r, 1), (H - 6) / Math.max(m.a, 1));
    c.font = fcss(L.F, 100 * k); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    c.fillText(B.motto, (x0 + x1) / 2 - (m.r - m.l) / 2 * k, (y0 + y1) / 2 + (m.a - m.d) / 2 * k);
  }

  /* ---- 3D ---- */
  const G3 = () => K().geo;
  const ext = (box, fn, z0, z1, tris, solid) => { const M = G3().maskBox(box, fn); if (solid) fillHoles(M); return G3().extrude(M, z0, z1, tris || []); };
  /* дупките в буквите (О, Р, А…) – запълваме ги, табелата да е плътна */
  function fillHoles(M) {
    const { a, W, H: HH } = M, out = new Uint8Array(W * HH), st = [];
    for (let x = 0; x < W; x++) st.push(x, (HH - 1) * W + x);
    for (let y = 0; y < HH; y++) st.push(y * W, y * W + W - 1);
    while (st.length) { const i = st.pop(); if (out[i] || a[i] >= .5) continue; out[i] = 1; const x = i % W;
      if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (i >= W) st.push(i - W); if (i < W * (HH - 1)) st.push(i + W); }
    for (let i = 0; i < W * HH; i++) if (!out[i] && a[i] < .5) a[i] = 1;
  }
  async function ready(o) { await K().ready(o.font || 'russo'); }
  /* части за печат: всяка легнала, z нагоре */
  function parts(L) {
    const P = L.P, B = L.B, pb = [-1, -1, P.PW + 1, P.PH + 1];
    const plate = { body: ext(pb, c => plateBody(c, L), 0, T, null, 1), top: ext(pb, c => plateTop(c, L), T, T + TOP) };
    let tile = null;
    if (L.tile) { const TW = L.TW, tb = [-1, -1, TW + 1, L.Tl.PH + 1]; tile = { body: ext(tb, c => tileBody(c, L), 0, T), top: ext(tb, c => tileTop(c, L), T, T + TOP) }; }
    const bb = [-1, -1 - B.XB, B.BL + 1, B.BD + 1];
    const fb = [-1, -1, B.BL + 1, H + 1], onFront = tris => tris.map(t => t.map(v => [v[0], -B.BD + MT - v[2], H + v[1]]));
    const body = ext(bb, c => baseBody(c, L), 0, H);
    if (B.motto) onFront(ext(fb, c => skin(c, L), 0, MT)).forEach(t => body.push(t));
    const base = { body, top: B.motto ? onFront(ext(fb, c => mottoText(c, L), 0, MT)) : [] };   // надписът е вграден, на нивото на стената
    return { plate, tile, base };
  }
  /* сглобена за 3D прегледа: X – дължина, Y – нагоре, Z – към нас */
  function assembled(L, p) {
    const B = L.B, out = { base: [], text: [] };
    const mapBase = v => [v[0], v[2], -v[1]];                              // (u, -v, h) → (u, h, v)
    const stand = (x0, eb) => v => [v[0] + x0, v[1] + eb + H - D, v[2] + B.sv0 + CL];   // (u, -v, z)
    const add = (arr, tris, f) => tris.forEach(t => arr.push(t.map(f)));
    add(out.base, p.base.body, mapBase); add(out.text, p.base.top, mapBase);
    const pf = stand(B.slots[B.slots.length - 1][0] + .3 - L.P.bar[0], L.P.PH);
    add(out.base, p.plate.body, pf); add(out.text, p.plate.top, pf);
    if (p.tile) { const tf = stand(M, L.Tl.PH); add(out.base, p.tile.body, tf); add(out.text, p.tile.top, tf); }
    const hMax = H - D + Math.max(L.P.PH, L.tile ? L.Tl.PH : 0);
    return { ...out, box: [0, -hMax, B.BL, 0], zt: B.BD - B.XB, bz: B.BD + B.XB, w: B.BL, h: hMax, d: B.BD + B.XB };
  }
  async function mesh(o) {
    if (!window.earcut) throw new Error('earcut');
    await ready(o);
    const L = layout(o);
    return assembled(L, parts(L));
  }
  async function stl(o) {
    if (!window.earcut) throw new Error('earcut');
    await ready(o);
    const L = layout(o), p = parts(L), S = G3().stlBin, f = [];
    f.push(['1-osnova', 'c1', S(p.base.body, 'osnova')]);
    if (p.base.top.length) f.push(['2-osnova-nadpis', 'c2', S(p.base.top, 'osnova nadpis')]);
    f.push(['3-tabela', 'c1', S(p.plate.body, 'tabela')], ['4-tabela-bukvi', 'c2', S(p.plate.top, 'bukvi')]);
    if (p.tile) f.push(['5-plochka', 'c1', S(p.tile.body, 'plochka')], ['6-plochka-emblema', 'c2', S(p.tile.top, 'emblema')]);
    const a = assembled(L, p);
    return { files: f, w: a.w, h: a.h, d: a.d };
  }

  /* ---- 2D преглед отпред (кошница, поръчки) ---- */
  async function render(cv, o) {
    await ready(o);
    const L = layout(o), B = L.B, dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = cv.clientWidth || 160, ch = cv.clientHeight || 90; cv.width = cw * dpr; cv.height = ch * dpr;
    const TV = L.TV, hTot = H + Math.max(L.P.eb, L.tile ? TV : 0), s = Math.min((cv.width - 8 * dpr) / B.BL, (cv.height - 8 * dpr) / hTot);
    const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
    const c1 = o.c1 || '#c8102e', c2 = o.c2 || '#ffffff', ox = (cv.width - B.BL * s) / 2, oy = (cv.height + hTot * s) / 2;
    const lay = (fn, col, x, y) => {             // рисува част в мм с горен ляв ъгъл (x, y от горе на основата нагоре)
      const k = document.createElement('canvas'); k.width = cv.width; k.height = cv.height;
      const g = k.getContext('2d'); g.translate(ox + x * s, oy - y * s); g.scale(s, s); g.fillStyle = col; g.strokeStyle = col; fn(g); c.drawImage(k, 0, 0);
    };
    const px = B.slots[B.slots.length - 1][0] + .3 - L.P.bar[0];
    lay(g => { g.beginPath(); g.rect(0, 0, px + L.P.PW, L.P.eb); g.clip(); plateBody(g, L); }, c1, px, H + L.P.eb);
    lay(g => plateTop(g, L), c2, px, H + L.P.eb);
    if (L.tile) { const TW = L.TW; lay(g => { g.beginPath(); g.rect(0, 0, TW, TV); g.clip(); tileBody(g, L); }, c1, M, H + TV); lay(g => tileTop(g, L), c2, M, H + TV); }
    lay(g => { rrect(g, 0, 0, B.BL, H, 2.5); g.fill(); }, c1, 0, H);
    lay(g => { g.globalAlpha = .18; g.fillStyle = '#000'; g.fillRect(0, H * .55, B.BL, H * .45); }, '#000', 0, H);
    if (B.motto) lay(g => mottoText(g, L), c2, 0, H);
    return { w: B.BL, h: H - D + Math.max(L.P.PH, L.tile ? L.Tl.PH : 0), d: B.BD + B.XB };
  }

  const XTRA = [{ id: 's', name: '3 звездички отгоре', ic: '⋆⋆⋆' }, { id: 'r', name: 'Кръг около емблемата', ic: '◯' }];
  window.DYST = { lettersOf, XTRA, EMB, MAXN, MAXM, emb, clean, mesh, stl, render, layout };
})();
