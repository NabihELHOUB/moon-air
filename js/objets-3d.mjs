// « Ce qu'on soigne » : sac à main, casquette, basket — dans cet ordre (Mounir, RDV 15:10).
// Maquette : trois vrais modèles de marque, préparés par scripts/3d/reels/ et rangés dans public/models-prives (hors git, hors publication).
// Sans ce dossier, la page montre un sac et une casquette noir et or sans marque, modélisés ici.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const OR = 0xc9a45c;
const BASKET_S = 0.95;

export function monter(stage, { reduced = false } = {}) {
  const canvas = stage.querySelector('canvas');
  const legende = stage.querySelector('.eclate-legende');
  const tabs = [...document.querySelectorAll('[data-objet]')];
  const hint = document.querySelector('[data-soin-hint]');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.debug.checkShaderErrors = false; // cette vérification bloque la page le temps de préparer chaque matière ; à remettre à true pour déboguer

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.45, 4.6);
  camera.lookAt(0, 0, 0);

  // Lumière du soir : clé chaude en haut à gauche, contre-jour doré, débouchage froid très faible
  const key = new THREE.DirectionalLight(0xffe2b0, 3.2); key.position.set(-3, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd8b26a, 2.2); rim.position.set(3, 1.5, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x9fb4d0, 0.25); fill.position.set(2, -1, 3); scene.add(fill);

  // Ombre de contact
  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
  })();
  const ombre = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = -0.92; scene.add(ombre);

  const tex = new THREE.TextureLoader();
  const grain = tex.load('/moon-air/assets/matieres/cuir-graine-noir.jpg');
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3);

  const cuir = (color = 0x14110f, cc = 0.25, rough = 0.52) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, bumpMap: grain, bumpScale: 0.6, sheen: 0.35, sheenColor: new THREE.Color(0x6b5a44), sheenRoughness: 0.5, clearcoat: cc, clearcoatRoughness: 0.5 });
  const laiton = new THREE.MeshStandardMaterial({ color: OR, metalness: 1, roughness: 0.28 });
  const fil = new THREE.LineDashedMaterial({ color: 0xd9b874, dashSize: 0.035, gapSize: 0.025, transparent: true, opacity: 0.9 });

  // Vrais modèles (dossier privé, jamais publié). S'il manque, sac et casquette retombent sur les pièces sans marque, l'onglet Basket se masque.
  const objets = { sac: new THREE.Group(), casquette: new THREE.Group(), basket: new THREE.Group() };
  for (const o of Object.values(objets)) { o.visible = false; scene.add(o); }
  let actif = 'sac';
  objets.sac.visible = true;

  let pieces = null, jumelle = null;
  const P = '/moon-air/models-prives/';
  const gltf = new GLTFLoader();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const enCours = []; // images demandées, pour savoir quand un objet est complet
  const image = (nom, { couleur = false, tuile = false } = {}) => {
    let t; enCours.push(new Promise(ok => { t = tex.load(P + nom, ok, undefined, ok); })); t.flipY = false; t.anisotropy = aniso;
    if (couleur) t.colorSpace = THREE.SRGBColorSpace;
    if (tuile) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const charger = async (nom, matieres) => {
    const { scene: racine } = await gltf.loadAsync(P + nom + '.glb?v=7');   // ?v= : à changer quand un modèle est retouché, sinon le navigateur garde l'ancien
    const ms = []; racine.updateMatrixWorld(true);
    racine.traverse(o => { if (o.isMesh) ms.push(o); });
    const mats = matieres();
    for (const m of ms) { m.piece = m.material.name; m.material = mats[m.piece] || mats.defaut; }
    return { racine, ms };
  };
  const marque = () => {
    const c = stage.querySelector('canvas'), n = stage.querySelector('.soin-note');
    c.setAttribute('aria-label', 'Pièce en 3D : sac, casquette ou paire de baskets');
    if (n) n.textContent = 'Marques montrées pour l’exemple, sans partenariat. Modèles 3D : emelyarules, vanart, studioaira (CC BY / BY-NC), retouchés.';
  };

  // Seul le sac est à l'écran au départ : la casquette et la basket (≈ 11 Mo) attendent que le sac soit complet et la scène visible, ou qu'on vise un onglet.
  const attente = {}, lances = {};
  const lancer = nom => lances[nom] ??= attente[nom]?.() ?? Promise.resolve();
  const lancerTout = () => { lancer('casquette'); lancer('basket'); };
  // prépare les matières sans bloquer, avant que l'objet n'apparaisse
  const prepare = o => renderer.compileAsync(o, camera, scene).catch(() => {});

  // Sac : toile enduite Monogram, cuir naturel, laiton
  const sacPret = charger('sac', () => {
    const cuirS = new THREE.MeshPhysicalMaterial({ map: image('sac-cuir.jpg', { couleur: true }), roughnessMap: image('sac-orm.jpg'), metalness: 1, roughness: 1, normalMap: image('sac-relief.jpg'), side: THREE.DoubleSide });
    cuirS.metalnessMap = cuirS.roughnessMap;
    const t = image('toile-sac.jpg', { couleur: true, tuile: true }), g = image('toile-grain.jpg', { tuile: true });
    const ao = image('sac-ao.jpg');
    t.channel = g.channel = 1; // seconde nappe d'UV : la toile, à l'échelle réelle du motif
    return { cuir: cuirS, defaut: cuirS, toile: new THREE.MeshPhysicalMaterial({ map: t, normalMap: g, normalScale: new THREE.Vector2(0.5, 0.5), aoMap: ao, roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.45, side: THREE.DoubleSide }) };
  }).then(({ racine }) => { racine.scale.setScalar(0.92); racine.position.y = 0.02; objets.sac.add(racine); marque(); })
    .catch(() => { objets.sac.add(fabriquerSac(cuir, laiton, fil)); lancerTout(); }) // pas de dossier privé : l'onglet Basket doit se masquer tout de suite
    .then(() => Promise.all(enCours));

  // Casquette : toile GG
  attente.casquette = () => charger('casquette', () => {
    const toile = new THREE.MeshPhysicalMaterial({ map: image('casquette-toile-2k.webp', { couleur: true }), normalMap: image('casquette-relief.jpg'), normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.82, sheen: 0.3, sheenColor: new THREE.Color(0x9a8462), sheenRoughness: 0.6, side: THREE.DoubleSide });
    return { toile, defaut: toile, attache: new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: 0.55, side: THREE.DoubleSide }), dessous: new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 0.8, side: THREE.DoubleSide }) };
  }).then(({ racine }) => { const g = new THREE.Group(); g.add(racine); g.scale.setScalar(0.88); g.rotation.x = 0.1; objets.casquette.add(g); })
    .catch(() => { objets.casquette.add(fabriquerCasquette((c) => cuir(c, 0.04, 0.7), laiton, fil)); }).then(() => prepare(objets.casquette));

  // Basket : scan d'une vraie Air Max 90, repeinte noir et or.
  // Celle de devant est découpée en vraies couches (scripts/3d/reels/eclate-propre.py) : tige, semelle de propreté, semelle intermédiaire,
  // bulle d'air, semelle d'usure ; chaque tranche est refermée et bordée d'un filet doré. La deuxième de la paire est le scan entier, en miroir.
  const peauAM = (carte) => {
    const orm = image('airmax90-orm.jpg');
    return new THREE.MeshPhysicalMaterial({ map: image(carte, { couleur: true }), roughnessMap: orm, metalnessMap: orm, metalness: 1, roughness: 1, normalMap: image('airmax90-relief.jpg'), normalScale: new THREE.Vector2(1.5, 1.5), envMapIntensity: 1.25, side: THREE.DoubleSide });
  };
  // filets dorés des tranches : invisibles quand la paire est assemblée (sinon les deux chaussures ne seraient plus pareilles)
  const filetOr = laiton.clone(); filetOr.transparent = true; filetOr.opacity = 0;
  const toileNue = new THREE.MeshStandardMaterial({ color: 0x15120f, roughness: 0.85, bumpMap: grain, bumpScale: 0.8, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
  // numéros dorés posés sur les pièces (une seule pastille par numéro : la pièce de droite si elle a une jumelle)
  let pastilles = [];
  const numeros = (ps) => {
    const par = new Map();
    for (const p of ps) if (p.ancre && p.num) (par.get(p.num) || par.set(p.num, []).get(p.num)).push(p);
    for (const [num, l] of par) {
      const el = document.createElement('span'); el.className = 'pastille'; el.textContent = num; stage.appendChild(el);
      pastilles.push({ el, l });
    }
  };
  const v3 = new THREE.Vector3();
  attente.basket = () => Promise.all([
    charger('airmax90-demontee', () => ({
      peau: peauAM('airmax90-noir-or.jpg'),
      coupe: new THREE.MeshLambertMaterial({ color: 0x1c1510, side: THREE.DoubleSide }), // tranche de mousse noire, mate : aucun reflet qui la ferait paraître grise
      lisere: filetOr,
      tranche: new THREE.MeshStandardMaterial({ color: 0x2a160b, roughness: 0.6 }), // tranche de cuir teintée, comme à l'atelier
      premiere: new THREE.MeshStandardMaterial({ color: 0x8d8579, roughness: 0.95, bumpMap: grain, bumpScale: 0.4, side: THREE.DoubleSide }), // toile de la première
      poche: new THREE.MeshBasicMaterial({ color: 0x050403, side: THREE.DoubleSide }),
      proprete: new THREE.MeshPhysicalMaterial({ color: 0x4a210c, roughness: 0.55, specularIntensity: 0.25, bumpMap: grain, bumpScale: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5, envMapIntensity: 0.35 }), // cuir cognac : l'accent de la maison
      air: new THREE.MeshPhysicalMaterial({ color: 0xf1e2bd, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.5, specularIntensity: 1, envMapIntensity: 3.2, side: THREE.DoubleSide }), // bulle transparente dorée, lue par ses reflets
      defaut: laiton,
    })),
    charger('airmax90', () => ({ defaut: peauAM('airmax90-miroir.jpg') })),
  ]).then(([{ racine }, { racine: double, ms: ms2 }]) => {
    // de haut en bas, dans l'ordre de la légende
    // chaque pièce porte sa direction de sortie, son point d'accroche et son numéro (glTF extras, scripts/3d/reels/demonter.py)
    const NUM = { 0: 8, 2: 1, 3: 2, 4: 3, 6: 4, 7: 5, 8: 6, 9: 7, 10: 9, 11: 10, 12: 11, 13: 12, 14: 13 };
    pieces = racine.children.map(n => ({ mesh: n, base: n.position.clone(), dir: new THREE.Vector3(...(n.userData.dir || [0, 0, 0])),
      ancre: n.userData.ancre && new THREE.Vector3(...n.userData.ancre), num: NUM[n.userData.num] }));
    // la tige de base : quand les pièces cousues s'en détachent, elle redevient la toile nue (sans leurs dessins en double)
    const tige = racine.getObjectByName('tige');
    [...(tige ? [tige] : [])].flatMap(n => { const l = []; n.traverse(x => l.push(x)); return l; }).forEach(o => { if (o.isMesh && o.piece === 'peau') { const nue = new THREE.Mesh(o.geometry, toileNue); o.add(nue); } });
    numeros(pieces);
    jumelle = double; jumelle.scale.x = -1;
    for (const o of ms2) {
      if (o.piece !== 'talon') continue; // le contrefort porte un texte : on le remet à l'endroit
      o.geometry.computeBoundingBox(); const cx = (o.geometry.boundingBox.min.x + o.geometry.boundingBox.max.x) / 2;
      o.scale.x = -1; o.position.x = 2 * cx;
    }
    objets.basket.add(racine, jumelle);
    objets.basket.scale.setScalar(BASKET_S);
    return prepare(objets.basket);
  }).catch(() => { tabs.find(b => b.dataset.objet === 'basket')?.setAttribute('hidden', ''); });

  // ---------- Onglets ----------
  let bascule = 0; // 0..1 animation d'échange
  let prochain = null;
  let voulu = actif;
  tabs.forEach(b => ['pointerenter', 'focus'].forEach(ev => b.addEventListener(ev, () => lancer(b.dataset.objet))));
  tabs.forEach(b => b.addEventListener('click', async () => {
    const nom = b.dataset.objet;
    if (nom === voulu) return;
    voulu = nom;
    tabs.forEach(t => t.setAttribute('aria-selected', String(t === b)));
    await lancer(nom);                    // l'objet précédent reste à l'écran tant que le suivant n'est pas prêt
    if (voulu !== nom) return;            // un autre onglet a été touché entre-temps
    if (nom === actif && !prochain) return;
    prochain = nom; bascule = 0;
    if (hint) hint.textContent = prochain === 'basket' ? 'Fais-la tourner du doigt, puis descends : elle se décompose pièce par pièce.' : 'Fais-la tourner du doigt.';
  }));

  // ---------- Rotation au doigt, avec inertie ----------
  let rotY = 0.4, vit = 0, drag = false, lastX = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lastX; lastX = e.clientX; vit = dx * 0.008; rotY += vit; });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointercancel', () => { drag = false; });

  // ---------- Taille ----------
  const resize = () => { const r = stage.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(stage); resize();

  // ---------- Éclaté piloté par le défilement de la section ----------
  let forceEx = null;
  const eclatement = () => {
    if (forceEx !== null) return forceEx;
    const r = stage.getBoundingClientRect(); const h = innerHeight; const c = r.top + r.height / 2;
    return Math.min(1, Math.max(0, (h * 0.86 - c) / (h * 0.34))); // finie quand la scène est au milieu de l'écran : rien ne sort du cadre
  };

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) sacPret.then(lancerTout); }).observe(stage);

  const clock = new THREE.Clock();
  let ex = 0;
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!drag) { vit *= 0.94; rotY += vit + (reduced ? 0 : dt * 0.25 * (1 - ex)); }

    // échange d'objet : le sortant rétrécit, l'entrant grandit
    if (prochain) {
      bascule = Math.min(1, bascule + dt * 2.6);
      const s = bascule < 0.5 ? 1 - bascule * 2 : (bascule - 0.5) * 2;
      if (bascule >= 0.5 && actif !== prochain) { objets[actif].visible = false; actif = prochain; rotY = actif === 'basket' ? 1.1 : 0.4; vit = 0; objets[actif].visible = true; }
      objets[actif].scale.setScalar((actif === 'basket' ? BASKET_S : 1) * (0.6 + 0.4 * easeOut(s)));
      if (bascule >= 1) prochain = null;
    }
    const o = objets[actif];
    o.position.x = innerWidth > 860 ? -0.3 * easeInOut(ex) : 0;
    o.rotation.y = (actif === 'basket' ? -0.5 : 0) + rotY;
    o.position.y = (actif === 'basket' ? -0.05 : 0) + (reduced ? 0 : Math.sin(t * 0.9) * 0.025);
    if (actif === 'basket' && !prochain) o.scale.setScalar(BASKET_S * (1 - 0.12 * easeInOut(ex))); // éclatée, elle recule un peu pour tenir entière

    // éclaté
    const cible = actif === 'basket' && pieces ? eclatement() : 0;
    ex += (cible - ex) * Math.min(1, dt * 6);
    if (cible > 0.05 && !drag && !reduced) { const but = 1.25 + Math.round((rotY - 1.25) / (2 * Math.PI)) * 2 * Math.PI; rotY += (but - rotY) * Math.min(1, dt * 3) * ex; } // de trois quarts pour lire les pièces
    if (pieces) {
      const e = easeInOut(ex);
      pieces.forEach(p => p.mesh.position.copy(p.dir).multiplyScalar(e).add(p.base));
      filetOr.opacity = Math.min(1, Math.max(0, (e - 0.03) / 0.2)); filetOr.visible = filetOr.opacity > 0;
      toileNue.opacity = Math.min(1, Math.max(0, (e - 0.1) / 0.4)); toileNue.visible = toileNue.opacity > 0;
      const r = pieces[0].mesh.parent; // en paire, côte à côte ; à l'éclaté, la jumelle recule et laisse la place
      r.position.set(0.42 * (1 - e), 0, 0.12 * (1 - e)); jumelle.position.set(-0.42 - e * 0.5, 0, -0.12 - e * 1.4);
      jumelle.scale.set(-1 + e, 1 - e, 1 - e); jumelle.visible = e < 0.98;
    }
    if (pastilles.length) {
      const W = canvas.clientWidth, Hh = canvas.clientHeight, on = actif === 'basket' && ex > 0.7;
      o.updateMatrixWorld(true);
      for (const { el, l } of pastilles) {
        // pièce en deux (gauche / droite) : la pastille va sur celle qui est du côté de l'œil
        let best = null;
        for (const p of l) { const w = p.ancre.clone().applyMatrix4(p.mesh.matrixWorld).project(camera); if (!best || w.z < best.z) best = w; }
        v3.copy(best);
        el.style.transform = `translate(${(v3.x * .5 + .5) * W}px, ${(-v3.y * .5 + .5) * Hh}px) translate(-50%, -50%)`;
        el.classList.toggle('on', on);
      }
    }
    if (legende) legende.hidden = !(actif === 'basket'); legende?.classList.toggle('on', actif === 'basket' && ex > 0.35);

    renderer.render(scene, camera);
  });

  // pilotage pour la page labo (réglages, captures)
  return {
    montrer(nom) { tabs.find(t => t.dataset.objet === nom)?.click(); if (!tabs.length) { objets[actif].visible = false; actif = nom; objets[nom].visible = true; objets[nom].scale.setScalar(nom === 'basket' ? BASKET_S : 1); } },
    angle(a) { rotY = a; vit = 0; reduced = true; },
    eclate(v) { forceEx = v; },
    debug() { return pieces && pieces.map(p => [p.mesh.piece, p.mesh.position.toArray().map(n => n.toFixed(2)).join('/')]); },
  };
}

