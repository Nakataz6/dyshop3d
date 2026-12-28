/* DY SHOP 3D – ключодържател с име: шаблони, преглед и STL (основа + надпис) направо в браузъра.
   Нужен е lib/earcut.min.js (ISC, Mapbox) за STL. Шрифтовете са в fonts/ (SIL OFL 1.1). */
(function () {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  const CYR = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
  const LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  const FONTS = [
    { id: 'rubik', name: 'Класически', fam: 'DYK Rubik', f: 'rubik', w: '800' },
    { id: 'comfortaa', name: 'Закръглен', fam: 'DYK Comfortaa', f: 'comfortaa', w: '700' },
    { id: 'pacifico', name: 'Ръкописен', fam: 'DYK Pacifico', f: 'pacifico', w: '400' },
    { id: 'lobster', name: 'Елегантен', fam: 'DYK Lobster', f: 'lobster', w: '400' },
    { id: 'russo', name: 'Спортен', fam: 'DYK Russo', f: 'russo-one', w: '400' },
    { id: 'pattaya', name: 'Дебел ръкописен', fam: 'DYK Pattaya', f: 'pattaya', w: '400', nw: 1 },
    { id: 'caveat', name: 'Химикалка', fam: 'DYK Caveat', f: 'caveat', w: '700', nw: 1, mb: .15 },
    { id: 'yeseva', name: 'Изискан', fam: 'DYK Yeseva', f: 'yeseva-one', w: '400', nw: 1 },
    { id: 'kelly', name: 'Каубойски', fam: 'DYK Kelly', f: 'kelly-slab', w: '400', nw: 1, mb: .2 },
    { id: 'unbounded', name: 'Широк', fam: 'DYK Unbounded', f: 'unbounded', w: '800', nw: 1 },
    { id: 'dela', name: 'Мощен', fam: 'DYK Dela', f: 'dela-gothic-one', w: '400', nw: 1 },
    { id: 'montalt', name: 'Модерен', fam: 'DYK MontAlt', f: 'montserrat-alternates', w: '800', nw: 1 },
    { id: 'amatic', name: 'Тесен', fam: 'DYK Amatic', f: 'amatic-sc', w: '700', nw: 1, mb: .3 },
    { id: 'pixel', name: 'Пиксели', fam: 'DYK Pixel', f: 'press-start-2p', w: '400', nw: 1 },
    { id: 'bubbles', name: 'Балончета', fam: 'DYK Bubbles', f: 'rubik-bubbles', w: '400', nw: 1 }
  ];
  const TPL = [
    { id: 'initial', name: 'Буква + име', nw: 1 },
    { id: 'hbar', name: 'Табелка със сърце', g: 1, nw: 1 },
    { id: 'flexi', name: 'Подвижни букви', g: 1, nw: 1 },
    { id: 'classic', name: 'Класика', g: 1 },
    { id: 'bubble', name: 'Балон', g: 1 },
    { id: 'bar', name: 'С лента', g: 1 },
    { id: 'tag', name: 'Плочка', g: 1 },
    { id: 'bone', name: 'Кокалче', g: 1 },
    { id: 'cloud', name: 'Облаче', g: 1 },
    { id: 'heart', name: 'Сърце' },
    { id: 'star', name: 'Звезда' },
    { id: 'circle', name: 'Медальон' },
    { id: 'paw', name: 'Лапичка' },
    { id: 'cat', name: 'Котенце' },
    { id: 'crown', name: 'Корона' },
    { id: 'flower', name: 'Цвете' },
    { id: 'house', name: 'Къщичка' },
    { id: 'shield', name: 'Щит' },
    { id: 'ball', name: 'Топка' },
    { id: 'car', name: 'Кола', g: 1, hide: 1 },
    { id: 'hatch', name: 'Хечбек', g: 1, hide: 1 },
    { id: 'sedan', name: 'Седан', g: 1, hide: 1 },
    { id: 'wagon', name: 'Комби', g: 1, hide: 1 },
    { id: 'coupe', name: 'Купе', g: 1, hide: 1 },
    { id: 'suv', name: 'SUV', g: 1, hide: 1 },
    { id: 'sport', name: 'Спортна', g: 1, hide: 1 },
    { id: 'jeep', name: 'Джип', g: 1, hide: 1 },
    { id: 'pickup', name: 'Пикап', g: 1, hide: 1 },
    { id: 'van', name: 'Бус', g: 1, hide: 1 },
    { id: 'retro', name: 'Ретро', g: 1, hide: 1 },
    { id: 'plate', name: 'Номер', g: 1 },
    { id: 'wheel', name: 'Волан', hide: 1 }
  ];
  const BASE_H = 3.0, TEXT_H = 1.2, HOLE_R = 2.4, TAB_R = 5.2, MAXLEN = 14;
  // силуети на коли (собствен дизайн): x в части от половин дължина, y в мм (надолу +)
  const P = (h, a) => a.map(([f, y]) => [f * h, y]);
  function halfEll(cx, cy, rx, ry, n) { const r = []; for (let i = 0; i <= n; i++) { const a = Math.PI + Math.PI * i / n; r.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return r; }
  function splitWin(pts, cx, gap) {   // делим полуелипса на два прозореца с колонка
    const L = pts.filter(p => p[0] < cx - gap), R = pts.filter(p => p[0] > cx + gap);
    return [L.concat([[cx - gap, L[L.length - 1][1]], [cx - gap, pts[0][1]]]), [[cx + gap, pts[0][1]], [cx + gap, R[0][1]]].concat(R)];
  }
  function chaikin(a, n) {             // заобляне на ъглите
    for (let k = 0; k < n; k++) { const r = []; a.forEach((p, i) => { const q = a[(i + 1) % a.length];
      r.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25], [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75]); }); a = r; }
    return a;
  }
  const REAL = (h, o) => ({ wr: o.wr || 6.3, ty: o.ty || 2.6, wx: [o.w0 * h, o.w1 * h], fit: 36,
    body: [chaikin(P(h, o.b), 2)], win: o.win.map(a => P(h, a)) });
  const SIL = {
    sedan: h => REAL(h, { w0: -.64, w1: .65, b: [[-.96, 10.3], [-.99, 8], [-1.005, 3.5], [-.97, 1.2], [-.9, .4], [-.5, -1.2], [-.38, -2.8], [-.12, -9], [0, -9.9], [.36, -9.9], [.52, -8.6], [.7, -3.3], [.95, -2.7], [.995, 0], [.995, 5], [.97, 10.3]],
      win: [[[-.32, -3.5], [-.12, -8.4], [-.03, -9.1], [.19, -9.1], [.19, -3.5]], [[.24, -3.5], [.24, -9.1], [.35, -9.1], [.47, -8.2], [.6, -3.5]],
            [[-.975, 1.4], [-.87, .9], [-.85, 2], [-.96, 2.4]], [[.95, -2], [.99, -1.5], [.99, 1], [.96, 1]]] }),
    wagon: h => REAL(h, { w0: -.64, w1: .67, b: [[-.96, 10.3], [-.99, 8], [-1.005, 3.5], [-.97, 1.2], [-.9, .4], [-.5, -1.2], [-.38, -2.8], [-.12, -9], [0, -9.9], [.82, -9.8], [.91, -8.8], [.975, -2], [.995, 5], [.97, 10.3]],
      win: [[[-.32, -3.5], [-.12, -8.4], [-.03, -9.1], [.19, -9.1], [.19, -3.5]], [[.24, -3.5], [.24, -9.1], [.55, -9.1], [.55, -3.5]], [[.6, -3.5], [.6, -9.1], [.8, -9.05], [.87, -8.2], [.84, -3.5]],
            [[-.975, 1.4], [-.87, .9], [-.85, 2], [-.96, 2.4]], [[.955, -1.6], [.985, -1.4], [.99, 1.5], [.96, 1.5]]] }),
    coupe: h => REAL(h, { w0: -.63, w1: .64, b: [[-.96, 10.3], [-.995, 8], [-1.01, 3.5], [-.97, 1.4], [-.9, .7], [-.5, -.9], [-.36, -2.4], [-.08, -8], [.06, -8.7], [.32, -8.5], [.5, -6.5], [.72, -2.6], [.96, -2.1], [.995, .5], [.995, 5], [.97, 10.3]],
      win: [[[-.3, -3.1], [-.08, -7.6], [.04, -8], [.3, -7.9], [.46, -6.2], [.55, -3.1]],
            [[-.975, 1.6], [-.87, 1.1], [-.85, 2.2], [-.96, 2.6]], [[.955, -1.4], [.99, -1], [.99, 1.5], [.96, 1.5]]] }),
    suv: h => REAL(h, { wr: 7, ty: 1.8, w0: -.62, w1: .64, b: [[-.95, 9.8], [-.99, 7], [-1.005, 1.5], [-.97, -1.5], [-.88, -2.6], [-.48, -3.8], [-.34, -5.4], [-.14, -12.6], [0, -13.4], [.8, -13.3], [.9, -12.2], [.975, -4.5], [.995, 4], [.97, 9.8]],
      win: [[[-.3, -6.1], [-.13, -11.9], [-.02, -12.6], [.2, -12.6], [.2, -6.1]], [[.25, -6.1], [.25, -12.6], [.53, -12.6], [.53, -6.1]], [[.58, -6.1], [.58, -12.6], [.78, -12.55], [.86, -11.6], [.84, -6.1]],
            [[-.975, -.8], [-.86, -1.5], [-.84, -.2], [-.96, .2]], [[.96, -4], [.99, -3.6], [.993, -.6], [.965, -.6]]] }),
    hatch: h => ({ wr: 6.3, ty: 2.6, wx: [-.64 * h, .67 * h], fit: 36,
      path: (c, s) => { const X = f => f * h * s, Y = y => y * s;
        c.moveTo(X(-.955), Y(10.3)); c.lineTo(X(-.99), Y(8));
        c.quadraticCurveTo(X(-1.015), Y(4), X(-.985), Y(2.2)); c.quadraticCurveTo(X(-.96), Y(.8), X(-.9), Y(.4));
        c.lineTo(X(-.5), Y(-1.6)); c.quadraticCurveTo(X(-.44), Y(-2), X(-.38), Y(-3));
        c.lineTo(X(-.12), Y(-9.3)); c.quadraticCurveTo(X(-.07), Y(-10.3), X(.03), Y(-10.4));
        c.lineTo(X(.7), Y(-10.2)); c.quadraticCurveTo(X(.85), Y(-10.1), X(.9), Y(-7.6));
        c.lineTo(X(.965), Y(-1.5)); c.quadraticCurveTo(X(1.005), Y(2), X(.995), Y(5));
        c.quadraticCurveTo(X(.99), Y(9.4), X(.95), Y(10.3)); c.closePath(); },
      body: [P(h, [[-1, -10.4], [1, -10.4]])],
      win: [P(h, [[-.33, -3.4], [-.12, -8.6], [-.06, -9.3], [.36, -9.3], [.36, -3.4]]),
            P(h, [[.42, -3.4], [.42, -9.3], [.67, -9.2], [.76, -7.6], [.6, -3.4]]),
            P(h, [[-.975, 1.3], [-.87, .75], [-.85, 2], [-.96, 2.4]]),
            P(h, [[.955, -1], [.99, -.6], [.995, 1.8], [.965, 2]])] }),
    sport: h => ({ wr: 6.5, ty: 3.5,
      body: [P(h, [[-1, 9], [-1, -1], [-.97, -4], [-.7, -5], [-.38, -9.5], [-.05, -10], [.4, -4.5], [.94, -2.5], [1, 0], [1, 9]])],
      win: [P(h, [[-.58, -5.6], [-.36, -8.8], [-.17, -9.1], [-.17, -5.6]]), P(h, [[-.12, -5.6], [-.12, -9.1], [-.04, -9.1], [.29, -5.6]])] }),
    jeep: h => ({ wr: 7, ty: 3,
      body: [P(h, [[-1, 9], [-1, -15], [.3, -15], [.5, -5], [.95, -4], [1, -2], [1, 9]])],
      win: [P(h, [[-.9, -6], [-.9, -13.5], [-.42, -13.5], [-.42, -6]]), P(h, [[-.36, -6], [-.36, -13.5], [.05, -13.5], [.05, -6]]),
            P(h, [[.11, -6], [.11, -13.5], [.27, -13.5], [.42, -6]])] }),
    pickup: h => ({ wr: 7, ty: 3,
      body: [P(h, [[-1, 9], [-1, -4], [-.12, -4], [-.12, -14], [.25, -14], [.48, -5], [.95, -4], [1, -2], [1, 9]])],
      win: [P(h, [[-.05, -5.5], [-.05, -12.5], [.21, -12.5], [.38, -5.5]])] }),
    van: h => ({ wr: 6.5, ty: 3,
      body: [P(h, [[-1, 9], [-1, -16], [.62, -16], [.95, -5], [1, -3], [1, 9]])],
      win: [P(h, [[-.9, -7], [-.9, -14], [-.5, -14], [-.5, -7]]), P(h, [[-.44, -7], [-.44, -14], [-.04, -14], [-.04, -7]]),
            P(h, [[.02, -7], [.02, -14], [.38, -14], [.38, -7]]), P(h, [[.45, -7], [.45, -14], [.6, -14], [.8, -7]])] }),
    retro: h => { const cx = -.08 * h, rx = .56 * h;
      return { wr: 6, ty: 3.5, round: true,
        body: [halfEll(cx, -2, rx, 12, 24)],
        win: splitWin(halfEll(cx, -3.6, rx - 3.2, 9.2, 24), cx, .8) }; }
  };
  /* собствени шаблони от DY Контрол: силует (PNG маска) + къде е надписът и дупката */
  const IMGS = {};
  let SRC = c => BASE + c.img + (c.v ? '?v=' + c.v : '');
  function setCustom(list, src) {
    if (src) SRC = src;
    for (let i = TPL.length - 1; i >= 0; i--) if (TPL[i].custom) TPL.splice(i, 1);
    (Array.isArray(list) ? list : []).forEach(c => { if (c && c.id && c.img) TPL.push({ id: c.id, name: c.name || 'Мой шаблон', g: 0, custom: c, hide: c.off ? 1 : 0 }); });
  }
  function loadImg(c, deco) {
    const u = deco ? SRC({ ...c, img: c.deco, _d: 1 }) : SRC(c);
    if (IMGS[u]) return IMGS[u];
    return (IMGS[u] = new Promise((ok, no) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => { delete IMGS[u]; no(new Error('img')); }; im.src = u; }));
  }
  const font = id => FONTS.find(f => f.id === id) || FONTS[0];
  const tpl = id => TPL.find(t => t.id === id) || TPL[0];
  const loading = {};
  function ready(id) {
    const F = font(id);
    if (loading[F.id]) return loading[F.id];
    const faces = [['cyrillic', CYR], ['latin', LAT]].map(([s, r]) =>
      new FontFace(F.fam, `url(${BASE}fonts/${F.f}-${s}-${F.w}.woff2) format('woff2')`, { weight: F.w, unicodeRange: r }));
    return (loading[F.id] = Promise.all(faces.map(f => f.load().then(x => (document.fonts.add(x), x)))).catch(e => { delete loading[F.id]; throw e; }));
  }
  /* шаблони, които ползват и Rubik (буквата, BG лентата) */
  const prep = o => { const c = tpl(o.tpl).custom; return Promise.all([ready(o.font), (o.tpl === 'plate' || o.tpl === 'initial') ? ready('rubik') : 0, c ? loadImg(c).then(im => { c._im = im; }) : 0, c && c.deco ? loadImg(c, 1).then(im => { c._dm = im; }) : 0]); };
  const clean = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAXLEN);

  /* ---- размери на надписа ---- */
  let mctx;
  function measure(text, F) {
    mctx = mctx || document.createElement('canvas').getContext('2d');
    mctx.font = `${F.w} 100px "${F.fam}"`;
    const m = mctx.measureText(text);
    return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
  }
  /* надпис с размер size (мм за 100px шрифт → size/100) центриран в (cx, cy) */
  function textAt(m, size, cx, cy) {
    const k = size / 100;
    return { size, x: cx - (m.r - m.l) / 2 * k, y: cy + (m.a - m.d) / 2 * k, w: (m.l + m.r) * k, h: (m.a + m.d) * k };
  }
  function fit(m, maxW, maxH, maxSize) {
    const w = (m.l + m.r) / 100, h = (m.a + m.d) / 100;
    return Math.min(maxSize, maxW / Math.max(w, .01), maxH / Math.max(h, .01));
  }

  /* най-горната точка на буквата (за ухото) – ляво горно рамо */
  function glyphTop(ch, F, T) {
    const k = 4, c = document.createElement('canvas'), W = Math.ceil(T.w * k) + 8, H = Math.ceil(T.h * k) + 8;
    c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.font = `${F.w} ${T.size * k}px "${F.fam}"`; x.textBaseline = 'alphabetic';
    const ox = 4 - (-T.w / 2) * k, oy = 4 - (-T.h / 2) * k;
    x.fillText(T.ch || ch, ox + T.x * k, oy + T.y * k);
    const d = x.getImageData(0, 0, W, H).data, A = (i, j) => d[(j * W + i) * 4 + 3] > 128;
    for (let j = 0; j < H; j++) {
      let i0 = -1, i1 = -1;
      for (let i = 0; i < W; i++) if (A(i, j)) { if (i0 < 0) i0 = i; i1 = i; } else if (i0 >= 0) break;
      if (i0 >= 0) return [((i0 + i1) / 2 - ox) / k, (j - oy) / k];
    }
    return [0, -T.h / 2];
  }
  /* подвижни букви: всяка буква е отделно парче, свързано с панта (вилка + език + щифт), печата се наведнъж */
  const FX = { cap: 15, gap: 1.8, off: .6, R: 3.0, pin: 1.4, cl: .45, gapR: .5, body: 6.4, top: 1.6, z: [0, 2.0, 2.4, 4.0, 4.4, 6.4] };
  function flexLayout(L, F) {
    const chars = [...L.name.toLocaleUpperCase('bg')].slice(0, MAXLEN);
    const mH = measure('НH', F), size = FX.cap / ((mH.a) / 100), k = size / 100;
    const units = []; let x = 0;
    chars.forEach(ch => {
      if (ch === ' ') { units.push({ ch: '', x0: x, x1: x + 4 }); x += 4 + FX.gap; return; }
      const m = measure(ch, F), w = (m.l + m.r) * k + 2 * (FX.off + L.bold);
      units.push({ ch, x0: x, x1: x + w, tx: x + FX.off + L.bold + m.l * k, a: m.a * k, d: m.d * k });
      x += w + FX.gap;
    });
    const tot = x - FX.gap, sh = -tot / 2;
    units.forEach(u => { u.x0 += sh; u.x1 += sh; if (u.ch) u.tx += sh; });
    const yb = FX.cap / 2, jy = yb + FX.R - .6;           // основна линия и оста на пантите
    const joints = [];
    for (let i = 0; i < units.length - 1; i++) joints.push((units[i].x1 + units[i + 1].x0) / 2);
    units.forEach((u, i) => { u.b0 = i ? joints[i - 1] : u.x0 - 1; u.b1 = i < joints.length ? joints[i] : u.x1 + 1; });
    L.flex = { units, joints, size, yb, jy };
    L.text = { size, x: 0, y: yb, w: tot, h: FX.cap };
    const t0 = units[0].b0 - TAB_R + 1.5;
    L.tab = { x: t0, y: jy, r: TAB_R };
    L.holes.push({ x: t0, y: jy, r: HOLE_R });
    const asc = Math.max(...units.map(u => u.a || 0)), dsc = Math.max(0, ...units.map(u => u.d || 0));
    L.box = [t0 - TAB_R, yb - asc - FX.off - L.bold, units[units.length - 1].b1 + FX.R, Math.max(jy + FX.R, yb + dsc + FX.off)];
  }
  /* слоевете на подвижните букви: 'body' тяло, 'fork' вилка, 'tongue' език, 'gap' процеп, 'top' горен цвят */
  function flexDraw(ctx, L, s, part) {
    const X = L.flex, R = FX.R, jy = X.jy;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.font = `${L.F.w} ${X.size * s}px "${L.F.fam}"`; ctx.textBaseline = 'alphabetic';
    const glyphs = w => X.units.forEach(u => { if (!u.ch) return;
      if (w && /[ЙЁЇÄÖÜ]/.test(u.ch)) for (let d = .4; d <= 3; d += .4) ctx.fillText(u.ch, u.tx * s, (X.yb + d) * s);   // точките/кратката да не са отделно парче
      if (w) { ctx.lineWidth = w * 2 * s; ctx.strokeStyle = ctx.fillStyle; ctx.strokeText(u.ch, u.tx * s, X.yb * s); } ctx.fillText(u.ch, u.tx * s, X.yb * s); });
    const disk = (x, r) => { ctx.beginPath(); ctx.arc(x * s, jy * s, r * s, 0, Math.PI * 2); ctx.fill(); };
    const cut = () => { ctx.globalCompositeOperation = 'destination-out'; X.joints.forEach(j => disk(j, R + FX.gapR)); ctx.globalCompositeOperation = 'source-over'; };
    if (part === 'top') { glyphs(L.bold); cut(); ctx.restore(); return; }
    glyphs(FX.off + L.bold);
    X.units.forEach((u, i) => {
      const a = u.b0, b = u.b1, r = R;
      ctx.beginPath(); ctx.roundRect(a * s, (jy - r) * s, (b - a) * s, 2 * r * s, [i ? 0 : r * s, i < X.joints.length ? 0 : r * s, i < X.joints.length ? 0 : r * s, i ? 0 : r * s]); ctx.fill();
    });
    disk(L.tab.x, L.tab.r); ctx.fillRect(L.tab.x * s, (jy - R) * s, (X.units[0].b0 - L.tab.x + .5) * s, 2 * R * s);
    cut();
    X.joints.forEach(j => {
      if (part === 'fork' || part === 'view') { disk(j, R); ctx.fillRect((j - R - 1.6) * s, (jy - R) * s, (R + 1.6) * s, 2 * R * s); }
      else if (part === 'tongue') {
        disk(j, R); ctx.fillRect(j * s, (jy - R) * s, (R + 1.6) * s, 2 * R * s);
        ctx.globalCompositeOperation = 'destination-out'; disk(j, FX.pin + FX.cl); ctx.globalCompositeOperation = 'source-over';
        disk(j, FX.pin);
      } else disk(j, FX.pin);   // процеп: само щифтът
    });
    ctx.restore();
  }

  /* ---- геометрия (мм, y надолу) ---- */
  function layout(o) {
    const F = font(o.font), name = clean(o.name) || 'Име', t = tpl(o.tpl).id;
    const m = measure(name, F);
    const L = { F, name, t, holes: [], shape: null, sx: Math.min(1.6, Math.max(.6, +o.sx || 1)), sy: Math.min(1.6, Math.max(.6, +o.sy || 1)), bold: Math.min(.6, Math.max(F.mb || 0, +o.bold || 0)) };   // тънките шрифтове – малко удебелени, да се печатат здраво
    const CU = tpl(o.tpl).custom;
    if (CU && CU._im) {
      const W = Math.min(120, Math.max(20, +CU.w || 50)), H = W * (+CU.ar || 1), th = Math.min(14, Math.max(5, (+CU.th || .3) * H));
      L.cimg = CU._im; L.cw = W; L.ch = H; L.cdeco = CU.deco ? CU._dm : null; L.rim = Math.min(5, Math.max(0, +CU.rim || 0));
      L.notext = CU.text === false;
      L.text = textAt(m, fit(m, (+CU.tw || .7) * W, th, 14), ((+CU.tx || .5) - .5) * W, ((CU.ty ?? .5) - .5) * H);
      if (CU.hx != null && CU.hy != null) {
        L.tab = { x: (CU.hx - .5) * W, y: (CU.hy - .5) * H, r: TAB_R };
        L.holes.push({ x: L.tab.x, y: L.tab.y, r: HOLE_R });
      }
      L.box = [-W / 2 - L.rim, -H / 2 - L.rim, W / 2 + L.rim, H / 2 + L.rim];
    } else if (t === 'initial') {
      /* голяма първа буква (Rubik) + името отгоре върху нея */
      const ch = (name.replace(/[^\p{L}\p{N}]/gu, '')[0] || 'A').toLocaleUpperCase('bg'), LF = FONTS[0];
      const mL = measure(ch, LF), ls = fit(mL, 46, 40, 400), LT = textAt(mL, ls, 0, 0);
      const size = fit(m, 58, 13, 14), T = textAt(m, size, 0, 6), pad = 2.4, bb = L.bold;
      L.letter = { ch, F: LF, ...LT }; L.text = T; L.pad = pad; L.sx = L.sy = 1;
      const top = glyphTop(ch, LF, LT);
      L.tab = { x: top[0], y: top[1] + 1.4, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: L.tab.y, r: HOLE_R });
      L.box = [Math.min(-LT.w / 2, -T.w / 2 - pad - bb), -LT.h / 2, Math.max(LT.w / 2, T.w / 2 + pad + bb), Math.max(LT.h / 2, 6 + T.h / 2 + pad + bb)];
    } else if (t === 'hbar') {
      /* табелка: дупка, сърце и поле с изрязано име */
      const size = fit(m, 62, 10.5, 11), T0 = textAt(m, size, 0, 0), Wp = Math.max(30, T0.w + 9);
      const total = 9 + 13 + Wp + 3, x0 = -total / 2, H = 20;
      L.shape = { k: 'rr', x: x0, y: -H / 2, w: total, h: H, r: 5 };
      L.panel = { x: x0 + 22, y: -7, w: Wp, h: 14, r: 3 };
      L.heart = { x: x0 + 15.5, y: .3 };
      L.text = textAt(m, size, x0 + 22 + Wp / 2, 0);
      L.holes.push({ x: x0 + 5.5, y: 0, r: HOLE_R });
    } else if (t === 'flexi') {
      flexLayout(L, F); L.sx = L.sy = 1;
    } else if (t === 'classic') {
      const size = fit(m, 72, 16, 15);
      const T = textAt(m, size, 0, 0);
      const pad = 3.2;
      const left = -T.w / 2 - pad;
      L.text = T; L.pad = pad;
      L.tab = { x: left - TAB_R + 2.2, y: 0, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: 0, r: HOLE_R });
      L.box = [L.tab.x - TAB_R, -T.h / 2 - pad, T.w / 2 + pad, T.h / 2 + pad];
    } else if (t === 'tag') {
      const size = fit(m, 66, 13, 13);
      const T = textAt(m, size, 0, 0);
      const w = T.w + 12, h = Math.max(20, T.h + 10), hx = 8;
      L.text = textAt(m, size, hx / 2, 0);
      L.shape = { k: 'rr', x: -w / 2 - hx / 2, y: -h / 2, w: w + hx, h, r: 5 };
      L.holes.push({ x: -w / 2 - hx / 2 + 6, y: 0, r: HOLE_R });
      L.border = true;
    } else if (t === 'heart') {
      const W = 46, H = 42;
      L.shape = { k: 'heart', w: W, h: H };
      L.text = textAt(m, fit(m, 28, 12, 13), 0, 1);
      L.tab = { x: -W / 4 - 1, y: -H / 2 + 2, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: L.tab.y, r: HOLE_R });
    } else if (t === 'star') {
      const R = 29;
      L.shape = { k: 'star', R, r: R * .52 };
      L.text = textAt(m, fit(m, 26, 10, 11), 0, 2);
      L.tab = { x: 0, y: -R + 1, r: TAB_R };
      L.holes.push({ x: 0, y: -R + 1, r: HOLE_R });
    } else if (t === 'bubble') {
      const size = fit(m, 70, 16, 15);
      const T = textAt(m, size, 0, 0), pad = 5;
      L.text = T; L.pad = pad; L.follow = true;
      L.tab = { x: -T.w / 2 - pad - TAB_R + 4, y: 0, r: TAB_R + 1 };
      L.holes.push({ x: L.tab.x, y: 0, r: HOLE_R });
      L.box = [L.tab.x - L.tab.r, -T.h / 2 - pad, T.w / 2 + pad, T.h / 2 + pad];
    } else if (t === 'bar') {
      const size = fit(m, 72, 16, 16);
      const T = textAt(m, size, 0, 0), pad = 2.0;
      const base = T.y, x0 = -T.w / 2 - 3, x1 = T.w / 2 + 3;
      L.text = T; L.pad = pad; L.follow = true;
      L.bar = { x: x0, y: base - 2.6, w: x1 - x0, h: 5.2 };
      L.tab = { x: x0 - 3.5, y: base, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: base, r: HOLE_R });
      L.box = [L.tab.x - TAB_R, -T.h / 2 - pad, x1, Math.max(T.h / 2 + pad, base + TAB_R)];
    } else if (t === 'bone') {
      const size = fit(m, 62, 12, 12);
      const T = textAt(m, size, 0, 0), W = Math.max(40, T.w + 14);
      L.text = T; L.shape = { k: 'bone', w: W, h: 13, r: 7.5 };
      L.holes.push({ x: -W / 2 + 1.5, y: 0, r: HOLE_R });
      L.text = textAt(m, size, 2, 0);
      L.box = [-W / 2 - 7.5, -6.5 - 7.5, W / 2 + 7.5, 6.5 + 7.5];
    } else if (t === 'paw') {
      L.shape = { k: 'paw' };
      L.text = textAt(m, fit(m, 30, 11, 11), 0, 6);
      L.holes.push({ x: -6.5, y: -15.5, r: HOLE_R });
      L.box = [-23.5, -22, 23.5, 21];
    } else if (t === 'cat') {
      L.shape = { k: 'cat' };
      L.text = textAt(m, fit(m, 30, 11, 11), 0, 6);
      L.tab = { x: 0, y: -19, r: TAB_R };
      L.holes.push({ x: 0, y: -19, r: HOLE_R });
      L.box = [-23, -27, 23, 24];
    } else if (t === 'crown') {
      const size = fit(m, 52, 10, 11);
      const T = textAt(m, size, 0, 7), W = Math.max(46, T.w + 14);
      L.text = T; L.shape = { k: 'crown', w: W };
      L.tab = { x: -W / 2 - 2.5, y: 7, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: 7, r: HOLE_R });
      L.box = [L.tab.x - TAB_R, -19, W / 2, 16];
    } else if (t === 'flower') {
      L.shape = { k: 'flower' };
      L.text = textAt(m, fit(m, 27, 10, 10), 0, 1);
      L.holes.push({ x: 0, y: -19.5, r: HOLE_R });
      L.box = [-25, -25, 25, 25];
    } else if (t === 'house') {
      L.shape = { k: 'house' };
      L.text = textAt(m, fit(m, 34, 11, 11), 0, 8);
      L.holes.push({ x: 0, y: -12, r: HOLE_R });
      L.box = [-25, -26, 25, 21];
    } else if (t === 'shield') {
      L.shape = { k: 'shield' };
      L.text = textAt(m, fit(m, 30, 10, 11), 0, 0);
      L.holes.push({ x: 0, y: -14.3, r: HOLE_R });
      L.box = [-21, -21.5, 21, 25];
      L.border = true;
    } else if (t === 'ball') {
      L.shape = { k: 'circle', R: 22 };
      L.text = textAt(m, fit(m, 28, 8, 9.5), 0, 0);
      L.holes.push({ x: 0, y: -16.2, r: HOLE_R });
      L.border = true; L.deco = 'ball';
      L.box = [-22, -22, 22, 22];
    } else if (t === 'car') {
      const size = fit(m, 48, 8, 8.5);
      const T = textAt(m, size, 0, 4), W = Math.max(58, T.w + 32);
      L.text = T; L.shape = { k: 'car', w: W }; L.deco = 'car';
      L.tab = { x: -W / 2 - 2.5, y: 3, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: 3, r: HOLE_R });
      L.box = [L.tab.x - TAB_R, -14, W / 2 + 1, 16.5];
    } else if (SIL[t]) {
      const G0 = SIL[t](30), size = fit(m, G0.fit || 48, 8, G0.fit ? 7.5 : 8.5);
      const T0 = textAt(m, size, 0, 0), W = G0.fit ? Math.max(74, (T0.w + 16) / .6) : Math.max(60, T0.w + 34), G = SIL[t](W / 2);
      L.text = textAt(m, size, 0, G.ty); L.shape = { k: 'sil', w: W, g: G }; L.deco = 'sil';
      L.tab = G.wx ? { x: W / 2 + 1.8, y: -2.5, r: TAB_R } : { x: -W / 2 - 2.5, y: 3, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: L.tab.y, r: HOLE_R });
      const top = Math.min(...G.body.flat().map(p => p[1]));
      L.box = G.wx ? [-W / 2 - .5, top, L.tab.x + TAB_R, 10 + G.wr] : [L.tab.x - TAB_R, top, W / 2 + 1, 10 + G.wr];
    } else if (t === 'plate') {
      const size = fit(m, 58, 9.5, 10);
      const T0 = textAt(m, size, 0, 0), W = Math.max(56, T0.w + 28), H = 17;
      L.text = textAt(m, size, -.4, 0);
      L.shape = { k: 'rr', x: -W / 2, y: -H / 2, w: W, h: H, r: 3 };
      L.border = true; L.deco = 'plate';
      L.holes.push({ x: W / 2 - 6.2, y: 0, r: HOLE_R });   // дупката е в самата табела
      L.box = [-W / 2, -H / 2 - .5, W / 2, H / 2 + .5];
    } else if (t === 'wheel') {
      L.shape = { k: 'wheel' };
      L.text = textAt(m, fit(m, 30, 7.5, 8.5), 0, 0);
      L.tab = { x: 0, y: -25, r: TAB_R };
      L.holes.push({ x: 0, y: -25, r: HOLE_R });
      L.box = [-23, -30.2, 23, 23];
    } else if (t === 'cloud') {
      const size = fit(m, 58, 12, 12);
      const T = textAt(m, size, 0, 3);
      const w = Math.max(44, T.w + 18), h = 24;
      L.shape = { k: 'cloud', w, h };
      L.text = T;
      L.tab = { x: -w / 2 - 1, y: 6, r: TAB_R };
      L.holes.push({ x: L.tab.x, y: L.tab.y, r: HOLE_R });
    } else {
      const R = 22;
      L.shape = { k: 'circle', R };
      L.text = textAt(m, fit(m, 32, 12, 12), 0, 2);
      L.holes.push({ x: 0, y: -16.2, r: HOLE_R });
      L.border = true;
    }
    return L;
  }

  function shapePath(ctx, S, s) {
    ctx.beginPath();
    if (S.k === 'rr') { ctx.roundRect(S.x * s, S.y * s, S.w * s, S.h * s, S.r * s); }
    else if (S.k === 'heart') {
      const w = S.w * s, h = S.h * s, top = -h / 2;
      ctx.moveTo(0, h / 2);
      ctx.bezierCurveTo(-w * .62, h * .12, -w * .58, top - h * .08, -w * .27, top + h * .02);
      ctx.bezierCurveTo(-w * .1, top + h * .06, -w * .02, top + h * .16, 0, top + h * .24);
      ctx.bezierCurveTo(w * .02, top + h * .16, w * .1, top + h * .06, w * .27, top + h * .02);
      ctx.bezierCurveTo(w * .58, top - h * .08, w * .62, h * .12, 0, h / 2);
    } else if (S.k === 'star') {
      for (let i = 0; i < 10; i++) {
        const r = (i % 2 ? S.r : S.R) * s, a = -Math.PI / 2 + i * Math.PI / 5;
        i ? ctx.lineTo(r * Math.cos(a), r * Math.sin(a)) : ctx.moveTo(r * Math.cos(a), r * Math.sin(a));
      }
    } else if (S.k === 'cloud') {
      const w = S.w * s, h = S.h * s;
      ctx.roundRect(-w / 2, -h / 2 + h * .25, w, h * .75, h * .37);
      const n = Math.max(3, Math.round(S.w / 16)), span = w - h * .7;
      for (let i = 0; i < n; i++) {
        const big = i % 2 === 1 || n === 3 && i === 1, r = h * (big ? .4 : .3);
        const x = -span / 2 + span * i / (n - 1), y = h * (big ? -.06 : .08);
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
      }
    } else if (S.k === 'circle') { ctx.arc(0, 0, S.R * s, 0, Math.PI * 2); }
    else if (S.k === 'wheel') {
      ctx.arc(0, 0, 23 * s, 0, Math.PI * 2); ctx.moveTo(17.5 * s, 0); ctx.arc(0, 0, 17.5 * s, 0, Math.PI * 2, true);
      ctx.rect(-18 * s, -6.5 * s, 36 * s, 13 * s);
      ctx.moveTo(-4.5 * s, 6 * s); ctx.lineTo(4.5 * s, 6 * s); ctx.lineTo(6 * s, 18 * s); ctx.lineTo(-6 * s, 18 * s); ctx.closePath();
    } else if (S.k === 'car') {
      const w = S.w;
      ctx.roundRect(-w / 2 * s, -2 * s, w * s, 12 * s, 4 * s);
      ctx.moveTo(-w * .36 * s, -1 * s); ctx.lineTo(-w * .2 * s, -13 * s); ctx.lineTo(w * .1 * s, -13 * s); ctx.lineTo(w * .27 * s, -1 * s); ctx.closePath();
      [-1, 1].forEach(d => { const x = d * (w / 2 - 9.5); ctx.moveTo((x + 6.5) * s, 10 * s); ctx.arc(x * s, 10 * s, 6.5 * s, 0, Math.PI * 2); });
    } else if (S.k === 'sil') {
      const w = S.w, G = S.g, poly = a => { a.forEach(([x, y], i) => i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)); ctx.closePath(); };
      if (G.path) G.path(ctx, s); else G.body.forEach(poly);
      if (G.round) { ctx.moveTo((-w / 2 + 6) * s, -4 * s); ctx.roundRect(-w / 2 * s, -4 * s, w * s, 13 * s, 6 * s); }
      (G.wx || [-(w / 2 - 10), w / 2 - 10]).forEach(x => { ctx.moveTo((x + G.wr) * s, 10 * s); ctx.arc(x * s, 10 * s, G.wr * s, 0, Math.PI * 2);
        if (G.round) { ctx.moveTo((x + G.wr + 2) * s, 8 * s); ctx.arc(x * s, 8 * s, (G.wr + 2) * s, 0, Math.PI * 2); } });
    } else if (S.k === 'bone') {
      const w = S.w * s, h = S.h * s, r = S.r * s;
      ctx.rect(-w / 2, -h / 2, w, h);
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => { const x = a * w / 2, y = b * h / 2; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); });
    } else if (S.k === 'paw') {
      ctx.ellipse(0, 5 * s, 21 * s, 16 * s, 0, 0, Math.PI * 2);
      [[-17, -7, 6], [-6.5, -15.5, 6.5], [6.5, -15.5, 6.5], [17, -7, 6]].forEach(([x, y, r]) => { ctx.moveTo((x + r) * s, y * s); ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2); });
    } else if (S.k === 'cat') {
      ctx.ellipse(0, 4 * s, 23 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.moveTo(-21 * s, -2 * s); ctx.lineTo(-19 * s, -27 * s); ctx.lineTo(-4 * s, -14 * s); ctx.closePath();
      ctx.moveTo(21 * s, -2 * s); ctx.lineTo(4 * s, -14 * s); ctx.lineTo(19 * s, -27 * s); ctx.closePath();
    } else if (S.k === 'crown') {
      const w = S.w / 2;
      ctx.roundRect(-w * s, -1 * s, 2 * w * s, 17 * s, 3 * s);
      const xs = [-w, -w / 2, 0, w / 2, w];
      ctx.moveTo(-w * s, 1 * s);
      xs.forEach((x, i) => { ctx.lineTo(x * s, (i % 2 ? -12 : -16) * s); if (i < 4) ctx.lineTo((x + w / 4) * s, -4 * s); });
      ctx.lineTo(w * s, 1 * s); ctx.closePath();
      xs.forEach((x, i) => { const y = i % 2 ? -12 : -16; ctx.moveTo((x + 2.6) * s, y * s); ctx.arc(x * s, y * s, 2.6 * s, 0, Math.PI * 2); });
    } else if (S.k === 'flower') {
      for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, x = 15.5 * Math.cos(a), y = 15.5 * Math.sin(a); ctx.moveTo((x + 9.5) * s, y * s); ctx.arc(x * s, y * s, 9.5 * s, 0, Math.PI * 2); }
      ctx.moveTo(18 * s, 0); ctx.arc(0, 0, 18 * s, 0, Math.PI * 2);
    } else if (S.k === 'house') {
      ctx.moveTo(0, -26 * s); ctx.lineTo(25 * s, -4 * s); ctx.lineTo(20 * s, -4 * s); ctx.lineTo(20 * s, 21 * s);
      ctx.lineTo(-20 * s, 21 * s); ctx.lineTo(-20 * s, -4 * s); ctx.lineTo(-25 * s, -4 * s); ctx.closePath();
      ctx.rect(11 * s, -22 * s, 6 * s, 12 * s);
    } else if (S.k === 'shield') {
      ctx.moveTo(-21 * s, -16 * s); ctx.quadraticCurveTo(-21 * s, -21 * s, -15 * s, -21 * s); ctx.lineTo(15 * s, -21 * s); ctx.quadraticCurveTo(21 * s, -21 * s, 21 * s, -16 * s);
      ctx.lineTo(21 * s, 2 * s); ctx.bezierCurveTo(21 * s, 14 * s, 10 * s, 21 * s, 0, 25 * s); ctx.bezierCurveTo(-10 * s, 21 * s, -21 * s, 14 * s, -21 * s, 2 * s); ctx.closePath();
    }
    ctx.closePath();
  }
  function fontCss(L, s) { return `${L.F.w} ${L.text.size * s}px "${L.F.fam}"`; }
  /* основа – запълва с текущия fillStyle */
  /* силуетът, оцветен в текущия цвят */
  function tint(im, col) {
    const c = document.createElement('canvas'); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  const holesOut = (ctx, L, s, e) => { ctx.globalCompositeOperation = 'destination-out'; L.holes.forEach(h => { ctx.beginPath(); ctx.arc(h.x * L.sx * s, h.y * L.sy * s, (h.r + e) * s, 0, Math.PI * 2); ctx.fill(); }); };
  function drawBase(ctx, L, s, part) {
    if (L.flex) { ctx.save(); flexDraw(ctx, L, s, part || 'view'); holesOut(ctx, L, s, 0); ctx.restore(); return; }
    if (L.letter) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const G = L.letter; ctx.font = `${G.F.w} ${G.size * s}px "${G.F.fam}"`; ctx.textBaseline = 'alphabetic';
      ctx.fillText(G.ch, G.x * s, G.y * s);
      ctx.font = fontCss(L, s); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = (L.pad + L.bold) * 2 * s;
      ctx.strokeText(L.name, L.text.x * s, L.text.y * s); ctx.fillText(L.name, L.text.x * s, L.text.y * s);
      ctx.beginPath(); ctx.arc(L.tab.x * s, L.tab.y * s, L.tab.r * s, 0, Math.PI * 2); ctx.fill();
      holesOut(ctx, L, s, 0); ctx.restore(); return;
    }
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.save(); ctx.scale(L.sx, L.sy);
    if (L.t === 'classic' || L.follow) {
      ctx.font = fontCss(L, s); ctx.textBaseline = 'alphabetic';
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = (L.pad + L.bold) * 2 * s;
      ctx.strokeText(L.name, L.text.x * s, L.text.y * s); ctx.fillText(L.name, L.text.x * s, L.text.y * s);
      if (L.bar) { ctx.beginPath(); ctx.roundRect((L.bar.x) * s, L.bar.y * s, L.bar.w * s, L.bar.h * s, L.bar.h / 2 * s); ctx.fill(); ctx.fillRect(L.tab.x * s, L.bar.y * s, (L.bar.x - L.tab.x + 2) * s, L.bar.h * s); }
      else ctx.fillRect((L.tab.x) * s, -2.6 * s, (L.text.x - L.tab.x + 1) * s, 5.2 * s);
    } else if (L.cimg) {
      const im = tint(L.cimg, ctx.fillStyle), dr = (dx, dy) => ctx.drawImage(im, (dx - L.cw / 2) * s, (dy - L.ch / 2) * s, L.cw * s, L.ch * s);
      dr(0, 0);
      if (L.rim) [L.rim / 3, L.rim * 2 / 3, L.rim].forEach(r => { for (let k = 0; k < 32; k++) dr(r * Math.cos(k * Math.PI / 16), r * Math.sin(k * Math.PI / 16)); });   // рамка около формата
    }
    else shapePath(ctx, L.shape, s), ctx.fill();
    if (L.shape && L.shape.k === 'sil') {   // процеп около гумата (калник)
      const G = L.shape.g, w = L.shape.w; ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'butt'; ctx.lineWidth = .9 * s;
      (G.wx || [-(w / 2 - 10), w / 2 - 10]).forEach(x => { ctx.beginPath(); ctx.arc(x * s, 10 * s, (G.wr + .85) * s, Math.PI + .4, Math.PI * 2 - .4); ctx.stroke(); });
      ctx.restore();
    }
    ctx.restore();
    /* ухото и дупката не се разтягат – остават кръгли */
    if (L.tab) { ctx.beginPath(); ctx.arc(L.tab.x * L.sx * s, L.tab.y * L.sy * s, L.tab.r * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalCompositeOperation = 'destination-out';
    L.holes.forEach(h => { ctx.beginPath(); ctx.arc(h.x * L.sx * s, h.y * L.sy * s, h.r * s, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }
  /* надпис (+ рамка, ако шаблонът има) */
  function drawText(ctx, L, s) {
    if (L.cimg) {                     // мой шаблон: рисунката отгоре + името
      ctx.save(); ctx.scale(L.sx, L.sy); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (L.cdeco) ctx.drawImage(tint(L.cdeco, ctx.fillStyle), -L.cw / 2 * s, -L.ch / 2 * s, L.cw * s, L.ch * s);
      if (!L.notext) {
        ctx.font = fontCss(L, s); ctx.textBaseline = 'alphabetic'; ctx.fillText(L.name, L.text.x * s, L.text.y * s);
        if (L.bold) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = L.bold * 2 * s; ctx.strokeText(L.name, L.text.x * s, L.text.y * s); }
      }
      ctx.restore(); ctx.save(); holesOut(ctx, L, s, 1.4); ctx.restore(); return;
    }
    if (L.flex) { ctx.save(); flexDraw(ctx, L, s, 'top'); holesOut(ctx, L, s, 1.4); ctx.restore(); return; }
    if (L.letter) {                   // рамка по ръба на буквата + името
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle;
      const G = L.letter; ctx.font = `${G.F.w} ${G.size * s}px "${G.F.fam}"`; ctx.textBaseline = 'alphabetic';
      ctx.fillText(G.ch, G.x * s, G.y * s);
      ctx.globalCompositeOperation = 'source-in'; ctx.lineWidth = 1.5 * 2 * s; ctx.strokeText(G.ch, G.x * s, G.y * s);
      ctx.globalCompositeOperation = 'destination-out'; ctx.font = fontCss(L, s);
      ctx.lineWidth = (L.pad + L.bold + .8) * 2 * s; ctx.strokeText(L.name, L.text.x * s, L.text.y * s);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillText(L.name, L.text.x * s, L.text.y * s);
      if (L.bold) { ctx.lineWidth = L.bold * 2 * s; ctx.strokeText(L.name, L.text.x * s, L.text.y * s); }
      holesOut(ctx, L, s, 1.4); ctx.restore(); return;
    }
    if (L.panel) {                    // поле с изрязано име + сърце
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const P = L.panel; ctx.beginPath(); ctx.roundRect(P.x * s, P.y * s, P.w * s, P.h * s, P.r * s); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out'; ctx.font = fontCss(L, s); ctx.textBaseline = 'alphabetic';
      ctx.fillText(L.name, L.text.x * s, L.text.y * s);
      ctx.strokeStyle = '#000'; ctx.lineWidth = (L.bold + .2) * 2 * s; ctx.strokeText(L.name, L.text.x * s, L.text.y * s);
      ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.translate(L.heart.x * s, L.heart.y * s); shapePath(ctx, { k: 'heart', w: 11, h: 10 }, s); ctx.fill(); ctx.restore();
      holesOut(ctx, L, s, 1.4); ctx.restore(); return;
    }
    ctx.save(); ctx.save(); ctx.scale(L.sx, L.sy);
    ctx.font = fontCss(L, s); ctx.textBaseline = 'alphabetic';
    ctx.fillText(L.name, L.text.x * s, L.text.y * s);
    if (L.bold) {                     // удебеляване: контур около буквите
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = L.bold * 2 * s;
      ctx.strokeText(L.name, L.text.x * s, L.text.y * s); ctx.restore();
    }
    if (L.deco === 'ball') {          // шарка на футболна топка
      ctx.save(); shapePath(ctx, L.shape, s); ctx.clip();
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3, R = k % 3 ? 16.5 : 22, cx = R * Math.cos(a), cy = R * Math.sin(a);
        ctx.beginPath();
        for (let j = 0; j < 5; j++) { const b = a + Math.PI + j * 2 * Math.PI / 5; const x = (cx + 5 * Math.cos(b)) * s, y = (cy + 5 * Math.sin(b)) * s; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
    if (L.deco === 'plate') {         // синята лента с BG
      const S = L.shape;
      ctx.save(); ctx.beginPath(); ctx.roundRect(S.x * s, S.y * s, 8.5 * s, S.h * s, [S.r * s, 0, 0, S.r * s]); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.font = `800 ${4.6 * s}px "${FONTS[0].fam}"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('BG', (S.x + 4.25) * s, (S.y + S.h - 2.6) * s);
      ctx.beginPath(); ctx.arc((S.x + 4.25) * s, (S.y + 5) * s, 2.3 * s, 0, Math.PI * 2); ctx.lineWidth = .9 * s; ctx.stroke();
      ctx.restore();
    }
    if (L.deco === 'sil') {           // прозорци и джанти на силуета
      const w = L.shape.w, G = L.shape.g;
      ctx.beginPath();
      G.win.forEach(a => { a.forEach(([x, y], i) => i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)); ctx.closePath(); });
      (G.wx || [-(w / 2 - 10), w / 2 - 10]).forEach(x => { const r = G.wr * .55; ctx.moveTo((x + r) * s, 10 * s); ctx.arc(x * s, 10 * s, r * s, 0, Math.PI * 2); });
      ctx.fill();
    }
    if (L.deco === 'car') {           // прозорци и джанти
      const w = L.shape.w;
      ctx.beginPath();
      ctx.moveTo(-w * .31 * s, -2.8 * s); ctx.lineTo(-w * .19 * s, -11 * s); ctx.lineTo(-w * .05 * s, -11 * s); ctx.lineTo(-w * .05 * s, -2.8 * s); ctx.closePath();
      ctx.moveTo(-w * .01 * s, -2.8 * s); ctx.lineTo(-w * .01 * s, -11 * s); ctx.lineTo(w * .08 * s, -11 * s); ctx.lineTo(w * .21 * s, -2.8 * s); ctx.closePath();
      [-1, 1].forEach(d => { const x = d * (w / 2 - 9.5); ctx.moveTo((x + 3.4) * s, 10 * s); ctx.arc(x * s, 10 * s, 3.4 * s, 0, Math.PI * 2); });
      ctx.fill();
    }
    if (L.border) {
      ctx.save(); shapePath(ctx, L.shape, s); ctx.clip();
      ctx.lineWidth = 3.2 * s; ctx.strokeStyle = ctx.fillStyle; shapePath(ctx, L.shape, s); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'destination-out';
    L.holes.forEach(h => { ctx.beginPath(); ctx.arc(h.x * L.sx * s, h.y * L.sy * s, (h.r + 1.4) * s, 0, Math.PI * 2); ctx.fill(); });
    ctx.restore();
  }
  function bounds(L) {
    const b = bounds0(L), sx = L.sx || 1, sy = L.sy || 1;
    let r = [b[0] * sx, b[1] * sy, b[2] * sx, b[3] * sy];
    if (L.bold && (L.t === 'classic' || L.follow)) r = [r[0] - L.bold, r[1] - L.bold, r[2] + L.bold, r[3] + L.bold];
    if (L.tab) { const t = L.tab; r = [Math.min(r[0], t.x * sx - t.r), Math.min(r[1], t.y * sy - t.r), Math.max(r[2], t.x * sx + t.r), Math.max(r[3], t.y * sy + t.r)]; }
    return r;
  }
  function bounds0(L) {
    if (L.box) return L.box;
    const S = L.shape; let b;
    if (S.k === 'rr') b = [S.x, S.y, S.x + S.w, S.y + S.h];
    else if (S.k === 'heart') b = [-S.w * .5, -S.h * .55, S.w * .5, S.h / 2];
    else if (S.k === 'star') b = [-S.R, -S.R, S.R, S.R];
    else if (S.k === 'cloud') b = [-S.w / 2, -S.h * .55, S.w / 2, S.h / 2];
    else b = [-S.R, -S.R, S.R, S.R];
    if (L.tab) b = [Math.min(b[0], L.tab.x - L.tab.r), Math.min(b[1], L.tab.y - L.tab.r), Math.max(b[2], L.tab.x + L.tab.r), Math.max(b[3], L.tab.y + L.tab.r)];
    return b;
  }
  const shade = (hex, k) => {
    const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16);
    const f = c => Math.max(0, Math.min(255, Math.round(c * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  /* преглед върху canvas (поставя размера сам) */
  async function render(canvas, o) {
    await prep(o);
    const L = layout(o), b = bounds(L), dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth || 360, ch = canvas.clientHeight || 200;
    canvas.width = cw * dpr; canvas.height = ch * dpr;
    const ctx = canvas.getContext('2d');
    const bw = b[2] - b[0], bh = b[3] - b[1];
    const s = Math.min((cw - 30) / bw, (ch - 34) / bh) * dpr;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const ox = canvas.width / 2 - (b[0] + bw / 2) * s, oy = canvas.height / 2 - (b[1] + bh / 2) * s - 4 * dpr;
    const layer = (fn, color, dx, dy) => {
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const x = c.getContext('2d'); x.translate(ox, oy); x.fillStyle = color; fn(x, L, s);
      ctx.drawImage(c, dx || 0, dy || 0);
    };
    const c1 = o.c1 || '#ffffff', c2 = o.c2 || '#17181c';
    ctx.save(); ctx.filter = `blur(${6 * dpr}px)`; ctx.globalAlpha = .35; layer(drawBase, '#000', 0, 10 * dpr); ctx.restore();
    for (let i = 6; i > 0; i--) layer(drawBase, shade(c1, .72), 0, i * .55 * s / 2);
    layer(drawBase, c1);
    layer(drawText, shade(c2, .6), 0, 1.0 * s / 2.2);
    layer(drawText, c2);
    if (o.puffy) {                  // блясък и сянка – да изглежда изпъкнал
      const rim = (col, dx, dy, al) => {
        const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
        const x = c.getContext('2d'); x.translate(ox, oy); x.fillStyle = col; drawText(x, L, s);
        x.globalCompositeOperation = 'destination-out'; x.translate(dx * s, dy * s); drawText(x, L, s);
        ctx.save(); ctx.globalAlpha = al; ctx.filter = `blur(${.25 * s}px)`; ctx.drawImage(c, 0, 0); ctx.restore();
      };
      rim('#ffffff', .55, .55, .55); rim('#000000', -.5, -.5, .3);
    }
    return { w: Math.round((b[2] - b[0]) * 10) / 10, h: Math.round((b[3] - b[1]) * 10) / 10, view: { s: s / dpr, ox: ox / dpr, oy: oy / dpr } };
  }

  /* ---- STL: маска → контури (marching squares) → earcut → екструзия ---- */
  const PX = 10; // пиксела на мм
  function mask(L, fn) {
    const b = bounds(L), pad = 3;
    const W = Math.ceil((b[2] - b[0]) * PX) + pad * 2, H = Math.ceil((b[3] - b[1]) * PX) + pad * 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.translate(pad - b[0] * PX, pad - b[1] * PX); x.fillStyle = '#000'; fn(x, L, PX);
    const d = x.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] / 255;
    return { a, W, H, ox: b[0] * PX - pad, oy: b[1] * PX - pad };
  }
  /* маска по дадени граници в мм [x0, y0, x1, y1] (за стойката с име и др.) */
  function maskBox(b, fn) {
    const pad = 3, W = Math.ceil((b[2] - b[0]) * PX) + pad * 2, H = Math.ceil((b[3] - b[1]) * PX) + pad * 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.translate(pad - b[0] * PX, pad - b[1] * PX); x.scale(PX, PX); x.fillStyle = '#000'; x.strokeStyle = '#000'; fn(x);
    const d = x.getImageData(0, 0, W, H).data, a = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] / 255;
    return { a, W, H, ox: b[0] * PX - pad, oy: b[1] * PX - pad };
  }
  function contours(M) {
    const { a, W, H } = M, th = .5, segs = [], at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : a[y * W + x];
    const pt = {}, key = (k, x, y) => k + x + ',' + y;
    const ep = (k, x, y) => {
      const id = key(k, x, y);
      if (!pt[id]) {
        let p;
        if (k === 'h') { const v0 = at(x, y), v1 = at(x + 1, y); p = [x + Math.min(.97, Math.max(.03, (th - v0) / (v1 - v0 || 1e-9))), y]; }
        else { const v0 = at(x, y), v1 = at(x, y + 1); p = [x, y + Math.min(.97, Math.max(.03, (th - v0) / (v1 - v0 || 1e-9)))]; }
        pt[id] = p;
      }
      return id;
    };
    for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
      const tl = at(x, y) > th, tr = at(x + 1, y) > th, br = at(x + 1, y + 1) > th, bl = at(x, y + 1) > th;
      const c = tl * 8 + tr * 4 + br * 2 + bl;
      if (!c || c === 15) continue;
      const T = () => ep('h', x, y), B = () => ep('h', x, y + 1), Lf = () => ep('v', x, y), R = () => ep('v', x + 1, y);
      const S = (p, q) => segs.push([p, q]);
      switch (c) {
        case 1: case 14: S(Lf(), B()); break;
        case 2: case 13: S(B(), R()); break;
        case 3: case 12: S(Lf(), R()); break;
        case 4: case 11: S(T(), R()); break;
        case 6: case 9: S(T(), B()); break;
        case 7: case 8: S(Lf(), T()); break;
        case 5: case 10: {
          const mid = (at(x, y) + at(x + 1, y) + at(x + 1, y + 1) + at(x, y + 1)) / 4 > th;
          if ((c === 5) === mid) { S(Lf(), T()); S(B(), R()); } else { S(T(), R()); S(Lf(), B()); }
        }
      }
    }
    const adj = {};
    segs.forEach((s, i) => s.forEach(p => (adj[p] = adj[p] || []).push(i)));
    const used = new Uint8Array(segs.length), loops = [];
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      used[i] = 1;
      const start = segs[i][0]; let cur = segs[i][1]; const loop = [start];
      for (let guard = 0; cur !== start && guard < 1e6; guard++) {
        loop.push(cur);
        const nx = (adj[cur] || []).find(j => !used[j]);
        if (nx === undefined) break;
        used[nx] = 1; cur = segs[nx][0] === cur ? segs[nx][1] : segs[nx][0];
      }
      if (loop.length > 3) loops.push(loop.map(id => pt[id]));
    }
    return loops;
  }
  function simplify(pts, tol) {
    if (pts.length < 8) return pts;
    const keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
    let far = 0, fd = -1; pts.forEach((p, i) => { const d = (p[0] - pts[0][0]) ** 2 + (p[1] - pts[0][1]) ** 2; if (d > fd) { fd = d; far = i; } });
    keep[0] = keep[far] = keep[pts.length - 1] = 1;
    const dp = (i, j) => {
      const st = [[i, j]];
      while (st.length) {
        const [a, b] = st.pop(); let md = 0, mi = -1;
        const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1e-9;
        for (let k = a + 1; k < b; k++) {
          const t = Math.max(0, Math.min(1, ((pts[k][0] - x1) * dx + (pts[k][1] - y1) * dy) / L2));
          const d = (pts[k][0] - x1 - t * dx) ** 2 + (pts[k][1] - y1 - t * dy) ** 2;
          if (d > md) { md = d; mi = k; }
        }
        if (md > tol * tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
      }
    };
    dp(0, far); dp(far, pts.length - 1);
    const out = pts.filter((p, i) => keep[i]);
    return out.length >= 3 ? out : pts;
  }
  const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return s / 2; };
  function inside(pt, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  /* маска → триъгълници на призма от z0 до z1 (в мм, y нагоре) */
  function extrude(M, z0, z1, tris) {
    let seed = 1;
    const jit = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - .5) * 2e-4; };   // ±0,0001 мм – да няма точно успоредни ръбове
    let loops = contours(M).map(l => simplify(l, .35).map(([x, y]) => [(x + M.ox) / PX + jit(), -(y + M.oy) / PX + jit()]));
    const dedupe = l => {
      let ch = true;
      while (ch && l.length > 3) {
        ch = false;
        for (let i = 0; i < l.length && l.length > 3; i++) {
          const a = l[(i + l.length - 1) % l.length], p = l[i], b = l[(i + 1) % l.length];
          const cr = (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]);
          if (Math.abs(cr) < 1e-7 || (p[0] === b[0] && p[1] === b[1])) { l.splice(i, 1); ch = true; i--; }
        }
      }
      return l;
    };
    loops = loops.map(l => dedupe(l.map(([x, y]) => [Math.fround(x), Math.fround(y)]))).filter(l => l.length > 2 && Math.abs(area(l)) > .05);
    const depth = loops.map((l, i) => loops.reduce((n, o, j) => n + (j !== i && Math.abs(area(o)) > Math.abs(area(l)) && inside(l[0], o) ? 1 : 0), 0));
    loops.forEach((l, i) => { const ccw = area(l) > 0; if ((depth[i] % 2 === 0) !== ccw) l.reverse(); });
    const walls = [];
    loops.forEach((l, i) => {
      if (depth[i] % 2) return;
      const holes = loops.filter((h, j) => depth[j] === depth[i] + 1 && inside(h[0], l));
      const group = [l, ...holes], flat = [], hi = [], start = [];
      group.forEach((g, gi) => { if (gi) hi.push(flat.length / 2); start.push(flat.length / 2); g.forEach(p => flat.push(p[0], p[1])); });
      const ids = (window.earcut.default || window.earcut)(flat, hi);
      const used = new Set(ids);
      const P = k => [flat[k * 2], flat[k * 2 + 1]];
      for (let t = 0; t < ids.length; t += 3) {
        let [A, B, C] = [P(ids[t]), P(ids[t + 1]), P(ids[t + 2])];
        const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
        if (Math.abs(cr) < 1e-9) continue;   // триъгълник с нулева площ
        if (cr < 0) [B, C] = [C, B];
        tris.push([[...A, z1], [...B, z1], [...C, z1]], [[...A, z0], [...C, z0], [...B, z0]]);
      }
      /* стените – само по точките, които earcut е използвал (иначе остават процепи) */
      group.forEach((g, gi) => { const w = g.filter((p, k) => used.has(start[gi] + k)); if (w.length > 2) walls.push(w); });
    });
    walls.forEach(l => {
      for (let i = 0; i < l.length; i++) {
        const p = l[i], q = l[(i + 1) % l.length];
        tris.push([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]], [[p[0], p[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]]);
      }
    });
    return tris;
  }
  function stlBin(tris, name) {
    const buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf);
    const hdr = ('DY SHOP 3D ' + name).slice(0, 79);
    for (let i = 0; i < hdr.length; i++) dv.setUint8(i, hdr.charCodeAt(i) & 127);
    dv.setUint32(80, tris.length, true);
    let o = 84;
    tris.forEach(([a, b, c]) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
      [n, a, b, c].forEach(p => p.forEach(x => { dv.setFloat32(o, x, true); o += 4; }));
      o += 2;
    });
    return new Blob([buf], { type: 'model/stl' });
  }
  async function stl(o) {
    if (!window.earcut) throw new Error('earcut');
    await prep(o);
    const L = layout(o);
    const base = baseMesh(L);
    const text = textMesh(L, o);
    const b = bounds(L);
    return { base: stlBin(base, 'osnova'), text: stlBin(text, 'nadpis'), w: b[2] - b[0], h: b[3] - b[1], tris: [base.length, text.length] };
  }
  /* изпъкнал (пухкав) надпис: заоблен връх на стъпала по 0,1 мм точност */
  function erode(M) {               // разстояние до ръба (в пиксели) – chamfer 3×3
    const { a, W, H } = M, D = new Float32Array(W * H), INF = 1e9, r2 = Math.SQRT2;
    for (let i = 0; i < W * H; i++) D[i] = a[i] >= .5 ? INF : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!D[i]) continue;
      let v = D[i]; if (x) v = Math.min(v, D[i - 1] + 1); if (y) { v = Math.min(v, D[i - W] + 1); if (x) v = Math.min(v, D[i - W - 1] + r2); if (x < W - 1) v = Math.min(v, D[i - W + 1] + r2); } D[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!D[i]) continue;
      let v = D[i]; if (x < W - 1) v = Math.min(v, D[i + 1] + 1); if (y < H - 1) { v = Math.min(v, D[i + W] + 1); if (x < W - 1) v = Math.min(v, D[i + W + 1] + r2); if (x) v = Math.min(v, D[i + W - 1] + r2); } D[i] = v; }
    return D;
  }
  const PUFF = { wall: .5, R: 1.2, n: 4 };
  function puffy(M, z0) {
    const D = erode(M), tris = [], { wall, R, n } = PUFF;
    extrude(M, z0, z0 + wall, tris);
    let zp = z0 + wall;
    for (let k = 1; k <= n; k++) {
      const th = k * Math.PI / 2 / n, d = R * (1 - Math.cos(th - Math.PI / 4 / n)) * PX, z = z0 + wall + R * Math.sin(th);
      const a = new Float32Array(D.length); let any = false;
      for (let i = 0; i < D.length; i++) { const v = Math.min(1, Math.max(0, D[i] - d)); a[i] = v; if (v >= .5) any = true; }
      if (!any) break;
      extrude({ ...M, a }, zp, z, tris); zp = z;
    }
    return tris;
  }
  const textMesh = (L, o) => { const z0 = L.flex ? FX.body : BASE_H, z1 = L.flex ? FX.body + FX.top : BASE_H + TEXT_H;
    return o.puffy ? puffy(mask(L, drawText), z0) : extrude(mask(L, drawText), z0, z1, []); };
  /* основа; при подвижните букви – слой по слой: вилка / процеп / език / процеп / вилка */
  function baseMesh(L) {
    if (!L.flex) return extrude(mask(L, drawBase), 0, BASE_H, []);
    const z = FX.z, tris = [], m = p => mask(L, (c, l, s) => drawBase(c, l, s, p));
    const F = m('fork'), G = m('gap');
    extrude(F, z[0], z[1], tris); extrude(G, z[1], z[2], tris); extrude(m('tongue'), z[2], z[3], tris);
    extrude(G, z[3], z[4], tris); extrude(F, z[4], z[5], tris);
    return tris;
  }
  async function mesh(o) {
    if (!window.earcut) throw new Error('earcut');
    await prep(o);
    const L = layout(o), b = bounds(L);
    return { base: baseMesh(L), text: textMesh(L, o), box: b, w: b[2] - b[0], h: b[3] - b[1], zt: L.flex ? FX.body + FX.top : BASE_H + TEXT_H };
  }
  /* 3D преглед (WebGL): влачене = въртене, колелце/два пръста = мащаб, двоен клик = начало */
  /* STL (двоичен или текстов) → триъгълници */
  function parseSTL(buf) {
    const dv = new DataView(buf), n = buf.byteLength >= 84 ? dv.getUint32(80, true) : 0, tris = [];
    if (n && 84 + n * 50 === buf.byteLength) {
      for (let i = 0, o = 84; i < n; i++, o += 50) { const t = []; for (let v = 0; v < 3; v++) { const q = o + 12 + v * 12; t.push([dv.getFloat32(q, true), dv.getFloat32(q + 4, true), dv.getFloat32(q + 8, true)]); } tris.push(t); }
      return tris;
    }
    const txt = new TextDecoder().decode(buf), re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m, cur = [];
    while ((m = re.exec(txt))) { cur.push([+m[1], +m[2], +m[3]]); if (cur.length === 3) { tris.push(cur); cur = []; } }
    return tris;
  }
  /* 1–2 STL части → модел за прегледа (центриран, легнал на z=0) */
  function stlModel(parts) {
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    parts.forEach(T => T.forEach(t => t.forEach(v => { for (let k = 0; k < 3; k++) { if (v[k] < a[k]) a[k] = v[k]; if (v[k] > b[k]) b[k] = v[k]; } })));
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]];
    const mv = T => T.map(t => t.map(v => [v[0] - c[0], v[1] - c[1], v[2] - c[2]]));
    const w = b[0] - a[0], h = b[1] - a[1];
    return { base: mv(parts[0] || []), text: mv(parts[1] || []), box: [-w / 2, -h / 2, w / 2, h / 2], zt: b[2] - a[2], bz: b[2] - a[2], w, h };
  }
  function viewer(cv, opt) {
    const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: !!(opt && opt.keep) });
    if (!gl) return null;
    const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform mat4 R;varying vec3 v;void main(){v=(R*vec4(n,0.)).xyz;gl_Position=M*vec4(p,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec3 c;varying vec3 v;void main(){vec3 N=normalize(v);if(!gl_FrontFacing)N=-N;float d=max(dot(N,normalize(vec3(.35,.55,1.))),0.);float e=max(dot(N,normalize(vec3(-.6,-.4,.5))),0.);float s=pow(max(dot(N,normalize(vec3(.2,.3,1.))),0.),40.);gl_FragColor=vec4(c*(.34+.62*d+.16*e)+.12*s,1.);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    const aP = gl.getAttribLocation(pr, 'p'), aN = gl.getAttribLocation(pr, 'n'), uM = gl.getUniformLocation(pr, 'M'), uR = gl.getUniformLocation(pr, 'R'), uC = gl.getUniformLocation(pr, 'c');
    const P0 = opt && opt.pitch != null ? opt.pitch : -.45, FIT = (opt && opt.fit) || 1;
    let parts = [], ctr = [0, 0, 0], size = 50, bw = 50, bh = 30, bz = 0, yaw = -.3, pitch = P0, zoom = 1, spin = true, t0 = performance.now(), raf = 0;
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
    const rx = a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
    const ry = a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
    const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
    function draw() {
      raf = 0;
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      const t = (performance.now() - t0) / 1000;
      if (spin && t > 14) { yaw += Math.sin(t * .8) * .45; spin = false; }
      const y = yaw + (spin ? Math.sin(t * .8) * .45 : 0);
      const asp = W / H, f = 1 / Math.tan(.26), D = Math.max(bw / asp, bh, bz * 1.2) * f * .62 * FIT / zoom + 4, near = 1, far = D + size * 3;
      const P = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
      const R = mul(rx(pitch), ry(y));
      gl.uniformMatrix4fv(uM, false, mul(P, mul(tr(0, 0, -D), mul(R, tr(-ctr[0], -ctr[1], -ctr[2])))));
      gl.uniformMatrix4fv(uR, false, R);
      parts.forEach(q => {
        gl.uniform3fv(uC, q.c);
        gl.bindBuffer(gl.ARRAY_BUFFER, q.b);
        gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
        gl.drawArrays(gl.TRIANGLES, 0, q.n);
      });
      if (spin) loop();
    }
    const loop = () => { if (!raf) raf = requestAnimationFrame(draw); };
    function buf(tris, col) {
      const a = new Float32Array(tris.length * 18); let o = 0;
      tris.forEach(([p, q, r]) => {
        const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
        [p, q, r].forEach(x => { a.set(x, o); a.set(n, o + 3); o += 6; });
      });
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
      return { b, n: tris.length * 3, c: hex(col) };
    }
    /* управление с мишка и пръсти */
    const pts = new Map(); let pinch = 0;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (spin) { yaw += Math.sin((performance.now() - t0) / 1000 * .8) * .45; spin = false; } });
    cv.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      const [x, y] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = Math.min(4, Math.max(.5, zoom * d / pinch)); pinch = d; }
      else { yaw += (e.clientX - x) * .012; pitch = Math.max(-1.55, Math.min(1.55, pitch + (e.clientY - y) * .012)); }
      loop();
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.min(4, Math.max(.5, zoom * Math.exp(-e.deltaY * .0015))); loop(); }, { passive: false });
    cv.addEventListener('dblclick', () => { yaw = -.3; pitch = P0; zoom = 1; spin = true; t0 = performance.now(); loop(); });
    return {
      set(m, c1, c2) {
        parts.forEach(q => gl.deleteBuffer(q.b));
        if (m.parts) {                       /* много части с различни цветове (рамки за снимка) */
          parts = m.parts.filter(q => q.tris.length).map(q => buf(q.tris, q.c));
          ctr = m.ctr; bw = m.dims[0]; bh = m.dims[1]; bz = m.dims[2]; size = Math.max(bw, bh, bz);
          loop(); return;
        }
        parts = [buf(m.base, c1), buf(m.text, c2)];
        const b = m.box; ctr = [(b[0] + b[2]) / 2, -(b[1] + b[3]) / 2, (m.zt || BASE_H + TEXT_H) / 2]; bw = b[2] - b[0]; bh = b[3] - b[1]; bz = m.bz || 0; size = Math.max(bw, bh, bz);
        loop();
      },
      draw: loop,
      snap(type) { spin = false; yaw = -.3; draw(); return cv.toDataURL(type || 'image/png'); },
      reset() { yaw = -.3; pitch = P0; zoom = 1; spin = true; t0 = performance.now(); loop(); },
      stop() { spin = false; }
    };
  }
  /* кои шаблони/шрифтове се показват и в какъв ред (от DY Контрол): on = показани по ред, off = скрити; новите се добавят сами */
  function shown(all, on, off) {
    const def = all.filter(x => !x.hide);
    if (!Array.isArray(on)) return def;
    const r = on.map(id => all.find(x => x.id === id)).filter(Boolean);
    def.forEach(x => { if (!on.includes(x.id) && !(off || []).includes(x.id)) r.push(x); });
    return r.length ? r : def;
  }
  const slug = s => clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'ime';
  window.DYKC = { geo: { maskBox, extrude, stlBin, measure, PX }, FONTS, TPL, MAXLEN, shown, setCustom, parseSTL, stlModel, BASE_H, TEXT_H, FX, ready, render, stl, mesh, viewer, clean, slug, font, tpl };
})();
