import { rng } from '@core/util.js';

/** Stardust that becomes a small theatre. It draws one still picture for each scroll position and never moves by itself.
    Our own version of the look of "Dithered Particle Morph Preloader" by kedhareswer on 21st.dev. Units: y runs from -1 to 1, x is just as big. */
export const HALF = 1.08, FLOOR = -0.5, SPRING = 0.26, TOP = 0.76, MOON = { x: 0, y: 0.45, r: 0.105 };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Everything the scene needs to know about one scroll position, from 0 to 1. */
export const scene = (p: number) => ({ count: clamp((p - 0.015) / 0.3), sky: 1 - ease(0.31, 0.5, p), morph: clamp((p - 0.32) / 0.27), rise: ease(0.32, 0.52, p), arch: ease(0.45, 0.62, p), title: clamp((p - 0.58) / 0.13), leave: ease(0.76, 0.82, p), zoom: Math.exp(ease(0.76, 0.96, p) * 3.35), open: ease(0.83, 0.93, p) });

const DUST = { ring: 1500, core: 1500 };
type Dot = [x: number, y: number, light: number, blue: number, depth: number];
function theatre(r: () => number, many: number) {
  const out: Dot[] = [], add = (x: number, y: number, light: number, blue: number, depth: number) => { out.push([x, y, light, blue, depth]); if (depth !== 2 && r() < 0.24) { const d = FLOOR - y; if (d > -0.42) out.push([x + (r() - 0.5) * 0.012, FLOOR + d * -1 * -0.62 - 0.012, light * 0.34 * (1 + d / 0.42), blue, depth]); } };
  /* clouds: overlapping balls, back to front, lit by the moon */
  const balls: [number, number, number][] = [], heap = (cx: number, half: number, low: number, high: number, n: number, size: number) => { for (let i = 0; i < n; i++) { const u = r() * 2 - 1, h = low + (high - low) * (1 - u * u * 0.8) * r(); balls.push([cx + u * half, h, size * (0.6 + r() * 0.65)]); } };
  heap(-0.98, 0.26, -0.3, 0.12, 9, 0.15); heap(0.98, 0.26, -0.3, 0.12, 9, 0.15); heap(-0.62, 0.24, -0.38, -0.02, 11, 0.115); heap(0.62, 0.24, -0.38, -0.02, 11, 0.115); heap(0, 0.55, -0.4, -0.2, 16, 0.095); heap(0, 0.95, -0.46, -0.4, 34, 0.05);
  const area = balls.reduce((s, b) => s + b[2] * b[2], 0);
  balls.forEach(([cx, cy, R], i) => { const n = Math.round((many * 0.5 * R * R) / area); for (let k = 0; k < n; k++) { const a = r() * 6.2832, d = Math.sqrt(r()), nx = Math.cos(a) * d, ny = Math.sin(a) * d, x = cx + nx * R, y = cy + ny * R; if (y < FLOOR || balls.some((b, j) => j > i && (b[0] - x) ** 2 + (b[1] - y) ** 2 < b[2] ** 2 * 0.97)) continue; const nz = Math.sqrt(1 - d * d), lx = MOON.x - cx, ly = MOON.y - cy + 0.25, ll = Math.hypot(lx, ly, 0.55), lit = Math.max(0, (nx * lx + ny * ly + nz * 0.55) / ll); if (r() < 0.2 + lit * 1.1) add(x, y, 0.16 + lit * lit * 0.86, r() < 0.16 ? 0.7 : 0.06, 1); } });
  /* curtains: tall folds, gathered a little on the way down */
  for (const side of [-1, 1]) for (let k = 0; k < many * 0.24; k++) { const u = r(), v = r(), y = SPRING + 0.03 - v * (SPRING + 0.03 - FLOOR), pull = 0.36 - 0.075 * Math.sin(v * 2.7) + 0.035 * v, x = side * (HALF - 0.005 - u * pull), fold = 0.5 + 0.5 * Math.sin(u * 6.2832 * 3.6 + Math.sin(v * 2.4) * 0.8 + side), lit = fold ** 1.25 * (0.62 + 0.38 * u); if (r() < 0.3 + lit) add(x, y, 0.2 + lit * 0.85, 1 - lit * 0.4, 3); }
  /* the moon, its halo and the dotted trim under the arch */
  for (let k = 0; k < many * 0.075; k++) { const a = r() * 6.2832, d = Math.sqrt(r()), nx = Math.cos(a) * d, ny = Math.sin(a) * d, lit = Math.max(0, nx * -0.42 + ny * 0.5 + Math.sqrt(1 - d * d) * 0.75), spot = Math.sin(nx * 7 + 1) * Math.sin(ny * 8 + 2) > 0.45 ? 0.55 : 1; if (r() < 0.2 + lit * spot) out.push([MOON.x + nx * MOON.r, MOON.y + ny * MOON.r, 0.4 + lit * spot * 0.75, 0, 2]); }
  for (let k = 0; k < 900; k++) { const a = r() * 6.2832, d = MOON.r * (k % 3 ? 1.52 + (r() - 0.5) * 0.09 : 1.8 + r() * 0.75); out.push([MOON.x + Math.cos(a) * d, MOON.y + Math.sin(a) * d, k % 3 ? 0.6 : 0.3, 0.55, 2]); }
  for (let i = 0; i < 760; i++) { const a = (i / 759) * Math.PI, w = HALF - 0.15, hang = Math.abs(Math.sin(a * 13)) * 0.04 * Math.sin(a), x = -Math.cos(a) * (w - hang * Math.abs(Math.cos(a))), y = SPRING + Math.sin(a) * (TOP - SPRING - 0.12) - hang * Math.sin(a); if (y > SPRING + 0.03) out.push([x, y, 0.75, 0.2, 3]); }
  /* Iffy, standing in the light: the logo, drawn once and turned into dots */
  const c = document.createElement('canvas'); c.width = c.height = 120; const g = c.getContext('2d', { willReadFrequently: true })!, line = (d: string, w: number, color: string) => { g.lineWidth = w; g.strokeStyle = color; g.lineCap = 'round'; g.stroke(new Path2D(d)); }, disc = (x: number, y: number, rx: number, ry: number, color: string) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill(); };
  line('M58 33c-1-9 11-10 11-18 0-9-13-10-16-3', 6, '#fff'); disc(53, 11, 6, 6, '#00f'); line('M17 77c-9 9-11 16-7 19 10 7 46-6 73-26 24-18 32-34 26-39-3-3-10-1-19 4', 7, '#fff'); disc(60, 68, 37, 37, '#00f'); line('M29 90c22 0 57-19 77-43', 7, '#fff'); disc(48, 61, 5.5, 9.5, '#fff'); disc(72, 61, 5.5, 9.5, '#fff');
  const px = g.getImageData(0, 0, 120, 120).data; for (let k = 0; k < 15000; k++) { const x = r() * 120, y = r() * 120, i = ((y | 0) * 120 + (x | 0)) * 4; if (px[i + 3] < 128) continue; const white = px[i] > 128, lit = white ? 1 : 0.62 + 0.5 * (1 - Math.hypot(x - 48, y - 52) / 50); add(((x - 60) / 120) * 0.3, FLOOR + ((106 - y) / 120) * 0.3 + 0.004, lit, white ? 0 : 1.25, 4); }
  return out;
}
const HEAD = 'precision highp float;const vec3 LINEN=vec3(.980,.941,.902),BLUE=vec3(.27,.25,1.),GLOW=vec3(.56,.60,1.);';
const DOTS = `${HEAD} attribute vec4 a; attribute vec4 b; attribute vec4 c; uniform vec2 fit; uniform float count,morph,zoom,open,px,turn,rise; varying vec4 v;
void main(){ float k=smoothstep(c.y*.45,c.y*.45+.55,morph); vec2 star=vec2(0.,mix(0.,${MOON.y},rise)); float s=(1.-k)*k*2.6*(c.x-.5); vec2 A=a.xy+star*step(1.,a.w)*(1.-k); if(a.w<1.) A=a.xy; vec2 q=mix(A,b.xy,k); q=mat2(cos(s),-sin(s),sin(s),cos(s))*q; q+=normalize(vec2(c.x-.5,c.y-.5)+1e-4)*k*(1.-k)*.22;
 if(a.w>.5&&a.w<1.5){float t=turn*(.6+c.x);q=mix(mat2(cos(t),-sin(t),sin(t),cos(t))*a.xy+star,b.xy,k)+normalize(vec2(c.x-.5,c.y-.5)+1e-4)*k*(1.-k)*.22;}
 float on=a.w<.5?step(c.w,count):1.; vec2 m=vec2(${MOON.x.toFixed(2)},${MOON.y}); float z=pow(zoom,.55+c.z*.24); q=m+(q-m)*z-m*(1.-1./zoom);
 float light=mix(a.z*on,b.z,k)*(1.-open); if(c.z>1.5&&c.z<2.5) light*=1.-smoothstep(1.15,2.2,zoom); vec3 col=mix(LINEN,mix(BLUE,GLOW,clamp(b.z-.35,0.,1.)),clamp(b.w*max(k,.25),0.,1.)); if(b.w>1.2) col=mix(col,BLUE*1.15,k*.55); v=vec4(col*(.35+.75*light),clamp(light*1.5,0.,1.)); gl_Position=vec4(q*fit,0.,light<.01?2.:1.); if(light<.01) gl_Position=vec4(9.,9.,0.,1.); gl_PointSize=px*(1.05+c.x*.75)*mix(1.,min(2.4,z),.6); }`;
