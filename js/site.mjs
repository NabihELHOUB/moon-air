// Moon'air — comportements de la vitrine. Une seule boucle de défilement, aucune dépendance obligatoire.
import { luneDuLogo } from './lune-logo.mjs';
import { passages } from './passages.mjs';
import { journal } from './journal.mjs';
const root = document.documentElement;
const reduced = root.classList.contains('reduced');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- 0. Écran de chargement : le logo → sa lune se remplit, « L'ATELIER » s'y pose en relief → le logo ---------- */
const MOT = '/moon-air/assets/brand/mot-relief.webp';
const doux = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const loaderOn = root.classList.contains('loader-on');
const loaderDone = new Promise(res => {
  if (!loaderOn) return res();
  const fin = () => { root.classList.add('loaded'); setTimeout(() => root.classList.remove('loader-on'), 750); res(); };
  const cadre = $('[data-intro]'), lune = reduced ? null : luneDuLogo($('canvas', cadre), MOT);
  if (!lune) return void setTimeout(fin, 900);
  const toile = $('canvas', cadre), logo = $('.logo-entier', cadre), moon = $('.mot-moonair', cadre);
  let t0 = 0;
  const pas = now => {
    t0 ||= now; const t = now - t0;
    const va = doux(t, 620, 1700) * (1 - doux(t, 2500, 3350));            // remplissage, aller puis retour
    const joint = doux(t, 560, 1180) * (1 - doux(t, 2780, 3380));          // la coupe du logo se referme, puis se rouvre
    const mots = doux(t, 480, 760) * (1 - doux(t, 3000, 3350)), ecrit = doux(t, 1000, 1400) * (1 - doux(t, 2420, 2740));
    lune(va, joint, ecrit, -1 + 2 * doux(t, 900, 2750));
    toile.style.opacity = 1;
    logo.style.opacity = t < 1500 ? 1 - doux(t, 380, 620) : doux(t, 3330, 3560);
    moon.style.opacity = 1 - mots;
    if (t < 3750) requestAnimationFrame(pas); else fin();
  };
  requestAnimationFrame(pas);
});

/* ---------- 1. Entrée dans la boutique : se lance seule après le chargement, une fois, et reste sur le panneau ---------- */
const hero = $('.hero');
const film = $('.hero-film');
const video = $('.hero-video');
if (video) {
  const replay = $('[data-replay]');
  const texte = () => hero.classList.add('texte');
  const play = () => {
    film.classList.remove('fini'); replay.hidden = true; video.currentTime = 0;
    // lecture refusée (économie d'énergie, réseau) : la devanture reste en image, avec le texte
    video.play().catch(() => { texte(); replay.hidden = false; });
    setTimeout(texte, 1800);
  };
  video.addEventListener('playing', () => film.classList.add('joue'));
  // le cadre glisse vers la droite avant l'arrivée du panneau, pour que le texte ne passe jamais dessus
  video.addEventListener('timeupdate', () => { if (video.currentTime > 4.7) film.classList.add('fini'); });
  video.addEventListener('ended', () => { film.classList.add('fini'); replay.hidden = false; });
  if (reduced) { video.remove(); replay.remove(); texte(); }
  else {
    loaderDone.then(play);
    replay.addEventListener('click', play);
    // pause hors écran, reprise au retour
    let coupee = false;
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && !video.paused) { coupee = true; video.pause(); }
      else if (e.isIntersecting && coupee) { coupee = false; video.play().catch(() => {}); }
    }, { threshold: 0.1 }).observe(film);
  }
}

/* ---------- En-tête : grand logo en haut, la lune seule quand on descend ---------- */
const top = $('[data-top]');
const menuBtn = $('.top-menu'), menu = $('#menu-mobile');
menuBtn?.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', String(open)); menu.hidden = !open;
  menuBtn.querySelector('span').textContent = open ? 'Fermer' : 'Menu';
  document.body.style.overflow = open ? 'hidden' : '';
});
menu?.addEventListener('click', e => { if (e.target.closest('a')) menuBtn.click(); });

/* ---------- Apparitions ---------- */
const riseTargets = $$('.soin-copy, .grille, .stan-copy, .recit-col, .recit-press, .recit-quote, .lieu h2, .lieu-grid figure, .porte-texte, .sec-tete, .canaux, .relais, .infos, .proofs li');
riseTargets.forEach((el, i) => { el.setAttribute('data-rise', ''); el.style.transitionDelay = (i % 3) * 80 + 'ms'; });
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
riseTargets.forEach(el => io.observe(el));