const easeOut = x => 1 - Math.pow(1 - x, 3);
const easeInOut = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

/* ---------- Sac à main : forme « doctor bag » générique, cuir noir, laiton, coutures dorées ---------- */
function fabriquerSac(cuir, laiton, fil) {
  const g = new THREE.Group();
  const w = 1.5, h = 1.0, d = 0.62, r = 0.16;
  // profil de face : trapèze arrondi (plus large en bas)
  const s = new THREE.Shape();
  const bw = w / 2, tw = w / 2 * 0.82;
  s.moveTo(-bw + r, -h / 2); s.lineTo(bw - r, -h / 2); s.quadraticCurveTo(bw, -h / 2, bw, -h / 2 + r);
  s.lineTo(tw, h / 2 - r); s.quadraticCurveTo(tw - 0.02, h / 2, tw - r, h / 2);
  s.lineTo(-tw + r, h / 2); s.quadraticCurveTo(-tw + 0.02, h / 2, -tw, h / 2 - r);
  s.lineTo(-bw, -h / 2 + r); s.quadraticCurveTo(-bw, -h / 2, -bw + r, -h / 2);
  const corps = new THREE.ExtrudeGeometry(s, { depth: d - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 8, curveSegments: 24 });
  corps.translate(0, 0, -(d - 0.16) / 2);
  const mCorps = new THREE.Mesh(corps, cuir(0x15110e)); g.add(mCorps);
  // bande du haut (fermeture), un peu plus claire
  const bande = new THREE.Mesh(new THREE.BoxGeometry(tw * 2 - 0.1, 0.06, d - 0.02), cuir(0x1c1713)); bande.position.y = h / 2 + 0.07; g.add(bande);
  // coutures de façade (contour du profil, décalé vers l'intérieur)
  const pts = s.getSpacedPoints(160).map(p => new THREE.Vector3(p.x * 0.9, p.y * 0.88, (d - 0.16) / 2 + 0.081));
  const couture = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fil); couture.computeLineDistances(); g.add(couture);
  const couture2 = couture.clone(); couture2.position.z = -(d - 0.16) - 0.162; g.add(couture2);
  // poignées : deux arcs en cuir roulé
  for (const z of [-0.12, 0.12]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.42, h / 2 + 0.06, z), new THREE.Vector3(-0.36, h / 2 + 0.45, z), new THREE.Vector3(0, h / 2 + 0.62, z), new THREE.Vector3(0.36, h / 2 + 0.45, z), new THREE.Vector3(0.42, h / 2 + 0.06, z)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 64, 0.035, 14), cuir(0x120e0c)));
    for (const x of [-0.42, 0.42]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 12, 32), laiton); a.position.set(x, h / 2 + 0.09, z); a.rotation.y = Math.PI / 2; g.add(a); }
  }
  // fermoir central et cadenas sans marque
  const fermoir = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.04), laiton); fermoir.position.set(0, h / 2 - 0.12, (d - 0.16) / 2 + 0.085); g.add(fermoir);
  const cad = new THREE.Group();
  const corpsCad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.05, 2, 2, 2), laiton); corpsCad.position.y = -0.1; cad.add(corpsCad);
  const anse = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 24, Math.PI), laiton); anse.position.y = -0.02; cad.add(anse);
  cad.position.set(0.0, h / 2 - 0.12, (d - 0.16) / 2 + 0.12); cad.rotation.x = 0.12; g.add(cad);
  // pieds laiton
  for (const x of [-0.55, 0.55]) for (const z of [-0.18, 0.18]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.03, 20), laiton); p.position.set(x, -h / 2 - 0.08, z); g.add(p); }
  g.position.y = -0.18; g.rotation.x = 0.06;
  return g;
}

