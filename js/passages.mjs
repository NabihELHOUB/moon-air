// Passages dessinés entre deux matières : feuilles d'or posées une à une, fermeture éclair, laçage, franges du canapé.
// Chaque dessin reçoit c (0 → 1), l'avancée du défilement dans le passage.
const image = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const hasard = g => () => (g = (g * 16807) % 2147483647) / 2147483647;
const doux = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const or = (g, y0, y1, s = [[0, '#f6e2ac'], [.35, '#c9a45c'], [.7, '#8d6a33'], [1, '#4f3814']]) => { const l = g.createLinearGradient(0, y0, 0, y1); s.forEach(a => l.addColorStop(...a)); return l; };

// Cuir photographié tendu sur la toile, bord replié (arrondi qui prend la lumière) et vraie piqûre : chaque point de fil a son trou, son ombre et son reflet.
const cuirTendu = (g, im, z = .62, y = 0) => { if (!im) return null; const p = g.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix().translate(0, y).scale(z)); return p; };
const rempli = (g, f, w, vers) => {   // vers : de quel côté est le vide (−1 au-dessus, 1 au-dessous)
  for (const [d, lw, coul] of [[0, 5, '#0007'], [-3.5, 2.6, vers < 0 ? '#ffe9c93a' : '#ffe9c91c'], [-17, 5, '#0005'], [-5.5, 3, '#0003']]) { g.strokeStyle = coul; g.lineWidth = lw; g.beginPath(); for (let x = -20; x <= w + 20; x += 8) g.lineTo(x, f(x) + vers * d); g.stroke(); }
};
const couture = (g, f, w, e = 1) => {
  const L = 10 * e, P = 14.5 * e; g.save(); g.lineCap = 'round';
  for (const [dy, lw, coul, r] of [[0, 6 * e, '#0006', 0], [1.8, 3.2 * e, '#000b', 0], [0, 3 * e, '#7d5a28', .4], [-.5, 2 * e, '#c59a52', .9], [-1, .9 * e, '#f0d79acc', 2.4]]) {
    g.strokeStyle = coul; g.lineWidth = lw; g.beginPath(); for (let x = -P; x < w + P; x += P) { g.moveTo(x + r, f(x) + dy + .7); g.lineTo(x + L - r, f(x + L) + dy - .7); } g.stroke();
  }
  g.fillStyle = '#000c'; for (let x = -P; x < w + P; x += P) { g.beginPath(); g.arc(x - 1.6 * e, f(x) + .8, 1.5 * e, 0, 7); g.fill(); } g.restore();
};