/* ---------- Boucle de défilement : phase de lune, lune de l'atelier, porte signée ---------- */
const phaseShadow = $('[data-phase-shadow]');
const eclipse = $('.eclipse');
const luneAtelier = eclipse && luneDuLogo($('canvas', eclipse), MOT);
if (luneAtelier) $('.mot-atelier', eclipse).style.opacity = 0; // l'image ne sert que sans WebGL
const porte = $('[data-porte]');
const matieres = [...$$('[data-joint]').map(e => [e, 0.95, 0.35]), [$('.proofs'), 1, 0], [eclipse, 1, -0.9], [$('[data-rideaux]'), 0.72, 0.12], [$('.pied'), 1.15, 0.45]].filter(m => m[0]);
const toiles = $$('[data-passage]'), dessine = passages(toiles, { reduced });
let ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY, h = innerHeight, max = document.documentElement.scrollHeight - h;
  top.classList.toggle('scrolled', y > 40);
  // la lune passe de nouvelle à pleine : l'ombre glisse vers la droite
  const p = clamp(y / Math.max(1, max));
  phaseShadow?.setAttribute('cx', String(20 + p * 31));
  if (luneAtelier) {
    const r = eclipse.getBoundingClientRect();
    if (r.top < h && r.bottom > 0) {
      const t = reduced ? 1 : clamp((h * 0.55 - r.top) / (r.height - h * 0.75));
      luneAtelier(doux(t, 0.12, 0.85), 1, 1, -1 + 2 * t);
    }
  }
  toiles.forEach((el, i) => {
    const b = el.getBoundingClientRect();
    if (b.top < h * 1.6 && b.bottom > -200) dessine[i](reduced ? 1 : Math.round(clamp((h * 0.95 - b.top) / (h * 0.75)) * 400) / 400);
  });
  // matières : couture qui avance, reflet du laiton, poussière d'or, rideaux qui s'ouvrent (--c de 0 à 1)
  if (!reduced) for (const [el, de, a] of matieres) {
    const b = el.getBoundingClientRect();
    if (b.top < h * 1.2 && b.bottom > -200) el.style.setProperty('--c', clamp((h * de - b.top) / (h * (de - a))).toFixed(3));
  }
  if (porte && !reduced) {
    const r = porte.getBoundingClientRect();
    porte.style.setProperty('--encre', String(Math.round(clamp((h * 0.8 - r.top) / (r.height * 0.8)) * 100 * 1.02 - 0)));
  }
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll, { passive: true });
onScroll();

/* ---------- Porte signée : s'approcher d'une signature (position en %, agrandissement) ---------- */
if (porte) {
  const scene = $('.porte-scene', porte), cibles = $$('[data-cible]');
  // Survol : la porte s'ouvre et suit un peu la souris. Au doigt ou au clavier : un bouton, ou un appui sur la porte.
  const bouton = $('[data-porte-ouvrir]');
  let bloquee = false;
  const ouvre = on => {
    if (bloquee && on) return;
    porte.classList.toggle('ouverte', on);
    bouton?.setAttribute('aria-pressed', String(on)); if (bouton) bouton.textContent = on ? 'Refermer la porte' : 'Ouvrir la porte';
  };
  const penche = (x = 0, y = 0) => { scene.style.setProperty('--ry', x * 7 + 'deg'); scene.style.setProperty('--rx', -y * 3 + 'deg'); porte.style.setProperty('--lum', x.toFixed(2)); };
  bouton?.addEventListener('click', () => { if (bloquee) relache(); ouvre(!porte.classList.contains('ouverte')); });
  porte.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ouvre(true); });
  porte.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { ouvre(false); if (!bloquee) penche(); } });
  porte.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || bloquee || reduced) return;
    const r = porte.getBoundingClientRect(); penche((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - innerHeight / 2) / innerHeight * 2);
  });
  porte.addEventListener('click', () => { if (bloquee) relache(); else if (!matchMedia('(hover:hover)').matches) ouvre(!porte.classList.contains('ouverte')); });
  function relache() {
    bloquee = false; porte.classList.remove('loupe'); scene.classList.remove('vise'); scene.classList.add('quitte');
    cibles.forEach(x => x.setAttribute('aria-pressed', 'false'));
    scene.style.setProperty('--z', 1); scene.style.setProperty('--dx', '0px'); scene.style.setProperty('--dy', '0px');
    setTimeout(() => scene.classList.remove('quitte'), 1100);
  }
  cibles.forEach(b => {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      const actif = b.getAttribute('aria-pressed') !== 'true';
      cibles.forEach(x => x.setAttribute('aria-pressed', String(x === b && actif)));
      if (!actif) { relache(); return; }
      ouvre(false); penche(); bloquee = true; porte.classList.add('loupe'); scene.classList.add('vise');
      const [x, y, z] = b.dataset.cible.split(' ').map(Number), W = porte.clientWidth, H = porte.clientHeight, r = porte.getBoundingClientRect();
      // la signature vient au milieu de la partie visible de la porte, sans jamais découvrir les bords
      const haut = Math.max(0, -r.top), bas = Math.min(H, innerHeight - r.top);
      const visible = bas - haut > 160 && innerWidth > 860;
      const cy = visible ? (haut + bas) / 2 : H * y / 100, px = W * x / 100, py = H * y / 100;
      const dx = Math.min(px * (z - 1), Math.max(-(W - px) * (z - 1), W / 2 - px)), dy = Math.min(py * (z - 1), Math.max(-(H - py) * (z - 1), cy - py));
      for (const [k, v] of [['--x', x + '%'], ['--y', y + '%'], ['--z', z], ['--dx', dx + 'px'], ['--dy', dy + 'px']]) scene.style.setProperty(k, v);
      const ecran = r.top + py + dy;   // où la signature arrive à l'écran : on ne défile que si elle n'y est pas
      if (!visible || ecran < 180 || ecran > innerHeight - 140) scrollBy({ top: ecran - innerHeight * 0.45, behavior: reduced ? 'auto' : 'smooth' });
    });
  });
}

