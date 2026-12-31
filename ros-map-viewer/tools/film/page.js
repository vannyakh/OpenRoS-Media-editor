// The film's engine. Runs in the website (see server.mjs): real map renderer + skins, 3D letters, light effects and a lens. films/<name>.js holds the shots, kit.js what films share.
const HOST = "http://127.0.0.1:18192", ASK = new URL(import.meta.url).searchParams, TALL = ASK.has("tall"), FILM = ASK.get("film") ?? "every-map", STAMP = Date.now();
export const W = TALL ? 1080 : 1920, H = TALL ? 1920 : 1080, FPS = 30;
const { loadWorld, groundAt, Solids, SEA } = await import(`${location.origin}/src/big-map/world.js`);
const { Renderer } = await import(`${location.origin}/src/big-map/renderer.js`);
const { default: rocky } = await import(`${location.origin}/src/big-map/rocky_terrain_02.webp?url`).catch(() => ({ default: "/src/big-map/rocky_terrain_02.webp" }));
const { default: earcut } = await import(`${HOST}/earcut.js`);

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
export const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const out3 = (k) => 1 - (1 - clamp(k)) ** 3;
export const in3 = (k) => clamp(k) ** 3;
export const back = (k) => { k = clamp(k) - 1; return 1 + 2.4 * k ** 3 + 1.4 * k * k; };
export const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const curve = (list, k) => { const p = clamp(k) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(p)); return mix(list[i], list[i + 1], smooth(p - i)); };
export const wobble = (t, n) => Math.sin(t * 2.1 + n) * 0.5 + Math.sin(t * 5.3 + n * 2.7) * 0.3 + Math.sin(t * 11.7 + n * 5.1) * 0.2;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

// ---------- worlds ----------
const view = Object.assign(document.createElement("canvas"), { width: W, height: H });
const gl = view.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("No float pictures");
gl.getExtension("OES_texture_float_linear");
export const worlds = {};
for (const [id, base] of [["island", "/big-map/data/"], ["race", `${HOST}/race/`]]) {
  const plain = (name) => fetch(name.startsWith("rocky") ? rocky : base + name);
  // The race pack holds plain .bin and .png files, one of them empty; the site's loader asks for .bin.gz and .webp.
  const read = id === "island" ? plain : async (name) => name.endsWith(".gz") ? new Response((await (await plain(name.slice(0, -3))).blob()).stream().pipeThrough(new CompressionStream("gzip"))) : plain(name.startsWith("rocky") ? name : name.replace(/\.webp$/, ".png"));
  const world = await loadWorld(read, () => {}), renderer = new Renderer(view, world, read);
  await renderer.load(() => {});
  worlds[id] = { world, renderer, solids: new Solids(world) };
}
export const land = (w, x, z) => Math.max(SEA, groundAt(worlds[w].world, x, z));
const floors = new Map();
/** The surface a person or car stands on, looking down from `top`. */
export const floor = (w, x, z, top = 1e6) => { const key = `${w} ${x.toFixed(2)} ${z.toFixed(2)} ${Math.round(top)}`; if (!floors.has(key)) floors.set(key, Math.max(SEA, worlds[w].solids.floor(x, z, top))); return floors.get(key); };
const css = await (await fetch("https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,700;1,800&display=block")).text();
document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
await Promise.all(['700 100px', '600 30px', 'italic 800 100px'].map((f) => document.fonts.load(`${f} "Barlow Condensed"`)));

