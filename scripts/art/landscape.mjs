// Gera as paisagens da área de trabalho e do menu: relevo calculado, sem foto de terceiros.
// Uso: node scripts/art/landscape.mjs [pasta de saída] [largura]
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const out = process.argv[2] ?? 'src/assets/desktop'
const W = Number(process.argv[3] ?? 1920)
const H = Math.round(W * 0.625)

const fragment = `#version 300 es
precision highp float;
uniform vec2 size; uniform float dusk; out vec4 color;
float hash(vec2 p){ p = 50.0*fract(p*0.3183099 + vec2(0.71,0.113)); return fract(p.x*p.y*(p.x+p.y)); }
vec3 noised(vec2 x){ vec2 i=floor(x), f=fract(x); vec2 u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.);
  float a=hash(i), b=hash(i+vec2(1,0)), c=hash(i+vec2(0,1)), d=hash(i+vec2(1,1));
  return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
float noise(vec2 x){ return noised(x).x; }
const mat2 R = mat2(0.8,-0.6,0.6,0.8);
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<6;i++){ s+=a*noise(p); p=R*p*2.03; a*=.5; } return s; }
float land(vec2 x, int n){ vec2 p=x*0.00042+vec2(3.1,7.7); float a=0., b=1.; vec2 d=vec2(0);
  for(int i=0;i<n;i++){ vec3 k=noised(p); d+=k.yz; a+=b*k.x/(1.+dot(d,d)); b*=.5; p=R*p*2.; }
  // Campo liso perto da câmera, serra recortada ao longe.
  float far=smoothstep(4200.,10500.,x.y), hill=smoothstep(700.,3000.,x.y);
  float field=150.*noise(x*vec2(.0013,.0010)+vec2(2.7,5.2))+38.*noise(x*.0034);
  return mix(field,a*mix(700.,1900.,far)-90.,hill); }
float canopy(vec2 x){ float w=smoothstep(900.,2100.,x.y); return w*(11.*noise(x*0.055)+9.*noise(x*0.12)+5.*noise(x*.27)); }
float height(vec2 x, int n, float t){ float h=land(x,n); return t<9000. ? h+canopy(x)*(1.-t/9000.) : h; }
float march(vec3 o, vec3 d, float t0, float t1, int n){ float t=t0; for(int i=0;i<420;i++){ vec3 p=o+d*t; float h=p.y-height(p.xz,n,t); if(h<0.0008*t||t>t1) break; t+=max(h*0.32,0.0012*t); } return t; }
vec3 sky(vec3 d, vec3 sun){
  float y=max(d.y,0.);
  vec3 day=mix(vec3(.62,.78,.93), vec3(.12,.33,.70), pow(min(y*2.1,1.),.62));
  vec3 eve=mix(vec3(.93,.60,.36), vec3(.10,.17,.32), pow(min(y*2.5,1.),.55));
  vec3 c=mix(day,eve,dusk); float s=max(dot(d,sun),0.);
  c+=mix(vec3(.25,.2,.12),vec3(.75,.36,.12),dusk)*pow(s,mix(24.,7.,dusk))*.6;
  if(d.y>0.01){ vec2 q=d.xz*(1500./d.y)*0.00062; vec2 w=vec2(q.x,q.y*1.15)+vec2(2.3,.4);
    float n=fbm(w+.5*fbm(w*1.7)); float m=smoothstep(.50,.78,n);
    float lit=clamp((n-fbm(w+.5*fbm(w*1.7)+sun.xz*.09))*3.+.62,0.,1.);
    vec3 k=mix(mix(vec3(.66,.72,.80),vec3(1.0,.99,.97),lit), mix(vec3(.24,.22,.30),vec3(1.,.60,.38),lit), dusk);
    c=mix(c,k,m*.92*smoothstep(.01,.13,d.y)); }
  return c; }
void main(){
  vec3 acc=vec3(0);
  for(int s=0;s<3;s++){
  vec2 j=vec2(float(s)*.33+.17,fract(float(s)*.618+.3));
  vec2 uv=(gl_FragCoord.xy+j-.5*size)/size.x;
  vec3 o=vec3(1400.,0.,-900.); o.y=land(o.xz,5)+62.;
  float yaw=.10, pitch=.075; vec3 f=normalize(vec3(sin(yaw),pitch,cos(yaw))); vec3 r=normalize(cross(vec3(0,1,0),f)); vec3 u=cross(f,r);
  vec3 d=normalize(f*1.05+r*uv.x+u*uv.y);
  vec3 sun=normalize(mix(vec3(-.72,.52,.30),vec3(-.30,.115,.95),dusk));
  vec3 c; float far=26000.; float t=march(o,d,8.,far,9);
  if(t<far){ vec3 p=o+d*t; float e=max(.0011*t,.6); 
    vec3 n=normalize(vec3(height(p.xz-vec2(e,0),12,t)-height(p.xz+vec2(e,0),12,t),2.*e,height(p.xz-vec2(0,e),12,t)-height(p.xz+vec2(0,e),12,t)));
    vec3 big=normalize(vec3(land(p.xz-vec2(60,0),7)-land(p.xz+vec2(60,0),7),120.,land(p.xz-vec2(0,60),7)-land(p.xz+vec2(0,60),7)));
    float v=fbm(p.xz*.006), g=fbm(p.xz*.045);
    vec3 forest=mix(vec3(.020,.052,.020),vec3(.060,.110,.030),g); vec3 grass=mix(vec3(.13,.21,.045),vec3(.24,.27,.075),v);
    vec3 rock=mix(vec3(.16,.145,.125),vec3(.27,.25,.22),g);
    float meadow=1.-smoothstep(900.,1900.,p.z+(v-.5)*900.);
    float blades=mix(.25+1.5*fbm(p.xz*vec2(2.2,.7)),.72+.56*fbm(p.xz*vec2(.16,.04)),smoothstep(120.,900.,t));
    float open=max(smoothstep(.93,1.0,big.y+(v-.5)*.34)*.8,meadow);
    grass=mix(grass*.8,mix(vec3(.060,.118,.022),vec3(.135,.175,.040),fbm(p.xz*.009))*blades,meadow);
    vec3 m=mix(forest,grass,open); m=mix(m,rock,smoothstep(.62,.48,big.y+(g-.5)*.2));
    float dif=max(dot(n,sun),0.); float sh=1.; { float k=12.; for(int i=0;i<60;i++){ vec3 q=p+vec3(0,3,0)+sun*k; float h=q.y-land(q.xz,7); sh=min(sh,7.*h/k+.12); if(sh<.0||q.y>1700.) break; k+=clamp(h*.7,12.,240.); } sh=clamp(sh,0.,1.); }
    float cl=smoothstep(.34,.60,fbm(p.xz*.00075+4.3)); 
    vec3 sc=mix(vec3(3.1,2.85,2.45),vec3(3.0,1.35,.55),dusk), am=mix(vec3(.42,.56,.78),vec3(.20,.21,.32),dusk);
    c=m*(sc*dif*sh*mix(.35,1.,cl)+am*(.45+.55*n.y)+sc*.10*max(dot(n,normalize(vec3(-sun.x,0,-sun.z))),0.));
    c=pow(c/(c+.62)*1.32,vec3(.4545));
    float fog=1.-exp(-pow(t/11500.,1.25)); float low=exp(-max(p.y-120.,0.)/170.)*smoothstep(1300.,4800.,t)*.85*smoothstep(.25,.75,fbm(p.xz*.0006+9.));
    vec3 hz=mix(vec3(.66,.79,.92),mix(vec3(.34,.35,.50),vec3(.95,.58,.36),pow(max(dot(d,sun),0.),5.)),dusk);
    c=mix(c,hz,clamp(fog+low*(1.-fog),0.,.93));
  } else c=sky(d,sun);
  acc+=c; }
  vec3 c=acc/3.; vec2 q=gl_FragCoord.xy/size; c*=.90+.10*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.22);
  c=mix(c,c*c*(3.-2.*c),.30); c+=(hash(gl_FragCoord.xy*.37)-.5)*.016;
  color=vec4(c,1);
}`

