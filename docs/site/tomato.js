// The tomato from the videos, alive on the page: cubes drawn with plain WebGL, no 3D library.
// makeTomato(canvas) gives back { act, set, hit, say, light, draw } or null when the browser can't draw it.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); };
const blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/* ---------- small matrices, column by column ---------- */
const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; return o; }
const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], size = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const turnX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, turnY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, turnZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function lookAt(eye, at) { const z = unit(eye.map((v, i) => v - at[i])), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]; }

/* ---------- what it is made of: 1 unit is 10 cubes ---------- */
const V = 0.1, RX = 11.1, RY = 8.9;
const inside = (x, y, z) => Math.abs(x / RX) ** 2.15 + Math.abs(y / RY) ** 2.15 + Math.abs(z / RX) ** 2.15 <= 1;
const cells = [];
for (let x = -12; x <= 12; x++) for (let y = -10; y <= 10; y++) for (let z = -12; z <= 12; z++) if (inside(x, y, z) && !(inside(x + 1, y, z) && inside(x - 1, y, z) && inside(x, y + 1, z) && inside(x, y - 1, z) && inside(x, y, z + 1) && inside(x, y, z - 1))) cells.push([x, y, z]);
const topOf = (x, z) => { for (let y = 10; y > -10; y--) if (inside(x, y, z)) return y; return 0; };
const RED = ['#F24B3D', '#EC4235', '#F4564A', '#D93A30'].map(rgb), GREEN = ['#93C97B', '#86BE70', '#A2D48A', '#74A963'].map(rgb), SHINE = [rgb('#FFF0E6'), rgb('#FFB09C'), rgb('#DDF3C6')];
const DARK = rgb('#3A0D12'), WHITE = [1, 1, 1], PUPIL = rgb('#1B0A10'), TONGUE = rgb('#FF7A7A'), LID = [GREEN[0], rgb('#E5453A')], CHEEK = [rgb('#C4DE9C'), rgb('#FF9C8C')];
const VINE = ['#3F8A45', '#469A4E'].map(rgb), PALM = rgb('#6CC46A'), FINGER = ['#64BC62', '#7ED37A'].map(rgb), LEAF = ['#4FB862', '#37964B'].map(rgb), STEM = ['#7A5433', '#8A6139'].map(rgb);
const crown = (() => {
  const seen = new Set(), out = [];
  for (let a = 0; a < 6; a++) {
    const an = a / 6 * Math.PI * 2 + 0.3, len = 8 + a % 2;
    for (let r = 1; r <= len; r++) { const w = r < 3 ? 1 : r < len - 2 ? 1.6 : 0.6; for (let s = -2; s <= 2; s++) if (Math.abs(s) <= w) { const x = Math.round(Math.cos(an) * r - Math.sin(an) * s), z = Math.round(Math.sin(an) * r + Math.cos(an) * s), k = x + ',' + z; if (seen.has(k)) continue; seen.add(k); out.push([x * V, (topOf(x, z) + (r === len ? 1.6 : 1)) * V, z * V, V, V, V, LEAF[hash(x, z) > 0.45 ? 0 : 1]]); } }
  }
  for (let i = 0; i < 6; i++) { const w = V * (i < 4 ? 2 : 2.6); out.push([i > 2 ? (i - 2) * 0.05 : 0, (9.6 + i) * V, 0, w, V, w, STEM[i % 2 ? 0 : 1]]); }
  return out;
})();

