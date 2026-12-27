// Sorties de l'atelier : les deux balles de basket posées sur les boîtes fermées sont de vraies sphères 3D
// (texture et grain : scripts/matieres/balles.py). Quand on essaie d'ouvrir la boîte, le couvercle se soulève un peu,
// la balle roule vers la charnière en tournant sur elle-même, tombe de la boîte et sort de l'écran par ce côté.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export async function monter(boites) {
  const toile = document.createElement('canvas');
  toile.className = 'balles-3d'; toile.setAttribute('aria-hidden', 'true');
  document.body.append(toile);
  const rendu = new THREE.WebGLRenderer({ canvas: toile, alpha: true, antialias: true });
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); rendu.outputColorSpace = THREE.SRGBColorSpace;
  rendu.toneMapping = THREE.ACESFilmicToneMapping; rendu.toneMappingExposure = .9;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(rendu).fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000); cam.position.z = 1000;
  const soleil = new THREE.DirectionalLight(0xfff0dc, 2.6); soleil.position.set(-.6, .8, .7); scene.add(soleil, new THREE.HemisphereLight(0xfff4e6, 0x120c08, .25));

  const charge = new THREE.TextureLoader();
  const tex = async (u, couleur) => { const t = await charge.loadAsync(u); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const [relief, orange, cuir] = await Promise.all([tex('/moon-air/assets/boites/balle-relief.webp'), tex('/moon-air/assets/boites/balle-orange-tex.webp', true), tex('/moon-air/assets/boites/balle-cuir-tex.webp', true)]);
  // ombre douce : un disque flou dessiné une fois
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(0,0,0,.75)'); d.addColorStop(.55, 'rgba(0,0,0,.35)'); d.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128); const texOmbre = new THREE.CanvasTexture(c);

  const balles = boites.map(b => {
    const img = b.querySelector('.boite-balle'), nom = img.src.includes('cuir') ? 'balle-cuir' : 'balle-orange';
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshPhysicalMaterial({
      map: nom === 'balle-cuir' ? cuir : orange, normalMap: relief, normalScale: new THREE.Vector2(.9, .9),
      roughness: nom === 'balle-cuir' ? .62 : .78, clearcoat: nom === 'balle-cuir' ? .25 : .05, envMapIntensity: .22 }));
    m.quaternion.setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    const ombre = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: texOmbre, transparent: true, depthWrite: false }));
    scene.add(ombre, m);
    return { b, img, m, ombre, etat: 'repos', dx: 0, s: 1, haut: 1, vu: false };
  });
  const vues = new IntersectionObserver(es => es.forEach(e => { const x = balles.find(x => x.b === e.target); x.vu = e.isIntersecting; tourne(); }), { rootMargin: '200px' });
  balles.forEach(x => vues.observe(x.b));
  addEventListener('resize', () => tourne());

  let boucle = 0, avant = 0;
  const axeY = new THREE.Vector3(0, 1, 0);
  function image(t) {
    const dt = Math.min(.05, (t - (avant || t)) / 1000); avant = t;
    const W = innerWidth, H = innerHeight;
    if (toile.width !== Math.round(W * rendu.getPixelRatio())) { rendu.setSize(W, H, false); }
    cam.right = W; cam.bottom = -H; cam.updateProjectionMatrix();
    let actif = false;
    for (const x of balles) {
      const montre = x.etat !== 'partie' && (x.vu || x.etat === 'vol');
      x.m.visible = x.ombre.visible = montre;
      if (!montre) continue;
      actif = true;
      const boite = x.b.getBoundingClientRect();
      if (x.etat === 'repos') { const r0 = x.img.getBoundingClientRect(); x.repos = { x: r0.left - boite.left + r0.width / 2, y: r0.top - boite.top + r0.height / 2 }; x.r = r0.width / 2; }
      if (x.etat === 'vol') {
        x.t += dt; const T1 = x.T1;
        let v;
        if (x.t < .12) v = 0;                                   // le couvercle se soulève, la balle hésite
        else if (x.t < T1) { const u = x.t - .12; v = x.a * u; } // elle roule de plus en plus vite vers la charnière
        else { v = x.a * (T1 - .12); x.haut = Math.max(0, x.haut - dt * 2.6); }   // elle quitte la boîte et tombe
        x.dx += x.dir * v * dt;
        x.m.rotateOnWorldAxis(axeY, x.dir * v * dt / x.r);
        if (x.t >= T1 && !x.lache) { x.lache = true; x.fin?.(); }
        x.s = .82 + .18 * x.haut;                               // en tombant, elle s'éloigne : un peu plus petite
        const ecran = boite.left + x.repos.x + x.dx;
        if (ecran < -x.r * 2 || ecran > W + x.r * 2) { x.etat = 'partie'; x.b.classList.add('balle-partie'); }
      }
      const px = boite.left + x.repos.x + x.dx, py = boite.top + x.repos.y + (1 - x.haut) * x.r * .35, r = x.r * x.s;
      x.m.position.set(px, -py, 300); x.m.scale.setScalar(r);
      const dec = r * (.16 + .5 * x.haut * (x.etat === 'vol' && x.t >= x.T1 ? 1.6 : .45));
      x.ombre.position.set(px + dec * .55, -(py + dec * .8), 0); x.ombre.scale.setScalar(r * (1.05 + .25 * x.haut));
      x.ombre.material.opacity = x.etat === 'vol' && x.t >= x.T1 ? .5 + .4 * (1 - x.haut) : .9;
    }
    rendu.render(scene, cam);
    boucle = actif ? requestAnimationFrame(image) : 0; if (!actif) avant = 0;
  }
  function tourne() { if (!boucle) boucle = requestAnimationFrame(image); }

  // lance : la balle part ; la promesse se résout quand elle a quitté le couvercle (on peut alors l'ouvrir en grand)
  function lance(b, dir) {
    const x = balles.find(x => x.b === b); if (!x || x.etat !== 'repos') return Promise.resolve();
    const boite = b.getBoundingClientRect();
    const bord = dir > 0 ? boite.width - x.repos.x + x.r * .2 : x.repos.x + x.r * .2;
    x.T1 = .72; x.a = 2 * bord / ((x.T1 - .12) ** 2); x.dir = dir; x.t = 0; x.etat = 'vol';
    tourne();
    return new Promise(ok => { x.fin = ok; });
  }
  for (const x of balles) x.img.style.visibility = 'hidden';
  tourne();
  return { lance };
}