// ---------- programs ----------
const V3 = "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n";
const AIR = `
const vec3 SUN = vec3(-0.144, 0.6748, 0.7238), SUNC = vec3(1.0, 0.8549, 0.7804);
uniform vec3 uEye; uniform float uWinter;
vec3 sky(vec3 d){ vec3 c = mix(vec3(.70,.79,.86), vec3(.27,.46,.68), pow(clamp(d.y,0.,1.),.55)); c = mix(c, vec3(.75,.84,.94), uWinter*.4); float s = max(dot(d,SUN),0.); return c + SUNC*(pow(s,900.)*3.+pow(s,14.)*.12); }
vec3 haze(vec3 c, vec3 p){ vec3 d = p-uEye; float l = length(d), thin = 1.+max(uEye.y+700.,0.)/1500.; c = mix(c, sky(vec3(d.x/l,.02,d.z/l)), .9*(1.-exp(-pow(l/(30000.*thin),1.4)))); return pow(clamp(c,0.,1.), vec3(.92)); }
float h31(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, V3 + vs], [gl.FRAGMENT_SHADER, V3 + fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
const actorP = program(`
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec2 aUv; layout(location=3) in uvec4 aBone; layout(location=4) in vec4 aWeight;
uniform mat4 uView, uModel; uniform sampler2D uBones; uniform vec3 uRow; uniform float uFlat; uniform vec3 uFoot, uSlope;
out vec3 vPos, vNor, vRest; out vec2 vUv;
vec4 bone(int b, int c, int r){ return texelFetch(uBones, ivec2(b*3+c, r), 0); }
void main(){
  vec4 r[3]; r[0]=r[1]=r[2]=vec4(0);
  for(int i=0;i<4;i++){ float w=aWeight[i]; if(w<=0.) continue; int b=int(aBone[i]);
    for(int c=0;c<3;c++) r[c]+=w*mix(bone(b,c,int(uRow.x)),bone(b,c,int(uRow.y)),uRow.z); }
  vec4 q=vec4(aPos,1); vRest=vec3(dot(r[0],q),dot(r[1],q),dot(r[2],q));
  vec3 n=vec3(dot(r[0].xyz,aNor),dot(r[1].xyz,aNor),dot(r[2].xyz,aNor));
  vPos=(uModel*vec4(vRest,1)).xyz; vNor=mat3(uModel)*n; vUv=aUv;
  if(uFlat>0.5){ vec3 s=vec3(-0.144,0.6748,0.7238); vPos-=s*max(dot(vPos-uFoot,uSlope),0.)/dot(s,uSlope); vPos+=uSlope*.35; }
  gl_Position=uView*vec4(vPos,1);
}`, AIR + `
in vec3 vPos, vNor, vRest; in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uNormal, uControl; uniform float uCut, uGlass, uFlat, uHasNormal, uHasControl, uReveal, uHolo, uTime, uSea, uKey; uniform vec3 uRim, uGlow;
void main(){
  float edge=0.;
  if(uReveal<1.){ float y=clamp(vRest.y/28.,0.,1.)*.86+noise(vRest*1.3)*.14; if(y>uReveal) discard; edge=smoothstep(.06,0.,uReveal-y); }
  if(uFlat>.5){ o=vec4(.02,.03,.06,.5*(1.-uHolo)); return; }
  vec4 t=texture(uTex,vUv); if(uCut>0.&&t.a<uCut) discard;
  vec3 V=normalize(uEye-vPos), n=normalize(vNor);
  if(uHasNormal>.5){ vec3 px=dFdx(vPos),py=dFdy(vPos); vec2 ux=dFdx(vUv),uy=dFdy(vUv); vec3 a=cross(py,n),b=cross(n,px); vec3 T=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y; float m=max(dot(T,T),dot(B,B)); if(m>0.){ m=inversesqrt(m); vec2 k=texture(uNormal,vUv).xy*2.-1.; n=normalize(mat3(T*m,B*m,n)*vec3(k*.8,sqrt(max(1.-dot(k,k)*.64,.05)))); } }
  if(dot(n,V)<0.) n=normalize(n-V*dot(n,V)*1.02);
  float g=dot(t.rgb,vec3(.25,.6,.15)); vec3 paint=max(mix(vec3(g),t.rgb,1.22),0.);
  float shine=uHasControl>.5?texture(uControl,vUv).r:.35;
  vec3 amb=mix(vec3(.45,.43,.42),vec3(.80,.90,1.0),n.y*.5+.5);
  float sun=max(dot(n,SUN),0.), fr=pow(1.-max(dot(n,V),0.),4.);
  vec3 H2=normalize(SUN+V); float sp=pow(max(dot(n,H2),0.),60.)*1.3+pow(max(dot(n,H2),0.),14.)*.22;
  vec3 c=paint*(amb*(.92+uKey*.35)+SUNC*sun*1.02)+SUNC*sp*(.25+shine*.75)+sky(reflect(-V,n))*(fr*.45+.05)*(.35+shine*.6);
  c+=uRim*pow(1.-max(dot(n,V),0.),2.6)*1.35;
  vec3 ex=max(c-.8,0.); c-=ex*(ex/(.25+ex));
  c=mix(c,vec3(.9,.95,1.),uWinter*.35*smoothstep(.5,1.,n.y)*uSea);
  c=haze(c,vPos);
  if(uHolo>0.){ float f=pow(1.-abs(dot(n,V)),1.6), l=smoothstep(.35,.5,abs(fract(vPos.y*.45-uTime*1.5)-.5)); c=mix(c,uGlow*(f*1.3+l*.22+g*.35),uHolo); }
  c+=uGlow*edge*2.6;
  o=vec4(c,uGlass>.5?max(t.a,fr):1.);
}`);
const textP = program(`
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNor;
uniform mat4 uView, uModel; uniform float uFront; out vec3 vPos, vNor, vLocal; out float vFace;
void main(){ vec4 p=uModel*vec4(aPos,1); vPos=p.xyz; vNor=mat3(uModel)*aNor.xyz; vLocal=aPos; vFace=aNor.w; gl_Position=uView*p; if(uFront>.5) gl_Position.z=gl_Position.z*.02-gl_Position.w*.97; }`, AIR + `
in vec3 vPos, vNor, vLocal; in float vFace; out vec4 o;
uniform vec3 uFace, uSide, uGlow; uniform float uShine, uSweep, uHolo, uAlpha, uFront, uTime;
void main(){
  vec3 V=normalize(uEye-vPos), n=normalize(vNor); if(dot(n,V)<0.) n=-n; vec3 r=reflect(-V,n);
  float s=max(dot(n,SUN),0.);
  float bandy=smoothstep(-.12,.0,r.y+vLocal.y*.5-.25), studio=mix(.16,1.,bandy)*(.75+.25*sin(vLocal.y*5.+r.x*5.));
  vec3 metal=mix(uFace*.30,uFace*1.12,studio)+vec3(1.)*pow(max(dot(r,normalize(SUN+vec3(0,.2,0))),0.),24.)*.7;
  vec3 plain=uFace*(.70+.20*s)*(.88+.12*smoothstep(0.,.7,vLocal.y));
  vec3 c=vFace>.5?mix(plain,metal,uShine):vFace>.25?mix(uFace,vec3(1.),.45)*(.6+.75*s)+uGlow*.25:uSide*(.4+.75*s+.18*n.y)+uGlow*(.12+.55*smoothstep(.5,0.,-vLocal.z));
  float sweep=exp(-pow((vLocal.x*.35+vLocal.y-uSweep)*5.,2.)); c+=sweep*(vFace>.5?mix(.35,.9,uShine):.5)*mix(vec3(1.),uGlow,.3);
  c+=uGlow*pow(1.-abs(dot(n,V)),3.)*.35;
  if(uHolo>0.){ float l=smoothstep(.3,.5,abs(fract(vLocal.y*22.-uTime*2.)-.5)); c=mix(c,uGlow*(vFace>.5?.25+l*.4:1.1),uHolo); }
  o=vec4(uFront>.5?c:haze(c,vPos),uAlpha);
}`);
const sparkP = program(`
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec3 aAt; layout(location=3) in vec4 aCol;
uniform mat4 uView; uniform vec3 uEye; out vec2 vAt; out vec4 vCol;
void main(){ vec3 d=aB-aA, m=mix(aA,aB,aAt.x*.5+.5), e=uEye-m; float l=length(d); vec3 along=l>.001?d/l:normalize(cross(e,vec3(0,1,0))), side=normalize(cross(along,e)); if(l<=.001) along=normalize(cross(e,side));
 vec3 p=m+side*aAt.y*aAt.z+along*aAt.x*aAt.z; vAt=aAt.xy; vCol=aCol; gl_Position=uView*vec4(p,1); }`, `