/* ---------- Légende qui suit l'artiste dans la vidéo (positions relevées par scripts/video/suivre-niro.py) ---------- */
$$('[data-suivi]').forEach(async el => {
  const v = el.parentElement.querySelector('video'); if (!v) return;
  let d; try { d = await (await fetch(el.dataset.suivi)).json(); } catch { return; }
  const P = d.points; let x = null, y = null;
  const pos = t => { let i = P.findIndex(p => p[0] > t); if (i <= 0) return null; const a = P[i - 1], b = P[i], k = (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3]]; };
  const boucle = () => {
    requestAnimationFrame(boucle);
    const t = v.currentTime, p = !v.paused && t < P[P.length - 1][0] - .5 ? pos(t) : null;
    el.classList.toggle('on', !!p && t > d.debut + .3);
    if (!p) return;
    // la vidéo est en « cover », calée en bas : on retrouve où tombe le point à l'écran
    const r = v.getBoundingClientRect(), q = el.parentElement.getBoundingClientRect(), vw = v.videoWidth || 720, vh = v.videoHeight || 960;
    const s = Math.max(r.width / vw, r.height / vh), ox = (r.width - vw * s) / 2, oy = r.height - vh * s;
    const cx = r.left - q.left + ox + p[0] * vw * s, cy = r.top - q.top + oy + p[1] * vh * s, demi = p[2] * vw * s / 2;
    const w = el.offsetWidth, h = el.offsetHeight, g = Math.max(r.left - q.left, 0), dr = Math.min(r.right, q.right) - q.left;
    const droite = (dr - (cx + demi)) > (cx - demi - g);   // la légende se met du côté où il y a le plus de place, jamais sur lui
    el.classList.toggle('droite', droite);
    const clamp = (n, a, b) => Math.min(Math.max(n, a), b);
    const tx = clamp(droite ? cx + demi + 8 : cx - demi - w - 8, g + 8, dr - w - 8);
    const ty = clamp(cy + (r.height * .12), r.top - q.top + 70, r.bottom - q.top - h - 90);
    x = x === null ? tx : x + (tx - x) * .18; y = y === null ? ty : y + (ty - y) * .18;   // suit en douceur
    el.style.transform = `translate(${x}px, ${y}px)`;
  };
  boucle();
});