const dessins = {
  // velours → mur : galon et franges dorées du canapé, qui se balancent quand on descend
  franges: { images: [], dessine(g, w, h, c, _, v, T = 0, P = null) {
    const pas = w < 700 ? 5 : 6, y = 20, L = h - 34;
    g.save(); g.shadowColor = '#000c'; g.shadowBlur = 16; g.shadowOffsetY = 10; g.fillStyle = '#0c1020'; g.fillRect(-30, -40, w + 60, y + 40); g.restore();
    for (let x = -10, i = 0; x < w + 10; x += pas, i++) {
      const r = Math.sin(i * 12.9898) * 43758.5; const q = r - Math.floor(r), long = L * (.86 + .14 * q), b = v * (.7 + .5 * q) + Math.sin(i * .05 + c * 9) * 2.4 + Math.sin(T * 1.3 + i * .09) * (1.6 + q) + Math.sin(T * .55 + i * .021) * 1.8 + (P ? P.vx * .9 * Math.exp(-(((x - P.x) / 80) ** 2)) * Math.exp(-(((P.y - h * .5) / h) ** 2)) : 0);
      for (const [dx, l, coul, lw] of [[2, long * .97, '#241703', pas * .75], [0, long, q > .55 ? '#b48c46' : q > .25 ? '#96713a' : '#6d5027', pas * .62], [-1, long * .9, '#e8cd8e66', 1]]) {
        g.strokeStyle = coul; g.lineWidth = lw; g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + b * .35, y + l * .55, x + dx + b, y + l); g.stroke();
      }
    }
    g.fillStyle = or(g, y - 9, y + 11); g.fillRect(0, y - 9, w, 20);
    g.strokeStyle = '#4f3814'; g.lineWidth = 1.4; g.beginPath(); for (let x = 0; x < w; x += 12) { g.moveTo(x, y + 9); g.quadraticCurveTo(x + 2, y, x + 8, y - 7); g.moveTo(x + 8, y + 9); g.quadraticCurveTo(x + 6, y, x, y - 7); } g.stroke();
    g.fillStyle = '#fff0c866'; g.fillRect(0, y - 8, w, 1.2);
  } },
  // mur → feuille d'or : le doreur pose ses carrés l'un après l'autre
  feuilles: { images: ['/moon-air/assets/matieres/feuille-or.webp'], dessine(g, w, h, c, [tex], _, T = 0, P = null) {
    // même taille de feuille que le mur du dessous, une seule feuille de la photo par carré
    const t = Math.max(w < 700 ? 46 : 70, w * .05), rang = Math.floor(h / t), col = Math.ceil(w / t) + 1, r = hasard(77), G = 129.3;
    for (let j = 0; j < rang; j++) for (let i = -1; i < col; i++) {
      const a = r(), b = r(), d = r(), e = r(), k = r(), bas = (j + 1) / rang, y = h - (rang - j - .5) * t;
      if (a > Math.pow(bas, 1.9) * 1.5 + .03 && j < rang - 1) continue;          // quelques feuilles isolées en haut, le mur entier en bas
      const p = doux((c * 1.6 - (1 - bas) * .75 - b * .4) * 3.2); if (p <= 0) continue;
      const libre = 1 - bas, s = t * 1.035, cx = i * t + t / 2, cy = y; let lx = 0, ly = 0, lr = 0, lf = 0;
      if (P) { const dx = cx - P.x, dy = cy - P.y, D = Math.hypot(dx, dy) || 1; lf = Math.exp(-((D / (t * 1.6)) ** 2)); lx = dx / D * lf * t * .22 + P.vx * lf * .8; ly = dy / D * lf * t * .14 - lf * 6; lr = lf * (e - .5) * .9 + P.vx * lf * .01; }
      const souffle = .35 + libre * 1.6; lr += Math.sin(T * 1.1 + a * 40) * .028 * souffle; ly += Math.sin(T * .8 + b * 30) * 1.6 * souffle; lx += Math.sin(T * .6 + d * 25) * 1.2 * souffle;
      g.save(); g.translate(lx, ly);
      g.translate(i * t + t / 2 + (b - .5) * 22 * libre, y + (d - .5) * 22 * libre - (1 - p) * 60); g.rotate((e - .5) * .34 * libre + (1 - p) * (e - .5) * 2.2 + lr); g.scale(1 + lf * .05, (1 - .35 * (1 - p)) * (1 + lf * .05)); g.globalAlpha = Math.min(1, p * 1.6);
      const z = hasard(1 + ((i + 2) * 7919 + j * 104729) % 2147480000), pt = 16; z(); z(); g.beginPath();
      for (let q = 0; q < 4 * pt; q++) { const f = (q % pt) / pt, v = z(), D = s / 2 - (v > .975 ? v * 5 : v * .9), u = -s / 2 + f * s, [X, Y] = q < pt ? [u, -D] : q < 2 * pt ? [D, u] : q < 3 * pt ? [-u, D] : [-D, -u]; q ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath();
      g.shadowColor = '#000b'; g.shadowBlur = 3 + 10 * (1 - p) + lf * 10; g.shadowOffsetY = 1.5 + 12 * (1 - p) + lf * 9; g.fillStyle = '#4a3214'; g.fill(); g.shadowColor = 'transparent'; g.clip();
      if (tex) g.drawImage(tex, 40 + Math.floor(k * 14) * G + 5, 2 + Math.floor(d * 7) * G + 5, G - 10, G - 10, -s / 2, -s / 2, s, s);
      g.fillStyle = `rgba(13,8,3,${.12 + .3 * Math.abs(i / col - .45) + .12 * e})`; g.fillRect(-s, -s, 2 * s, 2 * s);
      const l = g.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2), q = .5 + .5 * Math.sin(c * 6 + T * .9 + i * .7 + j) + lf * .6; l.addColorStop(0, '#ffe9b000'); l.addColorStop(.5, `rgba(255,233,176,${.05 + .17 * q * k})`); l.addColorStop(1, '#ffe9b000'); g.fillStyle = l; g.fillRect(-s, -s, 2 * s, 2 * s); g.restore();
    }
  } },
  // feuille d'or → cuir noir : la fermeture éclair d'un sac qui se referme. Ruban, dents et curseur sont de vraies pièces photographiées.
  zip: { images: ['/moon-air/assets/matieres/cuir-noir-scan.webp', '/moon-air/assets/cadres/ruban.webp', '/moon-air/assets/cadres/curseur.webp', '/moon-air/assets/cadres/doublure-or.webp'], dessine(g, w, h, c, [cuir, ruban, curseur, doublure], _, T = 0, P = null) {
    const e = w < 700 ? .74 : 1, m = h * .5, x0 = P && P.x0 != null ? P.x0 : -60 + (w - 20 - 60 * e) * doux(c * 1.02);
    this.x0 = x0; this.m = m; this.e = e; const pas = 13 * e, k = pas / 40, RH = 272 * k, haut = 22;
    const ouvre = x => { const d = Math.max(0, x - x0 + 4 * e); return 62 * e * (1 - Math.exp(-d / (230 * e))); }, R = 33 * e;   // R : bord du cuir, replié sur le ruban
    if (doublure) g.drawImage(doublure, 0, 60, 1200, 150, 0, m - 75 * e, w, 150 * e);
    const l = g.createLinearGradient(0, m - 70 * e, 0, m + 70 * e); l.addColorStop(0, '#000e'); l.addColorStop(.45, '#0006'); l.addColorStop(1, '#0004'); g.fillStyle = l; g.fillRect(0, m - 75 * e, w, 150 * e);
    for (const s of [-1, 1]) {
      // les deux rubans, colonne par colonne, pour suivre la courbe de l'ouverture ; les dents s'emboîtent d'un demi-pas
      if (ruban) for (const ombre of [1, 0]) { g.save(); g.translate(0, m); g.scale(1, s); if (ombre) g.globalAlpha = .55;
        for (let x = -2; x < w + 2; x += 2) { const u = ((x / k + (s < 0 ? 20 : 0)) % 640 + 640) % 640, y = ouvre(x) - 6.2 * e; if (ombre) { g.fillStyle = '#000'; g.fillRect(x, y + 5 * e - (s > 0 ? 3 : -5) * e, 2, 8 * e); } else g.drawImage(ruban, Math.min(u, 640 - 2 / k), 0, 2 / k, 272, x, y, 2.35, RH); }
        g.restore(); }
      const bord = x => m + s * (ouvre(x) + R), M = cuirTendu(g, cuir);
      g.save(); g.shadowColor = '#000'; g.shadowBlur = 11; g.shadowOffsetY = s < 0 ? 5 : -2;
      g.beginPath(); for (let x = -40; x <= w + 40; x += 8) g.lineTo(x, bord(x)); if (s < 0) { g.lineTo(w + 40, haut); g.lineTo(-40, haut); } else { g.lineTo(w + 40, h + 60); g.lineTo(-40, h + 60); }
      g.closePath(); g.fillStyle = '#171412'; g.fill(); g.restore(); if (M) { g.fillStyle = M; g.fill(); }
      rempli(g, bord, w, -s); couture(g, x => bord(x) + s * 11 * e, w, e);
      if (s < 0) { rempli(g, () => haut, w, -1); couture(g, () => haut + 11 * e, w, e); }
    }
    if (curseur) { const L = 176 * e, H = L * 624 / 1696; g.save(); g.translate(x0 + 30 * e, m); g.rotate(Math.sin(T * 1.6) * .012 + (P && P.prise ? .03 : 0)); g.shadowColor = '#000d'; g.shadowBlur = 12; g.shadowOffsetY = 8; g.shadowOffsetX = 3; g.drawImage(curseur, -L, -H * .5, L, H); g.restore(); }
  } },
  // rideau → cuir club : deux cuirs réunis par un vrai lacet, qu'on serre. Il sort de l'œillet, traverse, et passe sous le cuir d'en face.
  lacets: { images: ['/moon-air/assets/matieres/cuir-noir-scan.webp', '/moon-air/assets/matieres/cuir-club.webp', '/moon-air/assets/cadres/lacet.webp', '/moon-air/assets/cadres/oeillet.webp'], dessine(g, w, h, c, [haut, bas, lacet, oeillet], _, temps = 0) {
    const e = w < 700 ? .72 : 1, m = h / 2, j = (46 - 28 * doux(c) + Math.sin(temps * .9) * 1.8) * e, L = 84 * e, pas = 124 * e, n = Math.ceil(w / pas) + 3, x0 = (w - (n - 1) * pas) / 2, rec = 37 * e, O = 46 * e, E = 22 * e;
    const M = cuirTendu(g, haut, .45), T = g.createLinearGradient(0, m - j, 0, m + j); g.fillStyle = '#0a0807'; g.fillRect(0, m - j - 4, w, 2 * j + 8); if (M) { g.fillStyle = M; g.fillRect(0, m - j - 4, w, 2 * j + 8); }
    T.addColorStop(0, '#000e'); T.addColorStop(.5, '#0007'); T.addColorStop(1, '#0009'); g.fillStyle = T; g.fillRect(0, m - j - 4, w, 2 * j + 8);
    for (const [t, s, f] of [[haut, -1, '#171412'], [bas, 1, '#3a241a']]) {
      const b = m + s * j, y = s < 0 ? b - L : b, H = s < 0 ? L : h - b + 40; g.save(); g.shadowColor = '#000'; g.shadowBlur = 16; g.shadowOffsetY = s < 0 ? 7 : -2; g.fillStyle = f; g.fillRect(-30, y, w + 60, H); g.restore();
      const p = cuirTendu(g, t, .6, y); if (p) { g.fillStyle = p; g.fillRect(0, y, w, H); }
      rempli(g, () => b, w, -s); couture(g, () => b + s * 10 * e, w, e); if (s < 0) { rempli(g, () => y, w, -1); couture(g, () => y + 10 * e, w, e); }
    }
    const oeil = (i, s) => [x0 + i * pas, m + s * (j + rec)];
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const [x, y] = oeil(i, s); g.fillStyle = '#030202'; g.beginPath(); g.arc(x, y, O * .32, 0, 7); g.fill(); if (oeillet) { g.save(); g.shadowColor = '#000c'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.drawImage(oeillet, x - O / 2, y - O / 2, O, O); g.restore(); } }
    if (lacet) for (let i = -1; i < n; i++) for (const s of i % 2 ? [1, -1] : [-1, 1]) {
      const [x1, y1] = oeil(i, s), [x2, y2] = oeil(i + 1, -s), a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1), fin = l * (2 * j + rec) / (2 * j + 2 * rec), u = 20 + (i * 173 + (s + 1) * 130 + 1400) % 300;
      g.save(); g.beginPath(); s < 0 ? g.rect(0, 0, w, m + j) : g.rect(0, m - j, w, h); g.clip(); g.translate(x1, y1); g.rotate(a); g.shadowColor = '#000d'; g.shadowBlur = 8; g.shadowOffsetY = 5; g.shadowOffsetX = 2;
      g.drawImage(lacet, u, 0, Math.min(1380 - u, l * 128 / E), 128, 0, -E / 2, l, E); g.shadowColor = 'transparent';
      const d = g.createLinearGradient(0, -E / 2, 0, E / 2); d.addColorStop(0, '#0003'); d.addColorStop(.2, '#fff2'); d.addColorStop(.5, '#0000'); d.addColorStop(1, '#2a1a0a99'); g.fillStyle = d; g.fillRect(0, -E / 2 + .6, l, E - 1.2);
      const o = g.createLinearGradient(0, 0, l, 0), q = x => Math.min(1, Math.max(0, x / l)); o.addColorStop(0, '#040302'); o.addColorStop(q(3 * e), '#000e'); o.addColorStop(q(12 * e), '#0007'); o.addColorStop(q(24 * e), '#0000'); o.addColorStop(q(fin - 26 * e), '#0000'); o.addColorStop(q(fin + 8 * e), '#000c'); g.fillStyle = o; g.fillRect(0, -E / 2 + .6, l, E - 1.2); g.fillStyle = '#030202'; g.fillRect(-1, -E / 2 - .7, 4 * e, E + 1.4);
      g.restore();
    }
  } },
};