/* ---------- Casquette : six panneaux, visière, bouton laiton, coutures dorées ---------- */
function fabriquerCasquette(cuir, laiton, fil) {
  const g = new THREE.Group();
  const R = 0.82;
  const calotte = new THREE.SphereGeometry(R, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2);
  calotte.scale(1, 0.9, 1.1);
  g.add(new THREE.Mesh(calotte, cuir(0x16120f)));
  // coutures des six panneaux
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const pts = [];
    for (let k = 0; k <= 60; k++) { const th = (k / 60) * (Math.PI / 2 - 0.03); pts.push(new THREE.Vector3(Math.sin(th) * Math.cos(a) * R * 1.004, Math.cos(th) * R * 0.9 * 1.004, Math.sin(th) * Math.sin(a) * R * 1.1 * 1.004)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fil); l.computeLineDistances(); g.add(l);
  }
  // œillets laiton
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, th = 0.95;
    const o = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 20), laiton);
    o.position.set(Math.sin(th) * Math.cos(a) * R * 0.998, Math.cos(th) * R * 0.9 * 0.998, Math.sin(th) * Math.sin(a) * R * 1.1 * 0.998);
    o.lookAt(o.position.clone().multiplyScalar(2)); g.add(o);
  }
  const bouton = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), laiton); bouton.position.y = R * 0.9; bouton.scale.y = 0.6; g.add(bouton);
  // visière : demi-ellipse posée à plat sous le bord avant, bords qui retombent (cintrage)
  const A = R * 0.92, Bv = R * 0.78, zc = R * 1.1 * 0.62;
  const v = new THREE.Shape();
  v.moveTo(-A, 0); v.absellipse(0, 0, A, Bv, Math.PI, 0, true); v.lineTo(-A, 0);
  const visGeo = new THREE.ExtrudeGeometry(v, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3, curveSegments: 64 });
  visGeo.rotateX(Math.PI / 2);            // la demi-ellipse part vers l’avant (+z), l’épaisseur vers le bas
  const p = visGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) - x * x * 0.32 - Math.max(0, -z) * 0.0); }
  visGeo.computeVertexNormals();
  const vis = new THREE.Mesh(visGeo, cuir(0x110e0c));
  vis.position.set(0, 0.04, zc); vis.rotation.x = 0.16; // légèrement plongeante
  g.add(vis);
  // passepoil doré sur le bord de la visière
  const bordPts = []; for (let k = 0; k <= 80; k++) { const t = Math.PI - (k / 80) * Math.PI; const x = Math.cos(t) * A, z = -Math.sin(t) * Bv; bordPts.push(new THREE.Vector3(x, -x * x * 0.32 + 0.045, z)); }
  const bord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bordPts), 120, 0.011, 8), laiton);
  bord.position.copy(vis.position); bord.rotation.x = vis.rotation.x; bord.scale.z = -1; g.add(bord);
  // bandeau
  const bandeau = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.0, R * 1.0, 0.1, 96, 1, true), cuir(0x0f0c0b));
  bandeau.scale.z = 1.1; bandeau.position.y = 0.02; g.add(bandeau);
  g.position.y = -0.35; g.rotation.x = 0.28;
  return g;
}