/* ---------- ways of standing ---------- */
const REST = { x: 0, y: 0, ry: 0, rz: 0, sq: 0, lid: 0, low: 0, brow: -0.2, browY: 0.25, px: 0, py: 0, smile: 0.75, joy: 0, lx: -1.28, ly: -0.6, lz: 0.45, rx: 1.28, ryy: -0.6, rzz: 0.45, lr: 0, rr: 0 };
const POSES = {
  calm: {},
  hello: { rx: 1.3, ryy: 0.95, rr: -0.35, smile: 1, joy: 0.62 },
  cheer: { lx: -1.25, ly: 1.2, rx: 1.25, ryy: 1.2, lr: 0.2, rr: -0.2, smile: 1, joy: 0.8, browY: 0.5 },
  fall: { lx: -1.15, ly: 1.05, rx: 1.15, ryy: 1.05, lr: 0.5, rr: -0.5, smile: -0.2, brow: -0.7, browY: 0.8 },
  show: { lx: -1.5, ly: 0.3, lz: 0.6, lr: 0.9, px: -0.9, py: -0.4, ry: -0.25, smile: 0.9 },
  showR: { rx: 1.5, ryy: 0.3, rzz: 0.6, rr: -0.9, px: 0.9, py: -0.4, ry: 0.25, smile: 0.9 },
  down: { py: -0.95, smile: 0.6, lx: -1.2, ly: -0.72, lz: 0.75, rx: 1.2, ryy: -0.72, rzz: 0.75, browY: 0.1 },
  stop: { rx: 0.95, ryy: 0.35, rzz: 1.9, brow: 0.75, browY: 0, smile: -0.35, lx: -1.2, ly: -0.4 },
  angry: { brow: 0.95, browY: -0.1, smile: -0.6, lx: -1.25, ly: -0.2, rx: 1.25, ryy: -0.2 },
  ask: { rx: 0.62, ryy: -0.52, rzz: 1.35, rr: 0.5, px: -0.6, py: 0.5, browY: 0.5, low: 0.18, smile: 0.1, rz: 0.06 },
  kind: { lx: -0.42, ly: -0.72, lz: 1.35, rx: 0.42, ryy: -0.72, rzz: 1.35, lr: -0.5, rr: 0.5, brow: -0.5, browY: 0.3, smile: 0.95 },
  sly: { lid: 0.3, low: 0.28, brow: 0.15, browY: 0.4, smile: 0.95, rz: -0.08 },
  sleepy: { lid: 0.94, brow: -0.4, browY: 0, smile: 0.3, rz: 0.12, sq: 0.06, lx: -1.15, ly: -0.8, rx: 1.15, ryy: -0.8 },
  look: { px: 1, py: 0.35, ry: 0.35, smile: 0.4, browY: 0.45 },
  lookL: { px: -1, py: 0.35, ry: -0.35, smile: 0.4, browY: 0.45 },
  call: { lx: -0.86, ly: -0.5, lz: 1.2, lr: -0.3, rx: 0.86, ryy: -0.5, rzz: 1.2, rr: 0.3, brow: 0.35, browY: 0.5, smile: -0.1 }
};
// How stiff each movement is, and how much it swings before it rests.
const STIFF = { sq: 420, px: 380, py: 380, lid: 420, low: 300 }, SOFT = { sq: 13, px: 34, py: 34, lid: 36, low: 28 };

/* ---------- light ---------- */
const LIGHTS = {
  day: { key: '#FFF0D8', k: 1.95, sky: '#DDEBEA', ground: '#33443F', a: 0.74, rim: '#CFE6EA', r: 0.5 },
  evening: { key: '#FFD9AE', k: 2.2, sky: '#EAD6D4', ground: '#4A4062', a: 0.86, rim: '#FFB48A', r: 0.7 },
  night: { key: '#E4E9FF', k: 1.75, sky: '#A9BAE6', ground: '#27304F', a: 0.8, rim: '#8FB2FF', r: 0.8 },
  dawn: { key: '#FFE2BC', k: 2.1, sky: '#EAD3CC', ground: '#4A3D58', a: 0.76, rim: '#FFC08C', r: 0.8 }
};