/* ---------- Artistes : la photo passe en couleur ; s'il y a une vidéo, elle se lance
   (souris : au survol ; doigt : au premier toucher, le second ouvre Instagram).
   Sous-titres en Cormorant quand la personne parle face caméra ; bouton pour le son. ---------- */
{
  const cartes = $$('.art a');
  let sousTitres = null, active = null, pointeur = 'mouse';
  const chargerST = () => sousTitres ??= fetch('/moon-air/assets/artistes/clips/sous-titres.json').then(r => r.json()).catch(() => ({}));
  const icone = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path class="ondes" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="barre" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>';

  const ecranDe = a => {
    let ecran = a.querySelector('.art-ecran');
    if (ecran) return ecran;
    ecran = document.createElement('span');
    ecran.className = 'art-ecran';
    ecran.setAttribute('aria-hidden', 'true');
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, loop: true, preload: 'auto', src: a.dataset.video });
    v.setAttribute('playsinline', '');
    const ligne = document.createElement('span');
    ligne.className = 'art-st';
    ecran.append(v, ligne);
    a.querySelector('img').after(ecran);
    v.addEventListener('playing', () => a.classList.contains('actif') && a.classList.add('joue'));
    if (a.dataset.st) chargerST().then(t => { ecran.liste = t[a.dataset.st] || []; });
    return ecran;
  };

  const suivreST = (a, ecran) => {
    const v = ecran.firstChild, ligne = ecran.lastChild;
    let courant = null;
    const pas = () => {
      if (active !== a) { ligne.classList.remove('on'); return; }
      const t = v.currentTime, l = (ecran.liste || []).find(([d, f]) => t >= d && t < f);
      const texte = l ? l[2] : null;
      if (texte !== courant) {
        courant = texte;
        if (texte) { ligne.textContent = texte; ligne.classList.add('on'); } else ligne.classList.remove('on');
      }
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };

  const lancer = a => {
    if (active === a) return;
    if (active) arreter(active);
    active = a;
    a.classList.add('actif');
    if (!a.dataset.video) return;
    const ecran = ecranDe(a), v = ecran.firstChild;
    v.play().catch(() => {});
    if (a.dataset.st) suivreST(a, ecran);
  };

  const arreter = a => {
    a.classList.remove('actif', 'joue');
    if (active === a) active = null;
    const ecran = a.querySelector('.art-ecran');
    if (!ecran) return;
    const v = ecran.firstChild;
    v.pause();
    v.muted = true;
    const b = a.parentElement.querySelector('.art-son');
    if (b) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Écouter le témoignage'); }
    setTimeout(() => { if (active !== a) v.currentTime = 0; }, 600);
  };

  cartes.forEach(a => {
    a.addEventListener('pointerdown', e => { pointeur = e.pointerType; });
    // Sur la carte entière (le bouton du son est à côté du lien, dans la même carte).
    const li = a.parentElement;
    li.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') lancer(a); });
    li.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') arreter(a); });
    a.addEventListener('focus', () => lancer(a));
    li.addEventListener('focusout', e => { if (!li.contains(e.relatedTarget) && !li.matches(':hover')) arreter(a); });
    a.addEventListener('click', e => {
      if (pointeur !== 'mouse' && !a.classList.contains('actif')) { e.preventDefault(); lancer(a); }
    });
    if (!a.dataset.st) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'art-son';
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', 'Écouter le témoignage');
    b.innerHTML = icone;
    b.addEventListener('click', () => {
      lancer(a);
      const v = ecranDe(a).firstChild, son = v.muted;
      v.muted = !son;
      if (son) v.play().catch(() => {});
      b.setAttribute('aria-pressed', String(son));
      b.setAttribute('aria-label', son ? 'Couper le son' : 'Écouter le témoignage');
    });
    a.after(b);
  });

  // Au doigt : toucher ailleurs arrête la vidéo en cours.
  document.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' && active && !e.target.closest('.art')) arreter(active);
  });
}

