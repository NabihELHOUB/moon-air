// Le journal : une vraie feuille dont deux coins se soulèvent au vent, et qu'on feuillette à la souris ou au doigt.
// Enroulement sur un cylindre, calculé par pixel : le recto, le verso (texte vu en transparence) et la feuille du dessous.
const VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `#version 300 es
precision highp float;out vec4 sortie;uniform float L; // L : niveau de netteté, fixé à la main pour qu'aucune ligne n'apparaisse aux raccords
uniform vec2 S;uniform float M,D;uniform sampler2D T;uniform vec4 H,B;uniform float W;
const float PI=3.14159265;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 papier(vec2 q){return vec3(.89,.838,.785)*(.95+.05*n(q*.9)+.03*n(q*.06));}
float dans(vec2 q){vec2 e=vec2(n(q.yy*.22)+n(q.yy*.9)*.6,n(q.xx*.22+9.)+n(q.xx*.9)*.6);vec2 a=q-e*.9,b=S-q-e*1.1;float m=min(min(a.x,a.y),min(b.x,b.y));return clamp(m+.5,0.,1.);}
vec3 recto(vec2 q){vec3 c=textureLod(T,q/S,L).rgb;float pli=exp(-abs(q.y-S.y*.502)*.35);c*=1.-.10*pli;c+=.05*exp(-abs(q.y-S.y*.502+3.)*.3);
 c*=.97+.05*sin(q.x/S.x*5.+q.y/S.y*2.2+W*.25);return c;}
vec3 verso(vec2 q){vec3 t=textureLod(T,q/S,L+1.4).rgb;return papier(q)*mix(vec3(1.),vec3(.42)+.58*t,.34);}
// page suivante : même papier, même taille, posée juste dessous et un peu en retrait, donc rien ne dépasse jamais du journal
vec4 dessous(vec2 q){vec2 z=q/S;vec3 c=papier(q+50.);
 vec2 m=abs(fract(z*vec2(.5,1.05)+vec2(.1,0.))*2.-1.);vec3 t=textureLod(T,vec2(.07+.48*m.x,.37+.21*m.y),L+2.2).rgb;
 float cadre=smoothstep(.04,.08,z.x)*smoothstep(.96,.92,z.x)*smoothstep(.04,.07,z.y)*smoothstep(.97,.94,z.y);c*=mix(vec3(1.),.55+.5*t,cadre*.4);
 vec2 e=min(q,S-q)-2.5-1.6*vec2(n(q.yy*.31+40.),n(q.xx*.31+70.));float b=min(e.x,e.y);return vec4(c*(.86+.14*smoothstep(0.,2.5,b)),clamp(b+.5,0.,1.));}
// q : repère du coin (0,0 = coin soulevé). r : direction du pli, levée A, rayon R
vec4 feuille(vec2 q,bool f,vec4 c){
 vec2 d=c.xy;float A=c.z,R=c.w,t=dot(q,d),x=A-t;
 #define P(s) (f?S-(s):(s))
 vec4 u=dessous(P(q));
 if(x>R){u.rgb*=1.-.62*exp(-(x-R)/(R*.8));return u;}
 if(x>0.){float th=asin(min(x/R,1.));vec2 s=q+d*(x-R*(PI-th));float i=dans(P(s))*step(0.,s.x)*step(0.,s.y);
  vec4 o;s=q+d*(x-R*th);float j=dans(P(s));vec3 b=recto(P(s))*(1.-.5*pow(th/1.5708,2.2))+.10*exp(-pow((th-.45)*4.,2.));
  u.rgb*=1.-.6*exp(-max(0.,-min(s.x,s.y))/(R*.45));o=vec4(mix(u.rgb,b,j),max(u.a,j));
  if(i>0.){s=q+d*(x-R*(PI-th));vec3 v=verso(P(s))*(.62+.42*cos(th-.35));o=vec4(mix(o.rgb,v,i),max(o.a,i));}return o;}
 vec2 s=q+d*((A-(PI*R-x))-t);vec2 z=min(s,S-s);float i=dans(P(s))*step(0.,s.x)*step(0.,s.y);
 float pres=min(z.x,z.y);vec3 b=recto(P(q));float a=dans(P(q));
 if(A>1.)b*=1.-.42*exp(-max(0.,-pres)/16.)*step(-90.,pres)*step(0.,A-R*1.2);
 return vec4(mix(b,verso(P(s))*(1.04-.10*exp(x/30.)),i),max(a,i));}
void main(){
 vec2 p=vec2(gl_FragCoord.x,D-gl_FragCoord.y);p=p*W0-M;vec4 c=p.x/S.x+p.y/S.y<1.?feuille(p,false,H):feuille(S-p,true,B);
 vec2 e=abs(p-S*.5-vec2(2.,16.))-S*.5+22.;float k=length(max(e,0.))+min(max(e.x,e.y),0.),o=.6*pow(1.-smoothstep(0.,50.,k),1.6);
 e=abs(p-S*.5-vec2(0.,2.))-S*.5+3.;k=length(max(e,0.))+min(max(e.x,e.y),0.);o=max(o,.5*(1.-smoothstep(0.,7.,k)));
 float a=c.a+o*(1.-c.a);sortie=vec4(c.rgb*c.a,a);}`;