const LINES = `${HEAD} attribute vec4 a; attribute float e; uniform vec2 fit; uniform float p,sky,morph,zoom,open; varying vec4 v;
void main(){ vec2 q; float l; if(a.w<.5){ float r=.30+mod(a.y+p*(.9+a.z*20.),1.75); q=vec2(cos(a.x),sin(a.x))*(r+e*a.z*(.6+r)); l=.62*sky*smoothstep(.36,.62,r)*(1.-smoothstep(1.3,2.,r)); } else { float y=1.-mod(a.y+p*(2.2+a.z*18.),2.); q=vec2(a.x,y+e*a.z*1.5); l=.26*smoothstep(.5,1.,morph)*(1.-open); } q=vec2(0.,${MOON.y})+(q-vec2(0.,${MOON.y}))*pow(zoom,.35)-vec2(0.,${MOON.y})*(1.-1./zoom); v=vec4(mix(LINEN,GLOW,step(.5,fract(a.x*7.3))*.8),l); gl_Position=vec4(q*fit,0.,1.); }`;
const PLAIN = `${HEAD} varying vec4 v; void main(){ gl_FragColor=vec4(v.rgb*v.a,v.a); }`, ROUND = `${HEAD} varying vec4 v; void main(){ vec2 d=gl_PointCoord-.5; float m=smoothstep(.5,.28,length(d)); gl_FragColor=vec4(v.rgb,1.)*v.a*m; }`;
/* the dithered sky, the star, and the moon that opens into the page */
const SKY = `${HEAD} uniform vec2 res; uniform float cell,scale,p,count,sky,rise,morph,zoom,open;
float h(vec2 q){q=fract(q*vec2(127.1,311.7)+.13);q+=dot(q,q+34.5);return fract(q.x*q.y);} float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 q){return n(q)*.55+n(q*2.1+5.)*.28+n(q*4.3+9.)*.17;}
float b2(vec2 a){a=floor(a);return fract(a.x*.5+a.y*a.y*.75);} float bayer(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
vec2 ball(vec2 q,vec2 c,float R,float band){ vec2 d=(q-c)/R; float r=dot(d,d); if(r>1.) return vec2(0.); float l=max(0.,dot(vec3(d,sqrt(1.-r)),normalize(vec3(-.55,.62,.42)))); l*=.75+.35*n(d*3.+c*9.); if(band>0.) l*=.72+.4*sin(d.y*13.+d.x*2.); return vec2(l*1.05,1.); }
void main(){ vec2 f=gl_FragCoord.xy, q=(f*2.-res)/res.y/scale; vec2 g=floor(f/cell), w=((g+.5)*cell*2.-res)/res.y/scale; float asp=res.x/res.y/scale, t=bayer(g); vec3 c=vec3(.016,.018,.036);
 if(sky>.001){ float away=(1.-sky)*.5+p*.22; vec2 s=w-vec2(0.,p*.25); float neb=fbm(s*1.15+3.)*.75+fbm(s*2.6)*.35; neb=smoothstep(.56,1.05,neb)*(.18+.95*smoothstep(.35,1.4,length(w))); neb+=.13*exp(-length((w-vec2(.18,-.52))*vec2(1.,1.5))*3.2)*n(w*3.);
  c+=mix(vec3(.11,.12,.21),vec3(.13,.12,.46),n(s*1.4+20.))*step(t+.02,neb*.85)*sky*.75;
  vec2 b=ball(w,vec2(-asp-.02-away*.5,-.36-away*.2),.30,0.); b=max(b,ball(w,vec2(asp+.02+away*.5,.92+away*.3),.40,1.)); b=max(b,ball(w,vec2(-asp*.64-away*.35,.70+away*.25),.10,0.)); vec2 rp=vec2(asp*.60+away*.4,-.52-away*.25); vec2 rb=ball(w,rp,.13,0.); vec2 e=w-rp; e=mat2(.95,.31,-.31,.95)*e; float ring=abs(length(e*vec2(1.,3.3))-.245); float ringed=step(ring,.022)*(1.-step(0.,e.y)*rb.y);
  c=mix(c,vec3(.012,.013,.028),max(b.y,rb.y)*sky); float lit=max(max(b.x,rb.x)*1.02,ringed*.8); c=mix(c,LINEN*.80,step(t+.03,lit)*sky);
  vec2 sg=floor(w*5.5), so=vec2(h(sg+3.),h(sg+8.))*.7+.15, sd=abs(fract(w*5.5)-so); float big=step(.80,h(sg+1.)); c+=LINEN*big*(.75*exp(-(sd.x*sd.y)*2600.)*exp(-(sd.x+sd.y)*17.))*(.4+.6*h(sg+6.)); }
 else { vec2 sg=floor(w*5.5), so=vec2(h(sg+3.),h(sg+8.))*.7+.15, sd=abs(fract(w*5.5)-so); c+=LINEN*step(.80,h(sg+1.))*.75*exp(-(sd.x*sd.y)*2600.)*exp(-(sd.x+sd.y)*17.)*(.4+.6*h(sg+6.))*(1.-open); }
 vec2 m=vec2(0.,${MOON.y}), st=mix(vec2(0.),m,rise), d=q-m*(1./zoom)*step(.5,morph)-st*step(morph,.5); if(morph>.5) d=q-m/zoom; float r=length(d), up=1.-smoothstep(.55,.85,morph);
 float beams=0.; for(int i=0;i<2;i++){ float a=(i==0?.46:2.13)+p*.5; vec2 u=vec2(cos(a),sin(a)); beams+=smoothstep(.0026,.0,abs(dot(d,vec2(-u.y,u.x))))*exp(-r*(2.6-1.7*count))*.55; } c+=LINEN*beams*sky;
 float an=.10+p*2.2; vec2 k=mat2(cos(an),-sin(an),sin(an),cos(an))*d; k=abs(k)/(.105+.035*count); float sh=pow(pow(k.x,.58)+pow(k.y,.58),1./.58); c=mix(c,LINEN,(1.-smoothstep(.93,1.03,sh))*up); c+=(LINEN*.30*exp(-r*11.)+BLUE*.42*exp(-r*4.2))*(.5+.5*count)*max(up,.45)*(1.-open);
 if(zoom>1.001||open>0.){ float R=${MOON.r}*zoom, x=length(d)/R; vec2 o=((g+.5)*cell*2.-res)/res.y/scale-m/zoom; float y=length(o)/R; vec2 u=o/R; float l=mix(clamp(dot(vec3(u,sqrt(max(0.,1.-y*y))),normalize(vec3(-.42,.48,.77)))*1.2,0.,1.),1.4,open); float dots=step(t,l); float body=(1.-smoothstep(.985,1.,x))*smoothstep(1.,1.7,zoom); c=mix(c,mix(LINEN*mix(.20,1.,dots),LINEN,open),body); c=mix(c,LINEN,smoothstep(.75,1.,open)); }
 c*=mix(1.-.28*smoothstep(.7,1.7,length(q/vec2(asp,1.))),1.,open); gl_FragColor=vec4(c,1.); }`;