const VERT = `#version 300 es
in vec3 p,n;in vec4 a,b,c,t;uniform mat4 G,M,L;out vec3 N,C,W;out vec4 S;out float E;
void main(){vec4 l=vec4(p,1.),w=G*vec4(dot(a,l),dot(b,l),dot(c,l),1.);N=mat3(G)*vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));C=t.rgb;E=t.a;W=w.xyz;S=L*(w+vec4(normalize(N)*.035,0.));gl_Position=M*w;}`;
const FRAG = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 N,C,W;in vec4 S;in float E;uniform sampler2DShadow D;uniform vec3 K,Y,kc,sc,gc,rc;out vec4 F;
vec3 film(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
void main(){vec3 n=normalize(N),q=S.xyz*.5+.5,v=normalize(Y-W);float s=0.;for(int i=0;i<9;i++)s+=texture(D,vec3(q.xy+vec2(i%3-1,i/3-1)*.0022,q.z-.0016));s/=9.;
float d=max(dot(n,K),0.)*s,h=pow(max(dot(n,normalize(K+v)),0.),22.)*.16*s,r=pow(max(dot(n,normalize(vec3(.62,.25,-.55))),0.),1.5);
vec3 c=C*(mix(gc,sc,n.y*.5+.5)+kc*d+rc*r)+kc*h;c=film(c*1.28);c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));F=vec4(mix(c,pow(C,vec3(1./2.2)),E),1.);}`;
const DEPTH = `#version 300 es
in vec3 p;in vec4 a,b,c;uniform mat4 G,M;void main(){vec4 l=vec4(p,1.);gl_Position=M*G*vec4(dot(a,l),dot(b,l),dot(c,l),1.);}`;

export function makeTomato(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const NAMES = ['p', 'n', 'a', 'b', 'c', 't'];
  const program = (v, f) => {
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
    NAMES.forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    const u = {}; for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(pr, i).name; u[n] = gl.getUniformLocation(pr, n); }
    return { pr, u };
  };
  const paint = program(VERT, FRAG), shade = program(DEPTH, '#version 300 es\nprecision lowp float;void main(){}');
  if (!paint || !shade) return null;

  // One cube, used for everything.
  const cube = [];
  for (let axis = 0; axis < 3; axis++) for (const s of [-1, 1]) {
    const n = [0, 0, 0], u = [0, 0, 0], w = [0, 0, 0]; n[axis] = s; u[(axis + 1) % 3] = 0.5; w[(axis + 2) % 3] = 0.5 * s;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) cube.push(...[0, 1, 2].map(k => n[k] * 0.5 + u[k] * i + w[k] * j), ...n);
  }
  const buffer = (data, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); return b; };
  const cubeB = buffer(new Float32Array(cube));
  // A group of cubes that moves as one. Each has a place (three rows of a matrix) and a colour.
  const group = (max, dynamic) => {
    const place = new Float32Array(max * 12), tint = new Float32Array(max * 4), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cubeB); for (const [i, at] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, at); }
    const pb = buffer(place, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
    const tb = buffer(tint, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(5, 1); gl.bindVertexArray(null);
    const g = { n: 0, m: I(), vao,
      add(m, w, h, d, c, glow = 0) { const o = g.n * 12, k = g.n * 4; for (let r = 0; r < 3; r++) { place[o + r * 4] = m[r] * w; place[o + r * 4 + 1] = m[r + 4] * h; place[o + r * 4 + 2] = m[r + 8] * d; place[o + r * 4 + 3] = m[r + 12]; } tint[k] = c[0]; tint[k + 1] = c[1]; tint[k + 2] = c[2]; tint[k + 3] = glow; g.n++; },
      send(places = true) { if (places) { gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, place, 0, g.n * 12); } gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, tint, 0, g.n * 4); }, tint };
    return g;
  };
  const body = group(cells.length), top = group(crown.length), face = group(40, true), limbs = group(60, true), all = [body, top, face, limbs];
  cells.forEach(([x, y, z]) => body.add(move(x * V, y * V, z * V), V * 0.985, V * 0.985, V * 0.985, RED[0])); body.send();
  crown.forEach(([x, y, z, w, h, d, c]) => top.add(move(x, y, z), w * 0.985, h * 0.985, d * 0.985, c)); top.send();

  // From green to red, from the bottom up, like the one in the extension.
  let ripe = -1;
  function ripen(k) {
    k = Math.round(clamp(k) * 90) / 90; if (k === ripe) return; ripe = k;
    cells.forEach(([x, y, z], i) => {
      const h = hash(x, y, z), j = y < -5 ? 3 : Math.floor(h * 3), on = clamp((k * 1.25 - (y + 10) / 20 - h * 0.12) / 0.06), spot = Math.hypot(x + 5.6, y - 5.2, (z - 7) * 0.7);
      let c = blend(GREEN[j], RED[j], on); if (spot < 1.7) c = SHINE[0]; else if (spot < 3.4) c = blend(c, SHINE[on > 0.5 ? 1 : 2], 0.75);
      body.tint.set(c, i * 4);
    });
    body.send(false);
  }

  // The shadow it throws on itself.
  const S = 512, depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, S, S);
  for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const KEY = unit([-6, 11, 11]), sunView = mul([1 / 2.2, 0, 0, 0, 0, 1 / 2.2, 0, 0, 0, 0, -1 / 5, 0, 0, 0, -1, 1], lookAt(KEY.map(v => v * 5), [0, 0.1, 0]));
  // The picture is 4.13 wide and 3.1 high (4 to 3), and the feet stand 4% above its lower edge.
  const EYE = [0, 0.72, 9], near = 4, far = 16, view = mul([9 / 2.067, 0, 0, 0, 0, 9 / 1.55, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0], lookAt(EYE, [0, 0.36, 0]));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);

  /* ---------- moving ---------- */
  const now = { ...REST }, goal = { ...REST }, speed = Object.fromEntries(Object.keys(REST).map(k => [k, 0]));
  let light = { ...LIGHTS.day }, lamp = null, lampAt = 1, was = 0, blinkAt = 1.4, talkTo = 0, open = 0, eyeX = 0, eyeY = 0, seen = 0, still = false;
  const shades = l => ({ key: rgb(l.key).map(v => v * l.k), sky: rgb(l.sky).map(v => v * l.a), ground: rgb(l.ground).map(v => v * l.a), rim: rgb(l.rim).map(v => v * l.r) }); let lit = shades(light), from = lit;

  const api = {
    pose: '',
    act(name, more) { api.pose = name; Object.assign(goal, REST, POSES[name] || {}, more); if (still) Object.assign(now, goal); },
    set(more) { Object.assign(goal, more); if (still) Object.assign(now, more); },
    hit(k = 0.22) { if (!still) speed.sq += k * 26; },              // it lands, or you tap it
    say(seconds) { talkTo = was + seconds; },                        // its mouth moves for a while
    eyes(x, y) { eyeX = x; eyeY = y; seen = was; },                  // it looks at where you point
    ripe: ripen,
    light(name) { from = lit; light = LIGHTS[name] || LIGHTS.day; lamp = shades(light); lampAt = 0; },
    still(v) { still = v; },
    get busy() { return lampAt < 1 || Object.keys(goal).some(k => Math.abs(goal[k] - now[k]) > 0.004 || Math.abs(speed[k]) > 0.02); },
    draw(t) {
      const dt = Math.min(0.05, Math.max(0.001, t - was)); was = t;
      if (!still) for (let step = 0; step < 2; step++) for (const k in now) { const f = (goal[k] - now[k]) * (STIFF[k] || 190) - speed[k] * (SOFT[k] || 17); speed[k] += f * dt / 2; now[k] += speed[k] * dt / 2; }
      if (lampAt < 1) { lampAt = Math.min(1, lampAt + dt / 0.7); lit = { key: blend(from.key, lamp.key, lampAt), sky: blend(from.sky, lamp.sky, lampAt), ground: blend(from.ground, lamp.ground, lampAt), rim: blend(from.rim, lamp.rim, lampAt) }; }
      if (t > blinkAt + 0.17) blinkAt = t + 1.6 + hash(t, 3) * 3.2;
      const bl = still ? 0 : Math.max(0, 1 - Math.abs(t - blinkAt - 0.08) / 0.08), v0 = t < talkTo ? clamp(0.5 + 0.5 * Math.sin(t * 21) * Math.sin(t * 7.3 + 1) + 0.18 * Math.sin(t * 33)) : 0; open += (v0 - open) * (v0 > open ? 0.6 : 0.4);
      const r = now, wob = still ? 0 : 1, q = r.sq + Math.sin(t * 2.6) * 0.012 * wob, near_ = clamp(1 - (t - seen - 2.5) / 0.6) * (seen ? 1 : 0);
      const root = mul(move(r.x, r.y, 0), mul(turnY(r.ry + eyeX * 0.22 * near_), turnZ(r.rz + Math.sin(t * 1.7) * 0.012 * wob))), bodyM = mul(root, mul(move(0, -q * 0.85, 0), size(1 + q * 0.55, 1 - q, 1 + q * 0.55)));
      body.m = bodyM; face.m = bodyM; limbs.m = root; top.m = mul(bodyM, turnZ(-r.rz * 0.5 + Math.sin(t * 3.1) * 0.02 * wob - speed.x * 0.02));

      // the face
      face.n = 0; const red = clamp((ripe - 0.55) / 0.12), lidC = blend(LID[0], LID[1], red), cheekC = blend(CHEEK[0], CHEEK[1], clamp((ripe - 0.4) / 0.1)), px = mix(r.px, eyeX, near_), py = mix(r.py, eyeY, near_);
      for (const s of [-1, 1]) {
        const e = mul(move(s * 0.43, 0.12, 1.02), turnY(s * 0.16)), lid = clamp(Math.max(r.lid + (s > 0 ? 0 : r.low), bl)); face.add(e, 0.44, 0.56, 0.1, WHITE);
        const p = mul(e, move(px * 0.1, py * 0.11, 0.07)); face.add(p, 0.23, 0.33, 0.06, PUPIL); face.add(mul(p, move(-0.05, 0.09, 0.04)), 0.09, 0.09, 0.03, WHITE, 0.8);
        if (lid > 0.03) face.add(mul(e, move(0, 0.305 - lid * 0.298, 0.065)), 0.5, 0.595 * lid, 0.17, lidC);
        face.add(mul(e, mul(move(0, 0.4 + r.browY * 0.12 + (s > 0 ? r.low * 0.14 : 0) - lid * 0.16, 0.1), turnZ(s * r.brow * 0.42))), 0.52, 0.12, 0.16, DARK);
        face.add(mul(move(s * 0.74, -0.25, 0.93), turnY(s * 0.5)), 0.24, 0.12, 0.05, cheekC);
      }
      const wide = clamp(r.joy * 0.72 + open * (0.86 - r.joy * 0.5)), deep = wide * 0.5, lip = -0.31 - r.smile * 0.07;
      for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, op = deep * Math.sqrt(1 - u * u * 0.92); face.add(move((i - 4) * 0.1 * (1 - open * 0.16), lip + r.smile * 0.2 * u * u - op * 0.46, 1.08 - Math.abs(i - 4) * 0.012), 0.105, 0.1 + op, 0.12, DARK); }
      if (deep > 0.17) face.add(move(0, lip + 0.06 - deep * 0.96, 1.13), 0.36 + deep * 0.2, 0.1, 0.05, TONGUE);

      // arms like a vine, with a leaf for a hand
      limbs.n = 0;
      for (const s of [-1, 1]) {
        const L = s < 0, hx = L ? r.lx : r.rx, hy = L ? r.ly : r.ryy, hz = L ? r.lz : r.rzz, x0 = s * 1.02, y0 = -0.12 - q * 0.5, mx = (x0 + hx) / 2 + s * 0.42, my = Math.min(y0, hy) - 0.22;
        for (let i = 0; i < 17; i++) { const k = i / 16, u = 1 - k; limbs.add(move(u * u * x0 + 2 * u * k * mx + k * k * hx, u * u * y0 + 2 * u * k * my + k * k * hy, k * hz + (1 - k) * 0.3), 0.18, 0.18, 0.18, VINE[i % 2]); }
        const h = mul(move(hx, hy + 0.1, hz + 0.05), turnZ((L ? r.lr : r.rr) + Math.sin(t * 3 + s) * 0.03 * wob)); limbs.add(h, 0.4, 0.42, 0.2, PALM);
        for (let i = 0; i < 4; i++) limbs.add(mul(h, i ? move((i - 2) * 0.145, 0.32, 0) : mul(move(-s * 0.27, 0.02, 0), turnZ(s * 0.9))), 0.13, i ? 0.32 : 0.24, 0.17, FINGER[i % 2]);
        limbs.add(move(s * 0.42, -0.98, 0.18), 0.42, 0.18, 0.55, VINE[0]);
      }
      face.send(); limbs.send();

      const each = u => { for (const g of all) { gl.uniformMatrix4fv(u.G, false, g.m); gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, g.n); } };
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, S, S); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shade.pr); gl.uniformMatrix4fv(shade.u.M, false, sunView); each(shade.u);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(paint.pr);
      gl.uniformMatrix4fv(paint.u.M, false, view); gl.uniformMatrix4fv(paint.u.L, false, sunView); gl.uniform3fv(paint.u.K, KEY); gl.uniform3fv(paint.u.Y, EYE); gl.uniform3fv(paint.u.kc, lit.key); gl.uniform3fv(paint.u.sc, lit.sky); gl.uniform3fv(paint.u.gc, lit.ground); gl.uniform3fv(paint.u.rc, lit.rim); gl.uniform1i(paint.u.D, 0); gl.bindTexture(gl.TEXTURE_2D, depth);
      each(paint.u);
    }
  };
  ripen(0);
  return api;
}