export function journal(boite, { reduced }) {
  const img = boite.querySelector('img'), toile = document.createElement('canvas'), M = 46;
  const gl = toile.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  toile.setAttribute('aria-hidden', 'true');
  let prog, u = {}, w = 0, hh = 0, ratio = 1, visible = false, pret = false;
  const coins = [{ A: 0, v: 0, R: 70, dx: .62, dy: .78, pris: false }, { A: 0, v: 0, R: 70, dx: .7, dy: .71, pris: false }];
  const monte = () => {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG.replace('uniform float W;', 'uniform float W,W0;')));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    for (const k of ['S', 'M', 'D', 'H', 'B', 'W', 'W0', 'L']) u[k] = gl.getUniformLocation(prog, k);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    boite.append(toile); boite.classList.add('vivant'); taille(); pret = true; dessine(0); if (visible) requestAnimationFrame(boucle);
  };
  const taille = () => {
    w = img.clientWidth; hh = img.clientHeight; ratio = Math.min(2, devicePixelRatio || 1);
    toile.width = (w + 2 * M) * ratio; toile.height = (hh + 2 * M) * ratio; gl.viewport(0, 0, toile.width, toile.height);
  };
  const dessine = t => {
    const c = coins.map(k => { const l = Math.hypot(k.dx, k.dy); return [k.dx / l, k.dy / l, Math.max(.01, k.A), k.R]; });
    gl.uniform2f(u.S, w, hh); gl.uniform1f(u.M, M); gl.uniform1f(u.D, toile.height); gl.uniform1f(u.W0, 1 / ratio); gl.uniform1f(u.W, t); gl.uniform1f(u.L, Math.max(0, Math.log2(img.naturalWidth / (w * ratio)) - .35));
    gl.uniform4f(u.H, ...c[0]); gl.uniform4f(u.B, ...c[1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // souffle : lent, irrégulier, jamais assez fort pour cacher l'article
  const vent = (t, i) => { const e = w / 480; return i ? e * (76 + 17 * Math.sin(t * .9 + 2) + 10 * Math.sin(t * 2.3)) : e * (66 + 16 * Math.sin(t * .75) + 9 * Math.sin(t * 1.9 + 1)); };
  let t0 = 0, av = 0;
  const boucle = now => {
    if (!visible) { t0 = 0; return; }
    t0 ||= now; const t = now / 1000, dt = Math.min(.033, (now - (av || now)) / 1000); av = now;
    coins.forEach((k, i) => {
      const cible = k.pris ? k.but : vent(t, i), Rc = k.pris ? w * .065 : w * .14;
      k.v += ((cible - k.A) * (k.pris ? 130 : 34) - k.v * (k.pris ? 19 : 8)) * dt; k.A = Math.max(0, k.A + k.v * dt); k.R += (Rc - k.R) * Math.min(1, dt * 7);
      const [bx, by] = k.pris ? k.dir : i ? [.7, .71] : [.62, .78]; k.dx += (bx - k.dx) * Math.min(1, dt * 8); k.dy += (by - k.dy) * Math.min(1, dt * 8);
    });
    dessine(t); requestAnimationFrame(boucle);
  };
  const suit = e => {
    const r = img.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, haut = x / w + y / hh < 1;
    const k = coins[haut ? 0 : 1], o = coins[haut ? 1 : 0], qx = Math.max(6, haut ? x : w - x), qy = Math.max(6, haut ? y : hh - y);
    o.pris = false; const dist = Math.hypot(qx, qy), ang = Math.min(1.2, Math.max(.45, Math.atan2(qy, qx)));
    k.pris = dist < Math.hypot(w, hh) * .42; if (!k.pris) return;
    k.dir = [Math.cos(ang), Math.sin(ang)]; k.but = Math.min(w * .56, w * .16 + dist * .62);
  };
  const lache = () => coins.forEach(k => { k.pris = false; });
  if (!reduced) {
    boite.addEventListener('pointermove', suit); boite.addEventListener('pointerdown', suit);
    for (const n of ['pointerleave', 'pointercancel']) boite.addEventListener(n, lache);
    boite.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(lache, 500); });
  } else { coins[0].A = 40; coins[1].A = 48; }
  new IntersectionObserver(([e]) => { const av2 = visible; visible = e.isIntersecting; if (visible && !av2 && pret && !reduced) requestAnimationFrame(boucle); }, { rootMargin: '80px' }).observe(boite);
  new ResizeObserver(() => { if (pret) { taille(); dessine(0); } }).observe(img);
  const go = () => { try { monte(); } catch (err) { console.warn('journal fixe', err); } };
  img.complete && img.naturalWidth ? go() : img.addEventListener('load', go, { once: true });
}