export type Theatre = { draw: (p: number) => void; dispose: () => void; fit: () => number };
/** Returns nothing if this machine can't draw it. */
export function theatreOf(canvas: HTMLCanvasElement): Theatre | null {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false }); if (!gl) return null;
  const program = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; };
  const dots = program(DOTS, ROUND), lines = program(LINES, PLAIN), sky = program('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', SKY); if (!dots || !lines || !sky) return null;
  const r = rng(20), all = theatre(r, innerWidth < 800 ? 70000 : 170000), N = all.length, data = new Float32Array(N * 12); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  all.forEach(([x, y, light, blue, depth], i) => { /* where each grain waits before the theatre exists: on the ring, around the star, or out of sight near it */
    const kind = i < DUST.ring ? 0 : i < DUST.ring + DUST.core ? 1 : 2, a = kind ? r() * 6.2832 : (i / DUST.ring) * 6.2832, d = kind === 0 ? 0.445 + (r() + r() - 1) * 0.018 : kind === 1 ? 0.04 + Math.abs(r() + r() + r() - 1.5) * 0.13 : 0.02 + r() * 0.3, first = [Math.sin(a) * d, Math.cos(a) * d, kind === 0 ? 0.45 + r() * 0.6 : kind === 1 ? 0.35 * r() : 0, kind];
    data.set([...first, x, y, light, blue, r(), r(), depth, (i % DUST.ring) / DUST.ring], i * 12); });
  const M = 520, seg = new Float32Array(M * 10); for (let i = 0; i < M; i++) { const rain = i >= 300, a = rain ? (r() * 2 - 1) * 2 : r() * 6.2832, b = r() * 2, l = 0.012 + r() * 0.03; for (let e = 0; e < 2; e++) seg.set([a, b, l, rain ? 1 : 0, e], (i * 2 + e) * 5); }
  const buffer = (d: Float32Array) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }, bDots = buffer(data), bSeg = buffer(seg), bQuad = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
  const use = (p: WebGLProgram, b: WebGLBuffer | null, stride: number, parts: [string, number, number][], u: Record<string, number | number[]>) => { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); for (const [n, size, at] of parts) { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, at * 4); } for (const [n, v] of Object.entries(u)) { const l = gl.getUniformLocation(p, n); if (Array.isArray(v)) gl.uniform2f(l, v[0], v[1]); else gl.uniform1f(l, v); } };
  const fit = () => Math.min(1, innerWidth / innerHeight / 1.32);
  return {
    fit,
    draw(p) {
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H);
      const s = scene(p), k = fit(), view = [(k * H) / W, k], common = { morph: s.morph, zoom: s.zoom, open: s.open, rise: s.rise, count: s.count };
      gl.disable(gl.BLEND); use(sky, bQuad, 2, [['a', 2, 0]], { ...common, res: [W, H], cell: Math.max(2, Math.round((H / 860) * 4)), scale: k, p, sky: s.sky }); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use(lines, bSeg, 5, [['a', 4, 0], ['e', 1, 4]], { fit: view, p, sky: s.sky, morph: s.morph, zoom: s.zoom, open: s.open }); gl.drawArrays(gl.LINES, 0, M * 2);
      use(dots, bDots, 12, [['a', 4, 0], ['b', 4, 4], ['c', 4, 8]], { ...common, fit: view, px: Math.max(1, (H / 860) * 1.15), turn: p * 5 }); gl.drawArrays(gl.POINTS, 0, N);
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