// Chaque passage vit en boucle tant qu'il est à l'écran (30 images/s), réagit à la souris ou au doigt ;
// le défilement règle l'avancée c. La fermeture éclair s'attrape par son curseur.
const souris = { x: -1e4, y: -1e4, vx: 0, t: 0 };
addEventListener('pointermove', e => { souris.vx += (e.clientX - souris.x) * (Date.now() - souris.t < 80 ? .5 : 0); souris.x = e.clientX; souris.y = e.clientY; souris.t = Date.now(); }, { passive: true });
export function passages(els, { reduced = false } = {}) {
  const items = els.map(el => {
    const d = dessins[el.dataset.passage], g = el.getContext('2d'), it = { el, d, g, im: null, w: 0, h: 0, c: 0, vu: -1, vit: 0, yAv: scrollY, charge: false, visible: false, P: {} };
    it.trace = (T = 0) => { const r = el.getBoundingClientRect(); Object.assign(it.P, { x: souris.x - r.left, y: souris.y - r.top, vx: souris.vx }); g.clearRect(0, 0, it.w, it.h); d.dessine.call(d, g, it.w, it.h, it.c, it.im, it.vit, T, it.P); };
    const taille = () => { const r = Math.min(2, devicePixelRatio || 1); it.w = el.clientWidth; it.h = el.clientHeight; el.width = it.w * r; el.height = it.h * r; g.setTransform(r, 0, 0, r, 0, 0); if (it.im) it.trace(performance.now() / 1000); };
    new ResizeObserver(taille).observe(el);
    new IntersectionObserver(([e]) => { it.visible = e.isIntersecting; if (it.visible) lance(); }).observe(el);
    it.taille = taille;
    if (el.dataset.passage === 'zip' && !reduced) attrape(it);
    return it;
  });
  let tourne = false, avant = 0;
  function lance() { if (!tourne && !reduced) { tourne = true; requestAnimationFrame(boucle); } }
  function boucle(now) {
    souris.vx *= .9; const vus = items.filter(i => i.visible && i.im);
    if (!items.some(i => i.visible)) { tourne = false; return; }
    if (now - avant > 31) { avant = now; vus.forEach(i => i.trace(now / 1000)); }
    requestAnimationFrame(boucle);
  }
  return items.map(it => c => {
    if (!it.charge) { it.charge = true; Promise.all(it.d.images.map(image)).then(a => { it.im = a; it.taille(); lance(); }); }
    const y = scrollY; it.vit += (Math.max(-16, Math.min(16, (it.yAv - y) * .22)) - it.vit) * .35; it.yAv = y;
    if (it.P.lache != null && Math.abs(c - it.P.lache) > .06) { it.P.x0 = null; it.P.lache = null; }   // on redescend : le défilement reprend la main
    if (c === it.vu) return; it.vu = it.c = c; if (it.im && (reduced || !tourne)) it.trace(0);
  });
}
// fermeture éclair : on prend le curseur à la souris ou au doigt et on la ferme ou on l'ouvre
function attrape(it) {
  const { el, d } = it, pres = e => { const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return Math.abs(x - (d.x0 ?? -999) + 50 * (d.e || 1)) < 110 * (d.e || 1) && Math.abs(y - (d.m || 0)) < 60; };
  el.style.pointerEvents = 'auto'; el.style.touchAction = 'pan-y';
  el.addEventListener('pointermove', e => { if (!it.P.prise) el.style.cursor = pres(e) ? 'grab' : ''; else { const r = el.getBoundingClientRect(); it.P.x0 = Math.max(-40, Math.min(it.w - 40, e.clientX - r.left - it.P.dx)); } });
  el.addEventListener('pointerdown', e => { if (!pres(e)) return; const r = el.getBoundingClientRect(); it.P.prise = true; it.P.dx = e.clientX - r.left - d.x0; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; e.preventDefault(); });
  const lache = () => { if (!it.P.prise) return; it.P.prise = false; it.P.lache = it.c; el.style.cursor = ''; };
  el.addEventListener('pointerup', lache); el.addEventListener('pointercancel', lache);
}
