// La lune du logo, calculée : mêmes cercles, même coupe au milieu, mêmes facettes biseautées et même lumière
// que le croissant officiel (mesures : scripts/brand/logo-hd.py).
// remplie 0 → croissant du logo, 1 → pleine lune ; jointe 0 → coupe du logo, 1 → lune entière ; mot → « L'atelier » en relief, d'un seul or, hors de la lune comme dessus ; lum → -1..1, la lumière tourne.
const FRAG = `precision highp float;
uniform vec2 u_px; uniform float u_rempl, u_joint, u_grave, u_lum; uniform sampler2D u_mot;
const vec2 C1=vec2(1024.67,935.9); const float R1=928.32; const vec2 C2=vec2(1231.01,927.25); const float R2=798.59;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec3 or_(float s){ // du brun des facettes à l'ombre jusqu'au jaune clair, couleurs relevées sur le logo
  vec3 a=vec3(.47,.275,.07),b=vec3(.69,.45,.10),c=vec3(.855,.625,.16),d=vec3(.955,.78,.33),e=vec3(.97,.885,.62);
  return s<-.45?mix(a,b,clamp((s+1.)/.55,0.,1.)):s<.1?mix(b,c,(s+.45)/.55):s<.62?mix(c,d,(s-.1)/.52):mix(d,e,clamp((s-.62)/.5,0.,1.));
}
vec3 mot(vec2 p){vec2 t=(p-vec2(160.,690.))/vec2(1730.,570.);vec2 i=step(vec2(0.),t)*step(t,vec2(1.));return texture2D(u_mot,clamp(t,0.,1.)).rgb*i.x*i.y;}
float relief(vec2 p){return bruit(p/150.)*.62+bruit(p/71.+9.)*.28+bruit(p/29.+4.)*.07+bruit(p/6.)*.018;}
void main(){
  float k=2358./u_px.x; vec2 p=vec2(gl_FragCoord.x,u_px.y-gl_FragCoord.y)*k;
  vec2 c2=C2+vec2(u_rempl*1560.,0.);
  vec2 v1=p-C1,v2=p-c2; float r1=length(v1),r2=length(v2);
  float g=u_joint*430., cH=704.-p.y+g, cB=p.y-1131.+g, coupe=max(cH,cB), haut=step(cB,cH); // la coupe se referme comme un sillon
  float dO=R1-r1, dI=r2-R2, d=min(min(dO,dI),coupe);
  vec3 T=u_grave>0.?mot(p):vec3(0.);
  if(d<-k*1.5&&T.r<.004){gl_FragColor=vec4(0.);return;}
  vec2 nO=v1/max(r1,1.),nI=-v2/max(r2,1.),nC=vec2(0.,haut>.5?1.:-1.);
  float m=2.5; // arêtes franches mais adoucies d'un cheveu
  vec3 w=exp(-vec3(dO-d,dI-d,coupe-d)/m); vec2 n=(nO*w.x+nI*w.y+nC*w.z)/(w.x+w.y+w.z);
  vec2 L=normalize(vec2(-.42+u_lum*.75,-.91)); float s=dot(n,L);
  s+= (bruit(p/170.)-.5)*.34+(bruit(p/46.)-.5)*.10;            // reflets fondus du métal
  float bd=mix(184.,112.,clamp(u_rempl*2.2,0.,1.));                 // le bord s'affine quand la lune s'élargit
  float plat=smoothstep(bd-12.,bd+12.,d);                            // face du dessus, quand la lune s'élargit
  float sp=.20+dot((p-C1)/R1,L)*.42+(bruit(p/300.+3.)-.5)*.26+(bruit(p/120.+7.)-.5)*.14+(bruit(p/38.)-.5)*.06;
  s=mix(s,sp,plat);
  vec3 c=or_(s)*(1.+(h21(floor(p/2.2))-.5)*.05);
  float arete=exp(-pow((d-bd+2.)/7.,2.))*step(1e-3,u_rempl); c+=arete*vec3(.16,.12,.05);
  c=mix(c,vec3(.87,.78,.58),(1.-smoothstep(5.,20.,d))*.62);      // liseré clair du logo
  // champ de la pleine lune : or patiné, martelé, plus sombre que le bord et que les lettres
  float e=3.; float r0=relief(p); vec2 gr=vec2(relief(p+vec2(e,0.))-r0,relief(p+vec2(0.,e))-r0)/e*21.;
  vec3 nF=normalize(vec3(-gr,1.)); float lf=dot(nF,normalize(vec3(L*.9,.62)));
  vec3 champ=mix(vec3(.085,.052,.022),vec3(.43,.285,.105),clamp(lf*1.0-.16+(bruit(p/240.+5.)-.5)*.22+dot((p-C1)/R1,L)*.34,0.,1.));
  champ+=vec3(.95,.72,.34)*pow(clamp(lf,0.,1.),18.)*.16;
  c=mix(c,champ,plat);
  c*=1.-.55*plat*(1.-smoothstep(bd+10.,bd+95.,d));                    // le bord fait de l'ombre sur le champ
  float a=smoothstep(-k*.75,k*.75,d);
  if(u_grave>0.){
    float om=max(mot(p-vec2(-L.x*16.,16.)).b,mot(p).b*.85); c*=1.-.80*om*u_grave;   // ombre portée des lettres
    float q=1.1; vec2 gh=vec2(mot(p+vec2(q,0.)).g-mot(p-vec2(q,0.)).g,mot(p+vec2(0.,q)).g-mot(p-vec2(0.,q)).g)/(2.*q);
    vec3 nL=normalize(vec3(-gh*15.,1.)); float sl=dot(nL,normalize(vec3(L,.55)));
    float bande=exp(-pow((p.x+p.y*.45-1450.-u_lum*1250.)/150.,2.));               // reflet qui traverse le mot
    float sc=-.52+sl*1.30+(bruit(p/60.+2.)-.5)*.16+bande*.34;
    vec3 cl=or_(sc)*(1.04+bande*.12); cl+=vec3(1.,.9,.66)*pow(clamp(dot(nL,normalize(vec3(L,1.5))),0.,1.),38.)*.28;
    cl=mix(cl,vec3(.98,.90,.70),smoothstep(.02,.30,T.g)*(1.-smoothstep(.30,.60,T.g))*.35*step(0.,dot(-gh,L)));
    float m1=smoothstep(.5-.5*min(k*.8,1.),.5+.5*min(k*.8,1.),T.r)*u_grave;
    c=mix(c*a,cl,m1); a=max(a,m1); gl_FragColor=vec4(mix(c,c,1.),a); return;
  }
  gl_FragColor=vec4(c*a,a);
}`;
export function luneDuLogo(canvas, motSrc) {
  const opt = { alpha: true, antialias: false, premultipliedAlpha: true };
  const gl2 = canvas.getContext('webgl2', opt), gl = gl2 || canvas.getContext('webgl', opt);
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n), uPx = u('u_px'), uR = u('u_rempl'), uJ = u('u_joint'), uG = u('u_grave'), uL = u('u_lum');
  let motPret = false; gl.uniform1i(u('u_mot'), 0);
  if (motSrc) { const im = new Image(); im.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    if (gl2) gl.generateMipmap(gl.TEXTURE_2D); // net à toutes les tailles
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    motPret = true; redessine?.(); }; im.src = motSrc; }
  let redessine = null;
  const dessine = (remplie, jointe = remplie, grave = 0, lum = 0) => {
    redessine = () => dessine(remplie, jointe, grave, lum);
    const d = Math.min(Math.max(devicePixelRatio || 1, 2), 2.5), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (!w) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform2f(uPx, w, h); gl.uniform1f(uR, remplie); gl.uniform1f(uJ, jointe); gl.uniform1f(uL, lum); gl.uniform1f(uG, motPret ? grave : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return dessine;
}