in vec2 vAt; in vec4 vCol; out vec4 o; void main(){ float a=exp(-dot(vAt,vAt)*3.6)-.027; if(a<=0.) discard; o=vec4(vCol.rgb*vCol.a*a+vCol.a*pow(a,6.)*.6,1); }`);
const FULL = `out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0,1); }`;
const airP = program(FULL, `
in vec2 uv; out vec4 o; uniform sampler2D uPic, uDepth; uniform mat4 uBack; uniform vec3 uEye, uAt, uWaveAt, uTone; uniform float uRadius, uScan, uHolo, uWave, uWaveOn, uShare, uFocus, uBokeh, uTime, uGrid, uDark;
vec3 place(vec2 p){ vec4 q=uBack*vec4(vec3(p,texture(uDepth,p).r)*2.-1.,1); return q.xyz/q.w; }
void main(){
  vec2 p=uv; vec2 px=1./vec2(textureSize(uPic,0));
  vec3 w=place(p); float d=texture(uDepth,p).r;
  float glow=0.;
  if(uWaveOn>0.){ float r=length(w-uWaveAt), k=(r-uWave)/(uWave*.12+12.); float ring=exp(-k*k)*step(d,.99999); p+=normalize(uv-.5+1e-4)*ring*.018*uWaveOn; glow=ring*uWaveOn; }
  vec3 c=texture(uPic,p).rgb; bool over=d<.026; // letters in front are not part of the world
  float far=length(w-uEye);
  if(over){} else if(uScan>0.&&d<.99999){
    float r=length(w.xz-uAt.xz), k=r-uRadius, width=uRadius*.03+uGrid*.12;
    float inside=smoothstep(width*.5,-width*.5,k), holo=uHolo*(1.-inside);
    vec3 a=place(uv+vec2(px.x,0)), b=place(uv+vec2(0,px.y)); vec3 n=normalize(cross(a-w,b-w)+1e-6);
    vec2 g=abs(fract(w.xz/uGrid+.5)-.5)*uGrid; float t=far*.0011; float line=max(smoothstep(t*1.6,t*.4,g.x),smoothstep(t*1.6,t*.4,g.y));
    float cy=abs(fract(w.y/(uGrid*.16)+.5)-.5)*uGrid*.16, slope=max(1.-abs(n.y),.03); float cont=smoothstep(t*1.5,t*.3,cy)*smoothstep(.0,.2,slope);
    float l=dot(c,vec3(.3,.6,.1)), face=.25+.75*abs(dot(n,normalize(uEye-w)));
    vec3 h=uTone*(l*l*.75+.05+cont*.55+line*.30+(1.-face)*.35)*step(-1022.,w.y)+uTone*(line*.13+.015)*step(w.y,-1022.);
    c=mix(c,h,holo);
    float ring=exp(-pow(k/width,2.)), trail=smoothstep(-width*9.,0.,k)*step(k,0.);
    c+=uTone*(ring*1.5+trail*(.16+.45*(line+cont*.6)))*uScan;
  } else if(uScan>0.) c=mix(c,uTone*.02,uHolo*(1.-uDark));
  if(!over) c+=uTone*glow*.9;
  float coc=over?0.:uBokeh*clamp(abs(1.-uFocus/max(far,1.)),0.,1.);
  o=vec4(c,coc)*uShare;
}`);
const lensP = program(FULL, `
in vec2 uv; out vec4 o; uniform sampler2D uPic; uniform vec2 uSize; uniform float seed, glitch, split, flash, punch, zoom, cold, warm, dark, tilt, leak, wipe, bars, sat; uniform vec3 tone;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+seed*17.3)*43758.5453); }
vec4 at(vec2 p,float l){ return textureLod(uPic,clamp(p,.001,.999),l); }
void main(){
  vec2 as=uSize/max(uSize.x,uSize.y), c=uv-.5; vec2 q=c*as; float r2=dot(q,q);
  vec2 p=.5+c*(1.-punch)*(1.+.08*(r2-.35));
  if(tilt!=0.){ float s=sin(tilt),k=cos(tilt); vec2 e=(p-.5)*as; p=.5+vec2(e.x*k-e.y*s,e.x*s+e.y*k)/as; }
  if(glitch>0.){ float band=floor(uv.y*mix(9.,34.,h(vec2(1,3)))), on=step(1.-glitch*.5,h(vec2(band,7))); p.x+=on*(h(vec2(band,2))-.5)*.2*glitch; vec2 b=floor(uv*uSize/72.); if(h(b)>1.-glitch*.07) p+=(vec2(h(b+3.),h(b+9.))-.5)*.14; }
  vec4 m=at(p,0.); vec3 k=m.rgb;
  vec2 s=(p-.5)*(.0015+.004*r2+split);
  float coc=m.a*18.*(max(uSize.x,uSize.y)/1920.);
  if(coc>.8||zoom>.002){
    vec3 sum=k; float n=1.; float a=h(uv*uSize)*6.283;
    for(int i=1;i<=40;i++){ float f=float(i)/40.; vec2 e;
      if(zoom>.002){ e=-(p-.5)*zoom*(f-h(uv*uSize)*.025); vec4 t=at(p+e,0.); sum+=t.rgb; n+=1.; }
      else { a+=2.39996; e=vec2(cos(a),sin(a))*sqrt(f)*coc/uSize; vec4 t=at(p+e,1.); float w=smoothstep(0.,1.,t.a*18.*(max(uSize.x,uSize.y)/1920.)+1.-sqrt(f)*coc*.75)+.02; w*=1.+4.*smoothstep(.8,1.2,max(t.r,t.g)); sum+=t.rgb*w; n+=w; } }
    k=sum/n;
  }
  k.r+=at(p+s,0.).r-m.r; k.b+=at(p-s,0.).b-m.b; k=max(k,0.);
  vec3 g=max(at(p,3.).rgb-.78,0.)*.35+max(at(p,5.).rgb-.62,0.)*.5+max(at(p,7.).rgb-.5,0.)*.35;
  vec3 st=vec3(0); for(int i=-6;i<=6;i++){ float f=float(i); vec3 t=max(at(p+vec2(f*.034*as.y/as.x*.8,0),4.).rgb-.95,0.); st+=t*exp(-f*f*.09); }
  k+=g*vec3(1.,.96,.92)+st*vec3(.22,.45,1.)*.38;
  k=k/(1.+max(k-.85,0.)*.55);
  float l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,sat);
  k*=mix(vec3(1),mix(mix(vec3(1),tone*1.05+.35,.35),vec3(1),smoothstep(.1,.7,l)),1.);
  k=mix(k,k*vec3(.88,1.,1.15),cold*.6); k=mix(k,k*vec3(1.12,1.01,.86),warm*.7);
  k=mix(k,k*k*(3.-2.*min(k,1.)),.5);
  k+=leak*vec3(1.,.42,.12)*(smoothstep(.75,0.,length(q-vec2(.5*sin(seed*.11),.28)))+.4*smoothstep(.5,0.,abs(q.x+.35*cos(seed*.09))));
  k*=1.-smoothstep(.10,.46,r2)*.62;
  k+=(h(uv*913.)-.5)*.03; k=mix(k,vec3(.90,.97,1.),flash);
  if(wipe>0.){ float d=(uv.x*as.x+uv.y*as.y*.6)/(as.x+as.y*.6), e=floor(d*7.)/7.+h(vec2(floor(d*7.),1.))*.06; float on=step(e,wipe*1.25-.1), edge=smoothstep(.05,0.,abs(e-wipe*1.25+.1)); k=mix(k,tone*.9*edge,on); }
  if(abs(uv.y-.5)>.5-bars) k=vec3(0);
  o=vec4(max(k,0.)*dark,1);
}`);

// ---------- targets ----------
const target = (make) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); make(f); const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Target " + s); return f; };
const plate = (internal, format, type, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, W, H, 0, format, type, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
const picT = plate(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), depthT = plate(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST), sumT = plate(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR_MIPMAP_LINEAR);
const scene = target(() => { for (const [slot, kind] of [[gl.COLOR_ATTACHMENT0, gl.RGBA16F], [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24]]) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, kind, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, b); } });
const flat = target(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picT, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthT, 0); });
const sum = target(() => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sumT, 0));
const nothing = gl.createVertexArray();
for (const { renderer } of Object.values(worlds)) { // the map draws into our own picture; reflections keep theirs
  const own = renderer.drawScene.bind(renderer);
  renderer.drawScene = (cam, time, detail, mirrored) => { if (!mirrored) gl.bindFramebuffer(gl.FRAMEBUFFER, scene); own(cam, time, detail, mirrored); };
}

// ---------- cast ----------
const cast = await (await fetch(`${HOST}/cast/cast.json`)).json(), pictures = [], models = {};
const wanted = new Set(Object.values(cast.models).flatMap((m) => m.subs.flatMap((s) => [s.texture, s.normal, s.control])));
wanted.delete(-1);
await Promise.all([...wanted].map(async (i) => { pictures[i] = await worlds.island.renderer.picture.call(Object.create(worlds.island.renderer, { readMap: { value: fetch.bind(window) } }), `${HOST}/cast/${i}.png`); }));
await Promise.all(Object.entries(cast.models).map(async ([id, m]) => {
  const raw = await (await fetch(`${HOST}/cast/${id}.bin`)).arrayBuffer(), vb = gl.createBuffer(), ib = gl.createBuffer(), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(raw, 0, m.points * 36), gl.STATIC_DRAW);
  for (const [at, n, type, norm, off] of [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 2, gl.FLOAT, false, 16], [4, 4, gl.UNSIGNED_BYTE, true, 32]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, type, norm, 36, off); }
  gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_SHORT, 36, 24);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(raw, m.points * 36, m.indices * 4), gl.STATIC_DRAW); gl.bindVertexArray(null);
  const rows = new Float32Array(raw.slice(m.points * 36 + m.indices * 4)), bones = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bones); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, m.bones * 3, m.frames, 0, gl.RGBA, gl.FLOAT, rows);
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  models[id] = { ...m, vao, bones, rows };
}));
export { models };
const place = ({ at, yaw = 0, pitch = 0, roll = 0, scale = 1 }) => { // turn round its own length, nose up, then heading
  const s = Array.isArray(scale) ? scale : [scale, scale, scale], [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const F = [sy * cp, sp, cy * cp], R0 = [cy, 0, -sy], U0 = cross(F, R0), R = R0.map((v, i) => v * cr + U0[i] * sr), U = U0.map((v, i) => v * cr - R0[i] * sr);
  return [...R.map((v) => v * s[0]), 0, ...U.map((v) => v * s[1]), 0, ...F.map((v) => v * s[2]), 0, ...at, 1];
};
export const apply = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
const row = (m, clip, t) => { const c = m.clips[clip] ?? Object.values(m.clips)[0], p = ((t * 30) % c.frames + c.frames) % c.frames, a = Math.floor(p); return [c.first + a, c.first + (a + 1) % c.frames, p - a]; };
/** Where the barrel ends and points, for flashes and tracers. */
export function muzzle(actor) {
  const m = models[actor.model], n = m.rows.length / 12 / m.frames, r = (row(m, actor.clip, actor.time ?? 0)[0] * n + n - 1) * 12, B = m.rows, M = place(actor);
  const end = (z) => apply(M, [0, 1, 2].map((c) => B[r + c * 4] * 0 + B[r + c * 4 + 1] * 0.6 + B[r + c * 4 + 2] * z + B[r + c * 4 + 3])), a = end(0), b = end(m.barrel ?? 9);
  return { at: b, way: unit(b.map((v, i) => v - a[i])) };
}
function drawActor(a, cam, time, shadow) {
  const m = models[a.model], u = actorP.u, M = place(a);
  gl.uniformMatrix4fv(u.uModel, false, M); gl.uniform3f(u.uRow, ...row(m, a.clip, a.time ?? time));
  gl.uniform1f(u.uFlat, shadow ? 1 : 0); gl.uniform1f(u.uReveal, a.reveal ?? 1); gl.uniform1f(u.uHolo, a.holo ?? 0); gl.uniform1f(u.uSea, a.frost ?? 1); gl.uniform1f(u.uKey, a.key ?? 0.3);
  gl.uniform3f(u.uRim, ...(a.rim ?? [0.12, 0.2, 0.3])); gl.uniform3f(u.uGlow, ...(a.glow ?? [0.2, 0.85, 1]));
  if (shadow) { gl.uniform3f(u.uFoot, ...(a.shade ?? a.at)); gl.uniform3f(u.uSlope, ...(a.slope ?? [0, 1, 0])); }
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, m.bones); gl.bindVertexArray(m.vao);
  for (const glass of shadow ? [false] : [false, true]) for (const s of m.subs) {
    if (s.texture < 0 || (s.mode === 2 || s.mode === 5) !== glass || (s.gun && a.unarmed) || a.hide?.includes(s.texture)) continue;
    [s.texture, s.normal, s.control].forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, pictures[i] ?? pictures[s.texture]); });
    gl.uniform1f(u.uHasNormal, s.normal >= 0 ? 1 : 0); gl.uniform1f(u.uHasControl, s.control >= 0 ? 1 : 0); gl.uniform1f(u.uCut, s.mode === 3 ? 0.35 : 0); gl.uniform1f(u.uGlass, glass ? 1 : 0);
    if (glass) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_INT, s.first * 4);
    if (glass) { gl.disable(gl.BLEND); gl.depthMask(true); }
  }
}

// ---------- letters: outlines traced from the font, then given depth and a bevel ----------
const FACE = 'italic 800 400px "Barlow Condensed"', EM = 400, glyphs = new Map(), sheet = new OffscreenCanvas(700, 640), pen = sheet.getContext("2d", { willReadFrequently: true });
function trace(char) {
  pen.fillStyle = "#000"; pen.fillRect(0, 0, 700, 640); pen.fillStyle = "#fff"; pen.font = FACE; pen.textBaseline = "alphabetic"; pen.fillText(char, 150, 480);
  const wide = pen.measureText(char).width, d = pen.getImageData(0, 0, 700, 640).data, v = (x, y) => d[(y * 700 + x) * 4] / 255 - 0.5, next = new Map(), key = (x, y) => `${x.toFixed(3)},${y.toFixed(3)}`, pts = new Map();
  for (let y = 0; y < 639; y++) for (let x = 0; x < 699; x++) { // marching squares, inside on the left
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), e = v(x, y + 1), code = (a > 0) | (b > 0) << 1 | (c > 0) << 2 | (e > 0) << 3;
    if (!code || code === 15) continue;
    const T = [x + a / (a - b), y], R = [x + 1, y + b / (b - c)], B = [x + e / (e - c), y + 1], L = [x, y + a / (a - e)];
    for (const [p, q] of { 1: [[L, T]], 2: [[T, R]], 3: [[L, R]], 4: [[R, B]], 5: [[L, T], [R, B]], 6: [[T, B]], 7: [[L, B]], 8: [[B, L]], 9: [[B, T]], 10: [[T, R], [B, L]], 11: [[B, R]], 12: [[R, L]], 13: [[R, T]], 14: [[T, L]] }[code]) { next.set(key(...p), key(...q)); pts.set(key(...p), p); }
  }
  const rings = [];
  while (next.size) {
    const start = next.keys().next().value, ring = []; let k = start;
    while (next.has(k)) { ring.push(pts.get(k)); const n = next.get(k); next.delete(k); k = n; }
    if (ring.length > 12) rings.push(thin(ring));
  }
  return { rings: rings.map((r) => r.map(([x, y]) => [(x - 150) / EM, (480 - y) / EM])), wide: wide / EM };
}
function thin(ring) { // Douglas-Peucker on a closed line
  let far = 0, best = 0; ring.forEach((p, i) => { const l = Math.hypot(p[0] - ring[0][0], p[1] - ring[0][1]); if (l > best) { best = l; far = i; } });
  const cut = (l) => { if (l.length < 3) return l; const [a, b] = [l[0], l.at(-1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let w = 0, at = 0; for (let i = 1; i < l.length - 1; i++) { const e = Math.abs((b[0] - a[0]) * (l[i][1] - a[1]) - (b[1] - a[1]) * (l[i][0] - a[0])) / n; if (e > w) { w = e; at = i; } } return w < 0.42 ? [a, b] : [...cut(l.slice(0, at + 1)).slice(0, -1), ...cut(l.slice(at))]; };
  return [...cut(ring.slice(0, far + 1)).slice(0, -1), ...cut([...ring.slice(far), ring[0]]).slice(0, -1)];
}
const area = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;
function glyph(char) {
  if (glyphs.has(char)) return glyphs.get(char);
  const { rings, wide } = trace(char), D = 0.2, bevel = 0.011, out = [];
  const solid = rings.length ? Math.sign(area(rings.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b)))) : 1;
  const moved = rings.map((r) => r.map((p, i) => { // each corner shifted inwards for the bevel
    const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], e = unit([p[0] - a[0], p[1] - a[1]]), f = unit([b[0] - p[0], b[1] - p[1]]), n = unit([-(e[1] + f[1]) * solid, (e[0] + f[0]) * solid]), k = 1 / Math.max(0.5, n[0] * -e[1] * solid + n[1] * e[0] * solid);
    return [p[0] + n[0] * bevel * k, p[1] + n[1] * bevel * k];
  }));
  const push = (p, z, n, face) => out.push(p[0], p[1], z, ...n, face);
  const inside = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  moved.forEach((r, i) => {
    if (Math.sign(area(rings[i])) !== solid) return;
    const holes = moved.map((_, j) => j).filter((j) => Math.sign(area(rings[j])) !== solid && inside(rings[j][0], rings[i])), pts = [r, ...holes.map((j) => moved[j])].flat(), starts = []; let n = r.length; for (const j of holes) { starts.push(n); n += rings[j].length; }
    for (const k of earcut([rings[i], ...holes.map((j) => rings[j])].flat(2), starts)) push(pts[k], 0, [0, 0, -1], 1); // the outline itself never folds over
  });
  rings.forEach((r, j) => r.forEach((p, i) => {
    const q = r[(i + 1) % r.length], a = moved[j][i], b = moved[j][(i + 1) % r.length], side = (u, v) => unit([(v[1] - u[1]) * solid, -(v[0] - u[0]) * solid]), n = side(p, q);
    const prev = side(r[(i + r.length - 1) % r.length], p), after = side(q, r[(i + 2) % r.length]), soft = (m) => (m[0] * n[0] + m[1] * n[1] > 0.8 ? unit([m[0] + n[0], m[1] + n[1]]) : n), na = soft(prev), nb = soft(after);
    const quad = (P, zp, Np, Q, zq, Nq, R, zr, Nr, S, zs, Ns, f) => { push(P, zp, Np, f); push(Q, zq, Nq, f); push(R, zr, Nr, f); push(P, zp, Np, f); push(R, zr, Nr, f); push(S, zs, Ns, f); };
    const la = [na[0] * 0.7, na[1] * 0.7, -0.7], lb = [nb[0] * 0.7, nb[1] * 0.7, -0.7];
    quad(a, 0, la, b, 0, lb, q, bevel, lb, p, bevel, la, 0.4); quad(p, bevel, [...na, 0], q, bevel, [...nb, 0], q, D, [...nb, 0], p, D, [...na, 0], 0);
  }));
  const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.bindVertexArray(null);
  const made = { vao, count: out.length / 7, wide, rings, moved, out }; glyphs.set(char, made); return made;
}
const CAP = 0.7, GAP = 0.012;
export const width = (text) => [...text].reduce((s, c) => s + glyph(c).wide + GAP, -GAP);
const STYLES = {
  chrome: { face: [0.86, 0.92, 1], side: [0.05, 0.16, 0.3], glow: [0.1, 0.65, 1], shine: 0.9 }, gold: { face: [1, 0.74, 0.25], side: [0.3, 0.11, 0.02], glow: [1, 0.45, 0.08], shine: 0.85 },
  white: { face: [1, 1, 1], side: [0.75, 0.08, 0.1], glow: [1, 0.12, 0.12], shine: 0.1 }, ice: { face: [0.97, 0.99, 1], side: [0.02, 0.13, 0.42], glow: [0.05, 0.4, 1], shine: 0.12 },
  hot: { face: [1, 0.95, 0.9], side: [0.95, 0.2, 0.05], glow: [1, 0.3, 0.05], shine: 0.25 }, holo: { face: [0.6, 0.95, 1], side: [0.1, 0.5, 0.8], glow: [0.2, 0.85, 1], shine: 0.3, holo: 0.9 },
};
/** Lines of 3D letters. t: frames since they came, left: frames until they go, enter: how they come and go. */
function drawText(item, cam) {
  const { lines, at, yaw, pitch = 0, size, t = 99, left = 99, enter = "slam", front = true } = item, st = { ...STYLES[item.style ?? "chrome"], ...item.paint }, u = textP.u;
  gl.uniform3f(u.uFace, ...st.face); gl.uniform3f(u.uSide, ...st.side); gl.uniform3f(u.uGlow, ...st.glow); gl.uniform1f(u.uShine, st.shine); gl.uniform1f(u.uFront, front ? 1 : 0); gl.uniform1f(u.uSweep, item.sweep ?? (t - 9) * 0.13 - 0.6);
  const base = place({ at, yaw, pitch, roll: item.roll ?? 0, scale: size }), n = lines.length; let index = 0;
  lines.forEach((line, l) => {
    const sizeL = item.scales?.[l] ?? 1, w = width(line) * sizeL; let x = -w / 2; const y = ((n - 1) / 2 - l) * (item.lead ?? 0.86) - CAP / 2 * sizeL;
    for (const c of line) {
      const g = glyph(c), i = index++, d = t - i * (item.stagger ?? 0.7), r = left - (enter === "drop" ? 0 : i * 0.25);
      let p = [x + g.wide * sizeL / 2, y, 0], ry = 0, rx = 0, sc = sizeL, holo = st.holo ?? 0; x += (g.wide + GAP) * sizeL;
      if (c === " " || d <= 0 || r <= 0) continue;
      const go = in3(1 - r / 9);
      if (enter === "slam") { const k = out3(d / 7); p[2] -= (1 - k) * 3.2; sc *= 1 + (1 - k) * 0.4; rx = (1 - k) * 1.3; p[2] += go * 6; ry = go * 2.4; }
      else if (enter === "spin") { const k = back(d / 12); ry = (1 - k) * Math.PI * 1.5; p[1] += (1 - out3(d / 10)) * 1.1; p[1] -= go * 2.6; rx = go * 2; holo = Math.max(holo, 1 - d / 12); }
      else if (enter === "drop") { const k = d / 7; p[1] += (1 - Math.min(1, k * k)) * 5 + (k > 1 ? Math.abs(Math.sin((k - 1) * 4)) * 0.09 * Math.exp(-(k - 1) * 3) : 0); rx = clamp(1 - k) * (hash(i) - 0.5) * 3; }
      else if (enter === "swarm") { const k = out3(d / 14), a = hash(i * 3) * 6.28; p = p.map((v, c2) => v + (1 - k) * [Math.cos(a) * 3, Math.sin(a) * 2.4, -2.5][c2]); ry = (1 - k) * 5 * (hash(i) - 0.5); rx = (1 - k) * 5 * (hash(i + 9) - 0.5); p[2] -= go * 2.6; }
      const S = Math.sin(ry), C = Math.cos(ry), s2 = Math.sin(rx), c2 = Math.cos(rx), hx = -g.wide / 2, hy = -CAP / 2, hz = -0.1, R = [[C, 0, -S], [S * s2, c2, C * s2], [S * c2, -s2, C * c2]];
      const M = [0, 1, 2].map((q) => R[q].map((v) => v * sc)), o = [0, 1, 2].map((q) => p[q] + (q === 1 ? CAP / 2 * sizeL : 0) + M[0][q] * hx + M[1][q] * hy + M[2][q] * hz), world = new Float32Array(16);
      [...M, o].forEach((v, q) => { for (let e = 0; e < 3; e++) world[q * 4 + e] = base[e] * v[0] + base[4 + e] * v[1] + base[8 + e] * v[2] + (q === 3 ? base[12 + e] : 0); }); world[15] = 1;
      gl.uniformMatrix4fv(u.uModel, false, world); gl.uniform1f(u.uHolo, clamp(holo)); gl.uniform1f(u.uAlpha, 1); gl.bindVertexArray(g.vao); gl.drawArrays(gl.TRIANGLES, 0, g.count);
    }
  });
}
/** Puts letters in front of a camera so that they fill part of the picture's width in either format. */
export function title(text, pose, { dist = 100, wide = TALL ? 0.84 : 0.62, x = 0, y = 0, turn = 0, tall = 0.42, ...rest } = {}) {
  const lines = Array.isArray(text) ? text : TALL ? text.split("|") : [text.replaceAll("|", " ")], hh = dist * Math.tan(fovOf(pose) / 2), hw = hh * W / H, scales = rest.scales;
  const longest = Math.max(...lines.map((l, i) => width(l) * (scales?.[i] ?? 1))), size = Math.min(2 * hw * wide / longest, 2 * hh * tall / (lines.length * 0.86));
  const { right, up, forward } = axes(pose), at = pose.eye.map((v, i) => v + forward[i] * dist + right[i] * x * hw + up[i] * y * hh);
  return { lines, at, yaw: pose.yaw + turn, pitch: pose.pitch, size, ...rest };
}

// ---------- sparks ----------
const sparkVao = gl.createVertexArray(), sparkB = gl.createBuffer();
gl.bindVertexArray(sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB);
for (const [at, n, off] of [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 4, 36]]) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 52, off); }
gl.bindVertexArray(null);
/** Each spark: [from, to, thickness, [r, g, b], strength]. */
function drawSparks(list, cam) {
  const f = new Float32Array(list.length * 78); let o = 0;
  for (const [a, b, w, c, s] of list) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { f.set([...a, ...b, x, y, w, ...c, s], o); o += 13; }
  gl.useProgram(sparkP.p); gl.uniformMatrix4fv(sparkP.u.uView, false, cam.matrix); gl.uniform3fv(sparkP.u.uEye, cam.eye);
  gl.bindVertexArray(sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, sparkB); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, list.length * 6); gl.depthMask(true); gl.disable(gl.BLEND);
}

// ---------- camera ----------
export const fovOf = (p) => TALL ? 2 * Math.atan(Math.tan(p.fov / 2) * (p.tall ?? 1.45)) : p.fov;
export function axes({ yaw, pitch, roll = 0 }) {
  const cp = Math.cos(pitch), f = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp], R = [Math.cos(yaw), 0, -Math.sin(yaw)], U = cross(f, R), c = Math.cos(roll), s = Math.sin(roll);
  return { forward: f, right: R.map((v, i) => v * c - U[i] * s), up: U.map((v, i) => v * c + R[i] * s) };
}
export const lookAt = (eye, at, rest = {}) => { const d = at.map((v, i) => v - eye[i]); return { eye, yaw: Math.atan2(d[0], d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])), roll: 0, fov: 1, ...rest }; };
export const hand = (p, t, much = 1) => ({ ...p, yaw: p.yaw + wobble(t * 0.9, 1) * 0.009 * much, pitch: p.pitch + wobble(t * 1.1, 4) * 0.008 * much, roll: (p.roll ?? 0) + wobble(t * 0.8, 8) * 0.012 * much });
const cam = { matrix: new Float32Array(16), back: new Float32Array(16), planes: [], eye: [0, 0, 0], forward: [0, 0, 1], skyRight: [], skyUp: [] };
function aimCamera(pose, w) {
  const { forward: f, right, up } = axes(pose), eye = pose.eye, t = Math.tan(fovOf(pose) / 2), aspect = W / H, above = eye[1] - land(w, eye[0], eye[2]);
  const near = pose.near ?? (above > 3000 ? above * 0.05 : clamp(above * 0.08, 1.5, 6)), far = 130000, sx = 1 / (t * aspect), sy = 1 / t, a = (far + near) / (far - near), b = -2 * far * near / (far - near), d = (v) => -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]);
  cam.matrix.set([right[0] * sx, up[0] * sy, f[0] * a, f[0], right[1] * sx, up[1] * sy, f[1] * a, f[1], right[2] * sx, up[2] * sy, f[2] * a, f[2], d(right) * sx, d(up) * sy, d(f) * a + b, d(f)]);
  // Back from the picture to the world: x,y,z on screen to a point, up to a shared scale.
  cam.back.set([...right.map((v) => v / sx), 0, ...up.map((v) => v / sy), 0, ...eye.map((v) => v / b), 1 / b, ...f.map((v, i) => v - eye[i] * a / b), -a / b]);
  const m = cam.matrix, r = (i) => [m[i], m[i + 4], m[i + 8], m[i + 12]], q = r(3);
  cam.planes = [[0, 1], [0, -1], [1, 1], [1, -1]].map(([i, s]) => { const e = r(i), p = q.map((v, k) => v + e[k] * s), l = Math.hypot(p[0], p[1], p[2]); return p.map((v) => v / l); });
  Object.assign(cam, { eye, forward: f, right, up, skyRight: right.map((v) => v * t * aspect), skyUp: up.map((v) => v * t) });
}
/** A drone's way through points: [x, y, z] or [x, height over ground, z, "g"]. */
export function path(w, points, ramp = [1, 1]) {
  const P = points.map(([x, y, z, g]) => [x, g ? land(w, x, z) + y : y, z]), N = 600;
  const at = (p) => { const i = Math.min(P.length - 2, Math.floor(p)), u = p - i, b = P[i], c = P[i + 1], a = P[i - 1] ?? b.map((v, k) => 2 * v - c[k]), d = P[i + 2] ?? c.map((v, k) => 2 * v - b[k]); return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3)); };
  const line = Array.from({ length: N + 1 }, (_, i) => at(i / N * (P.length - 1))), far = [0]; for (let i = 1; i <= N; i++) far.push(far[i - 1] + Math.hypot(...line[i].map((v, k) => v - line[i - 1][k])));
  const length = far[N], along = (s) => { if (s >= length || s <= 0) { const [e, b] = s > 0 ? [line[N], line[N - 1]] : [line[0], line[1]], l = Math.hypot(...e.map((v, k) => v - b[k])), o = s > 0 ? s - length : -s; return e.map((v, k) => v + (v - b[k]) / l * o); } let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= s) a = m; else b = m; } return mix(line[a], line[b], (s - far[a]) / (far[b] - far[a])); };
  const M = 240, went = [0]; for (let i = 1; i <= M; i++) went.push(went[i - 1] + curve(ramp, (i - 0.5) / M));
  const travel = (k) => { const p = k * M, i = clamp(Math.floor(p), 0, M - 1); return (went[i] + (went[i + 1] - went[i]) * (p - i)) / went[M] * length; };
  return { along, travel, length };
}
export function drone(way, k, t, { look, gaze, roll = 0, fov = 1.15, ahead = 260, bank = 1.1 } = {}) {
  const s = way.travel(k), eye = way.along(s), d = way.along(s + ahead).map((v, i) => v - eye[i]), turn = (q) => { const a = way.along(s + q), b = way.along(s + q + ahead * 0.6); return Math.atan2(b[0] - a[0], b[2] - a[2]); }, bend = turn(ahead) - turn(-ahead * 0.25);
  let yaw = Math.atan2(d[0], d[2]), pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])), r = clamp(Math.atan2(Math.sin(bend), Math.cos(bend)) * bank, -1.1, 1.1) + (Array.isArray(roll) ? curve(roll, k) : roll);
  if (look) { const g = curve(gaze ?? [1, 1], k), l = lookAt(eye, look); yaw += Math.atan2(Math.sin(l.yaw - yaw), Math.cos(l.yaw - yaw)) * g; pitch = mix(pitch, l.pitch, g); r *= 1 - g * 0.6; }
  return hand({ eye, yaw, pitch: pitch - 0.03, roll: r, fov }, t, 1.6);
}
/** For the display drawn on top. */
export function project([x, y, z]) { const m = cam.matrix, w = m[3] * x + m[7] * y + m[11] * z + m[15]; return w < 5 ? null : { x: ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) * W / 2, y: (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * H / 2, w }; }

// ---------- one frame ----------
const paper = new OffscreenCanvas(W, H), g = paper.getContext("2d", { alpha: false });
const tools = { W, H, TALL, FPS, worlds, land, floor, clamp, mix, smooth, out3, in3, back, hash, curve, wobble, axes, lookAt, hand, path, drone, title, width, muzzle, models, apply, project, fovOf, SEA, g };
const { kit } = await import(`${HOST}/kit.js?${STAMP}`), movie = (await import(`${HOST}/films/${FILM}.js?${STAMP}`)).build({ ...tools, ...kit(tools) });
let first = 0;
const shots = movie.shots.map((s, index) => { const made = { ...s, index, first, frames: Math.round(s.bars * movie.bar) }; first += made.frames; return made; });
export const TOTAL = first;
export const tune = { detail: 0.0045 };
const bindT = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
const set1 = (u, values) => { for (const [k, v] of Object.entries(values)) if (u[k] !== undefined) { if (Array.isArray(v)) gl[`uniform${v.length}f`](u[k], ...v); else gl.uniform1f(u[k], v); } };
function draw(frame, steps) {
  const shot = shots.findLast((s) => s.first <= frame), F = frame - shot.first, w = shot.world ?? "island", { renderer } = worlds[w];
  let fx;
  gl.bindFramebuffer(gl.FRAMEBUFFER, sum); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < steps; i++) {
    const f = F + (i / steps) * (shot.shutter ?? 0.5), k = f / shot.frames, t = (shot.first + f) / FPS, now = shot.at({ f, k, t, frames: shot.frames, first: shot.first });
    fx = now.fx ?? {};
    aimCamera(now.cam, w);
    renderer.winter = now.winter ?? 0;
    if (now.empty) { gl.bindFramebuffer(gl.FRAMEBUFFER, scene); gl.viewport(0, 0, W, H); gl.clearColor(...now.empty, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
    else { renderer.setReflections(shot.water ? "high" : null); renderer.draw(cam, t, now.detail ?? tune.detail); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene); gl.viewport(0, 0, W, H); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LESS);
    const actors = now.cast ?? [];
    gl.useProgram(actorP.p); gl.uniformMatrix4fv(actorP.u.uView, false, cam.matrix); gl.uniform3fv(actorP.u.uEye, cam.eye); gl.uniform1f(actorP.u.uWinter, renderer.winter); gl.uniform1f(actorP.u.uTime, t);
    ["uTex", "uNormal", "uControl", "uBones"].forEach((n, q) => gl.uniform1i(actorP.u[n], q));
    for (const a of actors) drawActor(a, cam, t, false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -1);
    for (const a of actors) if (a.shadow !== false) drawActor(a, cam, t, true);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND);
    const words = (now.text ?? []).filter((x) => x && (x.t ?? 99) > 0 && (x.left ?? 99) > 0);
    if (words.length) { gl.useProgram(textP.p); gl.uniformMatrix4fv(textP.u.uView, false, cam.matrix); gl.uniform3fv(textP.u.uEye, cam.eye); gl.uniform1f(textP.u.uTime, t); set1(textP.u, { uWinter: renderer.winter }); for (const x of words) drawText(x, cam); }
    if (now.sparks?.length) drawSparks(now.sparks, cam);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, flat); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(airP.p); bindT(0, picT); bindT(1, depthT); gl.uniform1i(airP.u.uPic, 0); gl.uniform1i(airP.u.uDepth, 1); gl.uniformMatrix4fv(airP.u.uBack, false, cam.back);
    const s = fx.scan, wave = fx.wave;
    set1(airP.u, { uEye: cam.eye, uAt: s?.at ?? [0, 0, 0], uRadius: s?.radius ?? 0, uScan: s ? s.on ?? 1 : 0, uHolo: s?.holo ?? 0, uGrid: s?.grid ?? 640, uTone: fx.glow ?? [0.16, 0.75, 1], uWaveAt: wave?.at ?? [0, 0, 0], uWave: wave?.radius ?? 1, uWaveOn: wave?.on ?? 0, uShare: 1 / steps, uFocus: fx.focus ?? 100, uBokeh: fx.bokeh ?? 0, uTime: t, uDark: s?.sky ?? 0 });
    gl.bindVertexArray(nothing); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
  }
  // Cuts: whip, zoom, flash, glitch or wipe, by the shot that begins.
  const next = shots[shot.index + 1], left = shot.frames - F, cut = shot.index && shot.cut !== "none" ? clamp(1 - F / 7) : 0, before = next && next.cut !== "none" ? clamp(1 - left / 6) : 0, kind = cut ? shot.cut ?? "flash" : next?.cut ?? "flash", power = Math.max(cut, before);
  const beat = shot.beat === false ? 0 : clamp(1 - (frame % (movie.bar / 4)) / 5), L = { split: 0, glitch: 0, flash: 0, punch: 0, zoom: 0, dark: 1, cold: 0, warm: 0, leak: 0, tilt: 0, wipe: 0, bars: 0, sat: 1.04, tone: [0.75, 0.95, 1.2], ...fx.lens };
  L.split += 0.022 * power + 0.004 * beat; L.punch += 0.05 + beat * 0.010;
  if (kind === "zoom") { L.zoom += power ** 2 * 0.42; L.punch += before ** 2 * 0.22 - cut ** 2 * 0.05; } else if (kind === "glitch") L.glitch = Math.max(L.glitch, power * 0.85); else if (kind === "flash") L.flash = Math.max(L.flash, cut ** 2 * 0.75 + before ** 3 * 0.3); else if (kind === "leak") L.leak += power * 1.1; else if (kind === "spin") { L.tilt += before ** 2 * 0.9 - cut ** 2 * 0.9; L.zoom += power ** 2 * 0.3; L.punch += power ** 2 * 0.15; } else if (kind === "wipe") L.wipe = before ? 1 - left / 7 : 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bindT(0, sumT); gl.generateMipmap(gl.TEXTURE_2D);
  gl.useProgram(lensP.p); gl.uniform1i(lensP.u.uPic, 0); set1(lensP.u, { ...L, seed: frame % 977, uSize: [W, H] }); gl.bindVertexArray(nothing); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(view, 0, 0);
  movie.overlay?.({ frame, shot, shots, f: F, k: F / shot.frames, t: frame / FPS, total: TOTAL, eye: cam.eye, yaw: Math.atan2(cam.forward[0], cam.forward[2]) });
  const e = gl.getError(); if (e) throw new Error(`Graphics error ${e} at frame ${frame}`);
}

/** Sounds for a film that writes them in its shots: cues: { slam: [frame in the shot], cars: [[frame, length]] }. */
const cuesOf = (list) => { const all = {}; for (const s of list) for (const [kind, at] of Object.entries(s.cues ?? {})) (all[kind] ??= []).push(...at.map((v) => (Array.isArray(v) ? [s.first + v[0], v[1]] : s.first + v))); return all; };
export const state = { done: 0, total: TOTAL, error: null };
const send = async (name, body) => { const r = await fetch(`${HOST}/${name}`, { method: "POST", body }); if (!r.ok) throw new Error("Not saved: " + name); };
export const saveCues = () => send("cues.json", JSON.stringify({ fps: FPS, bar: movie.bar, total: TOTAL, shots: shots.map(({ id, first, frames, cut, music }) => ({ id, first, frames, cut, music })), cues: movie.cues?.(shots) ?? cuesOf(shots) }));
export async function film({ from = 0, to = TOTAL, steps = 6, name = TALL ? "tall" : "wide" } = {}) {
  const sending = new Set(); state.error = null;
  try {
    await saveCues();
    for (let frame = from; frame < to; frame++) {
      draw(frame, steps);
      const body = await (await paper.convertToBlob({ type: "image/jpeg", quality: 0.95 })).arrayBuffer(), job = send(`${name}${String(frame).padStart(5, "0")}.jpg`, body).finally(() => sending.delete(job));
      sending.add(job); if (sending.size > 6) await Promise.race(sending);
      state.done = frame + 1;
    }
    await Promise.all(sending); state.done = "all";
  } catch (error) { state.error = String(error.stack ?? error); }
  return state;
}
/** A sheet of small pictures to look at: sheet([["harbor", 0.5], 120], { cols: 4 }). */
export async function sheetOf(list, { cols = 4, steps = 2, scale = 0.33, name = "sheet" } = {}) {
  const w = Math.round(W * scale), h = Math.round(H * scale), all = new OffscreenCanvas(w * cols, h * Math.ceil(list.length / cols)), c = all.getContext("2d"), errors = [];
  for (const [i, x] of list.entries()) {
    const s = Array.isArray(x) ? shots.find((q) => q.id === x[0]) : null, frame = s ? s.first + Math.min(s.frames - 1, Math.floor(s.frames * x[1])) : x;
    try { draw(frame, steps); c.drawImage(paper, (i % cols) * w, Math.floor(i / cols) * h, w, h); } catch (e) { errors.push(`${x}: ${e.stack ?? e}`); }
    c.fillStyle = "#ff0"; c.font = "16px sans-serif"; c.fillText(String(x), (i % cols) * w + 6, Math.floor(i / cols) * h + 18);
  }
  await send(`${name}.jpg`, await (await all.convertToBlob({ type: "image/jpeg", quality: 0.88 })).arrayBuffer());
  return errors.length ? errors : "ok";
}
export { glyph, area, shots, draw, gl, paper, worlds as maps };