/* ---------- Visite filmée : lecture seulement à l'écran, jamais si mouvement réduit ---------- */
$$('video[data-auto]').forEach(v => {
  if (reduced) { v.setAttribute('controls', ''); return; }
  new IntersectionObserver(([e]) => { e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { threshold: 0.35 }).observe(v);
});

/* ---------- Sorties de l'atelier : chaque boîte reste fermée jusqu'à ce qu'on la survole ou la touche.
   Alors, dans l'ordre : (la balle tombe,) le couvercle s'ouvre, puis la photo sort de la boîte. Au téléphone, un 2e toucher l'agrandit. ---------- */
{
  const boites = $$('.boite'), tel = matchMedia('(max-width:860px)'), OUVRE = 1000;
  let balles = null;
  if (!reduced) {
    boites.forEach(b => b.classList.add('fermee'));
    const avecBalle = boites.filter(b => b.classList.contains('a-balle'));
    // la 3D des balles ne se charge qu'à l'approche des boîtes
    const pres = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { pres.disconnect(); import('./balles.mjs').then(m => m.monter(avecBalle)).then(x => { balles = x; }).catch(() => {}); } }, { rootMargin: '600px' });
    avecBalle.forEach(b => pres.observe(b));
  }
  const cote = b => ((tel.matches ? b.dataset.coteTel : b.dataset.cote) === 'd' ? 1 : -1);
  // balle en image seule (sans WebGL) : elle glisse et sort de l'écran
  const tombeImage = (b, dir) => new Promise(ok => {
    const balle = $('.boite-balle', b), r = balle.getBoundingClientRect();
    const bord = dir > 0 ? innerWidth - r.left + 40 : r.right + 40;
    balle.animate([{ transform: 'none' }, { transform: `translate(${dir * bord}px,60px) rotate(${dir * 540}deg)` }], { duration: 1100, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' })
      .finished.then(() => b.classList.add('balle-partie'));
    setTimeout(ok, 600);
  });
  async function ouvre(b) {
    if (b._etat && b._etat !== 'ferme') return; b._etat = 'ouvre';
    if (b.classList.contains('a-balle') && !b.classList.contains('balle-partie')) {
      b.classList.add('entrouverte');                       // le couvercle bouge à peine : la balle part
      await (balles ? balles.lance(b, cote(b)) : tombeImage(b, cote(b)));
      await new Promise(r => setTimeout(r, 180));
      b.classList.remove('entrouverte');
    }
    b.classList.remove('fermee');
    clearTimeout(b._t); b._t = setTimeout(() => { b._etat = 'ouvert'; if (b._veut) b.classList.add('montre'); }, OUVRE);
  }
  function ferme(b) {
    b._veut = false; if (b._etat !== 'ouvert') return;
    b.classList.remove('montre'); b._etat = 'ferme';
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.add('fermee'), 260);
  }
  if (!reduced) boites.forEach(b => {
    b._etat = 'ferme';
    b.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; b._veut = true; ouvre(b); });
    b.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; b._veut = false; if (b._etat === 'ouvert') ferme(b); else { const t = setInterval(() => { if (b._veut) return clearInterval(t); if (b._etat === 'ouvert') { clearInterval(t); ferme(b); } }, 120); } });
    b.addEventListener('focusin', () => { b._veut = true; ouvre(b); });
    b.addEventListener('focusout', () => { b._veut = false; ferme(b); });
    // toucher : le 1er ouvre (et referme les autres), le suivant agrandit la photo
    b.addEventListener('click', e => {
      if (b._etat === 'ouvert' && b.classList.contains('montre')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      boites.forEach(o => { if (o !== b) ferme(o); });
      b._veut = true; if (b._etat === 'ouvert') b.classList.add('montre'); else ouvre(b);
    }, true);
  });
}

/* ---------- Pied de page : le feu doré traverse le cuir et y laisse le logo. Rejoué à chaque retour en descendant ---------- */
const feu = $('[data-feu]');
if (feu && !reduced) {
  const v = $('video', feu); let sorti = true;
  v.addEventListener('ended', () => feu.classList.remove('brule'));
  new IntersectionObserver(([e]) => { if (e.isIntersecting) v.preload = 'auto'; }, { rootMargin: '900px' }).observe(feu);
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio > .55 && sorti) { sorti = false; v.currentTime = 0; v.play().catch(() => feu.classList.remove('brule')); }
    else if (!e.isIntersecting) { sorti = true; v.pause(); feu.classList.add('brule'); v.currentTime = 0; }   // hors écran : le cuir redevient nu
  }, { threshold: [0, .56] }).observe(feu);
}

/* ---------- Créations : agrandir ---------- */
const dlg = $('[data-zoom-dialog]');
$$('[data-zoom]').forEach(b => b.addEventListener('click', () => {
  const img = b.querySelector('img');
  dlg.querySelector('img').src = img.src; dlg.querySelector('img').alt = img.alt; dlg.showModal();
}));
// le journal : on feuillette les coins, un clic l'agrandit
const page = $('[data-journal]');
if (page) {
  journal(page, { reduced });
  page.addEventListener('click', () => { const i = $('img', page); dlg.querySelector('img').src = i.src; dlg.querySelector('img').alt = i.alt; dlg.showModal(); });
}
$('[data-zoom-close]')?.addEventListener('click', () => dlg.close());
dlg?.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });


/* ---------- 2. 3D : chargée seulement quand la section approche ---------- */
const stage = $('.soin-stage');
if (stage) {
  // un onglet touché avant la fin du chargement n'est pas perdu : il est rejoué quand la 3D est prête
  let pret = false, voulu = null;
  $$('[data-objet]').forEach(b => b.addEventListener('click', () => { if (!pret) voulu = b; }));
  const lazy = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; lazy.disconnect();
    try { const m = await import('./objets-3d.mjs'); m.monter(stage, { reduced }); pret = true; voulu?.click(); }
    catch (err) { console.warn('3D indisponible', err); stage.classList.add('sans-3d'); }
  }, { rootMargin: '400px' });
  lazy.observe(stage);
}