/** A torre da estação, desenhada sobre uma crista. Coordenadas em fração da imagem. */
function mast(g, W, H, dusk) {
  const [x, y, h] = [W * Number(process.env.MX ?? 0.845), H * Number(process.env.MY ?? 0.36), H * 0.085]
  g.strokeStyle = dusk ? '#241f2a' : '#59636b'
  g.lineWidth = W / 1500
  const half = (k) => (h * 0.075) * (1 - k * 0.86)
  g.beginPath()
  for (const s of [-1, 1]) { g.moveTo(x + s * half(0), y); g.lineTo(x + s * half(1), y - h) }
  for (let i = 0; i < 9; i++) { const [a, b] = [i / 9, (i + 1) / 9]; const s = i % 2 ? 1 : -1; g.moveTo(x + s * half(a), y - a * h); g.lineTo(x - s * half(b), y - b * h) }
  g.moveTo(x, y - h); g.lineTo(x, y - h * 1.16)
  g.stroke()
  g.fillStyle = dusk ? '#2a2530' : '#d5dadd'; g.fillRect(x - h * 0.42, y - h * 0.1, h * 0.27, h * 0.11)
  g.fillStyle = dusk ? '#1c1923' : '#7d4a3c'; g.fillRect(x - h * 0.44, y - h * 0.135, h * 0.31, h * 0.04)
  if (dusk) { g.fillStyle = '#ffce7a'; g.fillRect(x - h * 0.37, y - h * 0.07, h * 0.045, h * 0.04); g.fillRect(x - h * 0.26, y - h * 0.07, h * 0.045, h * 0.04) }
}

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('console', (m) => { console.log(m.text()) })
for (const [name, dusk] of [['serra-dia', 0], ['serra-noite', 1]]) {
  const data = await page.evaluate(async ({ fragment, W, H, dusk, mast, env }) => {
    globalThis.process = { env }
    const make = () => Object.assign(document.createElement('canvas'), { width: W, height: H })
    const canvas = make()
    const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true })
    const program = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position=vec4(p,0,1); }'], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      gl.attachShader(program, s)
    }
    gl.linkProgram(program); gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.uniform2f(gl.getUniformLocation(program, 'size'), W, H)
    gl.uniform1f(gl.getUniformLocation(program, 'dusk'), dusk)
    gl.enable(gl.SCISSOR_TEST)
    // Em blocos pequenos, para nenhum desenho travar a placa de vídeo.
    const step = 96
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { gl.scissor(x, y, step, step); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish() }
    const flat = make(); const g = flat.getContext('2d'); g.drawImage(canvas, 0, 0)
    eval(`(${mast})`)(g, W, H, dusk)
    return flat.toDataURL('image/webp', 0.8).split(',')[1]
  }, { fragment, W, H, dusk, mast: mast.toString(), env: { MX: process.env.MX, MY: process.env.MY } })
  writeFileSync(`${out}/${name}.webp`, Buffer.from(data, 'base64'))
  console.log(name, Math.round(data.length * 0.75 / 1024), 'KB')
}
await browser.close()
