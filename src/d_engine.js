/* ================= memory for the graphics chip ================= */
const N = 84000, R4 = new Float32Array(N * 4); for (let i = 0; i < R4.length; i++) R4[i] = Math.random();
const quad = gl.createVertexArray(), home = new Float32Array(N * 3), tint = new Float32Array(N * 3);
function vbo(data, use) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); return b; }
const start = new Float32Array(N * 9); for (let i = 0; i < N; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, r = Math.cbrt(Math.random()) * .9, q = Math.sqrt(1 - u * u); start.set([Math.cos(a) * q * r, u * r, Math.sin(a) * q * r, 0, 0, 0, .1, .1, .14], i * 9); }
const state = [vbo(start, gl.DYNAMIC_COPY), vbo(start, gl.DYNAMIC_COPY)], homeB = vbo(home, gl.DYNAMIC_DRAW), tintB = vbo(tint, gl.DYNAMIC_DRAW), randB = vbo(R4);
function vao(list) { const a = gl.createVertexArray(); gl.bindVertexArray(a); list.forEach(([b, i, n, stride, off]) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride || 0, off || 0); }); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null); return a; }
const simV = state.map(s => vao([[s, 0, 3, 36, 0], [s, 1, 3, 36, 12], [s, 2, 3, 36, 24], [homeB, 3, 3], [tintB, 4, 3], [randB, 5, 4]])), dotV = state.map(s => vao([[s, 0, 3, 36, 0], [s, 1, 3, 36, 12], [s, 2, 3, 36, 24], [randB, 3, 4]])), feed = gl.createTransformFeedback(); let now2 = 0;
const LN = 4096, wav = new Float32Array(LN * 3), wavB = vbo(wav, gl.DYNAMIC_DRAW), wavV = vao([[wavB, 0, 3]]);

let W = 2, H = 2, dpr = 1, cap = 1.75, rt = null, fl = null, flip = 0, ff = 0, fp = 0;
function tex(w, h) { w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); HF ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w, h }; }
function drop_(o) { if (o) Object.values(o).forEach(r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); }); }
function size() { dpr = Math.min(devicePixelRatio || 1, cap); const w = Math.max(2, Math.round(innerWidth * dpr)), h = Math.max(2, Math.round(innerHeight * dpr)); if (rt && w === W && h === H) return; W = cv.width = w; H = cv.height = h; drop_(rt); drop_(fl); const m = Math.min(W, H);
  rt = { s: tex(W, H), v: tex(W, H), w: tex(W / 2.2, H / 2.2), a: tex(W, H), b: tex(W, H), g: tex(W / 4, H / 4), k: tex(W / 4, H / 4), p: tex(W / 12, H / 12), q: tex(W / 12, H / 12) };
  gl.bindFramebuffer(gl.FRAMEBUFFER, rt.s.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, rt.v.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  const fw = 96 * W / m, fh = 96 * H / m; fl = { u: tex(fw, fh), w: tex(fw, fh), d: tex(fw, fh), p: tex(fw, fh), q: tex(fw, fh) }; }
addEventListener('resize', size); size();
const hist = { t: gl.createTexture() }; gl.bindTexture(gl.TEXTURE_2D, hist.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(64 * 128 * 4)); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, x);

/* ================= growing a creature ================= */
let eq = new Float32Array(8).fill(.5), eqT = eq.slice(), kind = 0, sym = 6, melt = 0, grip = 0, job = null;
function equations(key) { const r = rng(key + '='); for (let i = 0; i < 8; i++) eqT[i] = r(); kind = r() * 6 | 0; sym = [5, 6, 8, 10, 12][r() * 5 | 0]; }
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };
const pick_ = (key, part) => BODY[rng(key + '/' + (part || 0))() * BODY.length | 0], bodyOf = (key, part) => pick_(key, part)(rng(key + (part ? '#' + part : '')));
/* flat ones turn to face you instead of spinning all the way round */
const FLAT = ['eye', 'moth', 'tree', 'spiral', 'silk']; let face = 0, faceT = 0;
function grow(key, pal, part, body) { equations(key + (part || '')); melt = Math.max(melt, part ? .6 : 1); grip = 0; faceT = body ? 0 : FLAT.includes(pick_(key, part).name) ? 1 : 0; job = { i: 0, band: 14 + rng(key + '^')() * 18, pal, body: body || bodyOf(key, part), sw: rng(key)() * 3, own: !!body }; }
function work() { /* a slice at a time, so a new song never makes the picture hang */
  const t = performance.now(); do slice_(job && job.i ? 2000 : 9000); while (job && performance.now() - t < 5); }
function slice_(many) {
  if (!job) return; const a = job.i, b = Math.min(N, a + many), P = job.pal, own = [], cell = (x, y, z) => (clamp((x + 1.8) * 8.9 | 0, 0, 31) * 32 + clamp((y + 1.8) * 8.9 | 0, 0, 31)) * 32 + clamp((z + 1.8) * 8.9 | 0, 0, 31);
  for (let i = a; i < b; i++) { const p = job.body(i, N), j = i * 3; home[j] = p[0]; home[j + 1] = p[1]; home[j + 2] = p[2]; if (p[3]) own[i - a] = p[3]; }
  /* crowded places get dimmer and thin places get brighter, so no creature has a blown-out middle */
  if (!a) { const q = job.den = new Float32Array(32768); for (let j = 0; j < b * 3; j += 3) q[cell(home[j], home[j + 1], home[j + 2])]++; let s = 0; for (let i = 0; i < q.length; i++) { const n = q[i]; if (n) { q[i] = Math.pow(n, -.55); s += n * q[i]; } } s = b / s; for (let i = 0; i < q.length; i++) q[i] = q[i] ? clamp(q[i] * s, .18, 2.2) : 1.5; }
  for (let i = a; i < b; i++) { const j = i * 3, x0 = home[j], y0 = home[j + 1], z0 = home[j + 2], mine = own[i - a], pal = mine || P, d = Math.hypot(x0, y0, z0), x = clamp((mine ? Math.random() : d * .62 + Math.sin(y0 * 2.5 + job.sw) * .22) + (Math.random() - .5) * .28, 0, .999) * (pal.length - 1), c = pal[Math.floor(x)], e = pal[Math.min(pal.length - 1, Math.floor(x) + 1)], f = x % 1, lit = (mine ? 1 : .5 + .95 * Math.pow(.5 + .5 * Math.sin(d * job.band + y0 * 3), 3)) * job.den[cell(x0, y0, z0)]; for (let k = 0; k < 3; k++) tint[j + k] = (c[k] + (e[k] - c[k]) * f) * lit; }
  gl.bindBuffer(gl.ARRAY_BUFFER, homeB); gl.bufferSubData(gl.ARRAY_BUFFER, a * 12, home, a * 3, (b - a) * 3); gl.bindBuffer(gl.ARRAY_BUFFER, tintB); gl.bufferSubData(gl.ARRAY_BUFFER, a * 12, tint, a * 3, (b - a) * 3); gl.bindBuffer(gl.ARRAY_BUFFER, null); job.i = b; if (b >= N) job = null; }

/* ================= looks. each one is the same engine with the dials in different places ================= */
const BASE = { decay: .925, eqA: 1, flA: 1, drift: 0, vhs: 0, mosh: 0, blm: .75, sat: 1.25, chr: .0012, gain: 1, line: .3, size: 1, dist: 1, ly: 0, fold: 0, liq: 0, sand: 0, mag: 0, hills: 0, tun: 0, sharp: 0, tilt: .18, sway: .34, wor: 1, wn: 0, wh: 0, wm: 0, wv: 0, wa: 0, ws: 0, wg: 0, fast: 0, dimmer: 1, react: 1 };
const LOOKS = { neon: ['creature', { wn: 1 }], haze: ['tape', { decay: .915, eqA: 0, drift: 1, vhs: 1, blm: .6, sat: 1.1, line: .12, wh: 1, gain: .8 }], mosh: ['mosh', { eqA: .2, mosh: 1, blm: .5, sat: 1.12, line: .25, wm: 1, gain: .8, size: 1.1 }], void: ['void', { decay: .968, eqA: .5, blm: .6, sat: 1, line: .14, wv: 1 }],
  math: ['math', { decay: .955, blm: .65, sat: 1.45, chr: .0016, line: 1.5, fold: 1, wa: 1, dimmer: .62, gain: .5, size: 1.1 }], liquid: ['liquid', { decay: .978, eqA: .12, flA: 2.8, blm: .3, sat: 1.35, liq: 1, sharp: .16, line: .1, gain: .4, wor: .3, wv: .5, size: .9, react: 1.15 }], tunnel: ['tunnel', { decay: .8, eqA: .5, tun: 1, react: .6, size: .5, blm: .5, line: 0, gain: .8, sat: 1.4, dist: 1.1 }],
  sand: ['sand', { decay: .82, eqA: 0, flA: .3, sand: 1, tilt: 1.32, sway: .07, line: 0, ws: 1, blm: .8, gain: 1.5, sat: 1.35, dist: 1.14 }], hills: ['hills', { decay: .74, eqA: .1, flA: .6, hills: 1, react: .6, size: .5, ly: .72, line: 0, wh: 1, blm: .9, gain: .8, sat: 1.25 }], magnets: ['magnets', { decay: .962, eqA: .3, flA: .8, mag: 1, react: .45, line: 0, wg: 1, blm: .8, gain: .7, sat: 1.5, fast: 1, tilt: .1, dist: 1.42 }] };
const GARDEN = Object.assign({}, BASE, { decay: .9, eqA: .1, wg: .8, tilt: .55, sway: .1, react: .5, line: 0, dist: 1.05, gain: 1.15, blm: .7, sat: 1.3 });
/* left on auto, a song moves between a few looks that suit it, usually on a drop */
const SETS = { neon: ['neon', 'tunnel', 'magnets', 'liquid', 'hills'], haze: ['haze', 'hills', 'liquid'], mosh: ['mosh', 'tunnel', 'sand', 'magnets'], void: ['void', 'magnets', 'sand', 'liquid'], math: ['math', 'liquid', 'tunnel', 'sand'] };
const MOODS = { 'boards of canada': 'haze', 'death grips': 'mosh', 'jpegmafia': 'mosh' };
let pins = {}; try { pins = JSON.parse(store.get('pins') || '{}') || {}; } catch (e) {} for (const k in pins) if (!LOOKS[pins[k]]) delete pins[k];
let song = { key: 'hello', id: 'hello', who: '', pal: fromName('hello'), mood: 'neon' }, part = 0, partT = 0, sceneT = 0, turn = 0, inGarden = false, bg = [.02, .02, .03], bgT = bg.slice();
const dial = Object.assign({}, BASE), who = () => song.who.toLowerCase(), moodNow = () => MOODS[who()] || song.mood, lookNow = () => { if (pins[who()]) return pins[who()]; const s = SETS[moodNow()] || SETS.neon; return s[turn % s.length]; };
function chips() { const p = pins[who()]; $('looks').querySelectorAll('button').forEach(b => { const on = b.dataset.k === (p || 'auto'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (b.dataset.k === 'auto') b.textContent = p ? 'auto' : 'auto: ' + LOOKS[lookNow()][0]; }); }
for (const k of ['auto', ...Object.keys(LOOKS)]) { const b = document.createElement('button'); b.dataset.k = k; b.textContent = k === 'auto' ? 'auto' : LOOKS[k][0]; b.onclick = () => { if (inGarden) garden(false); if (k === 'auto') delete pins[who()]; else pins[who()] = k; store.set('pins', JSON.stringify(pins)); sceneT = 0; melt = Math.max(melt, .7); chips(); say(k === 'auto' ? 'it picks the looks again' : song.who ? LOOKS[k][0] + ', kept for ' + song.who : ''); }; $('looks').appendChild(b); }
function nextScene() { if (pins[who()] || inGarden) return; turn++; sceneT = 0; melt = Math.max(melt, .75); chips(); }
function setSong(s) { s.id = hash(s.key); song = s; part = partT = sceneT = turn = 0; camT = [0, 0, 3.2]; grow(s.id, s.pal); const d = toHsl(s.pal[0]); bgT = hsl(d[0], Math.min(.7, d[1]), .07); $('ttl').textContent = s.title; $('who').textContent = s.who; document.documentElement.style.setProperty('--hi', 'rgb(' + (h => hsl(h[0], h[1], Math.max(.72, h[2])))(toHsl(s.pal[1])).map(v => v * 255 | 0) + ')'); keep(s); if (inGarden) { inGarden = false; $('gard').classList.remove('on'); } chips(); wake(); }

/* ================= the garden: one small creature for every song you have played. it keeps a number and some colours, never the name ================= */
let plot = []; try { plot = JSON.parse(store.get('garden') || '[]') || []; } catch (e) {} if (!Array.isArray(plot)) plot = [];
function keep(s) { plot = plot.filter(x => x[0] !== s.id); plot.push([s.id, s.pal.map(c => c.map(v => +v.toFixed(2))), s.test ? 1 : 0]); plot = plot.slice(-60); store.set('garden', JSON.stringify(plot)); $('gard').textContent = 'garden: ' + plot.length; }
if (plot.length) $('gard').textContent = 'garden: ' + plot.length;
function garden(on) { inGarden = on; $('gard').classList.toggle('on', on); if (!on) { grow(song.id, song.pal, part); chips(); return; } const k = plot.length, s = Math.min(.6, 1.2 / Math.sqrt(k)), all = plot.map((x, i) => { const a = i * 2.39996, r = k > 1 ? Math.sqrt((i + .5) / k) * 1.5 : 0; return { b: bodyOf(x[0]), p: x[1], x: Math.cos(a) * r, y: Math.sin(i * 1.7) * .12, z: Math.sin(a) * r }; }); grow('garden', song.pal, 0, (i, n) => { const o = all[i % k], v = o.b(Math.floor(i / k), Math.ceil(n / k)); return [v[0] * s + o.x, v[1] * s + o.y, v[2] * s + o.z, o.p]; }); camT = [0, 0, 3.5]; }
$('gard').onclick = () => { if (!plot.length) { say('nothing planted yet. play a song first.'); return; } garden(!inGarden); say(inGarden ? 'every song you have played, growing. ' + plot.length + ' so far.' : ''); };

/* pretend songs, for seeing it without Spotify */
const DEMO = [['Low tide', 'test', 'neon', [[.25, .55, 1], [.85, .25, 1], [.2, .95, .9], [1, .4, .7]]], ['Home video', 'test', 'haze', [[.93, .62, .36], [.85, .42, .33], [.42, .62, .58], [.96, .83, .58]]], ['Static', 'test', 'mosh', [[1, .1, .2], [.2, .3, 1], [1, .15, .6], [.95, .95, 1]]], ['Dial tone', 'test', 'math', [[.1, .85, .75], [.95, .75, .15], [.9, .2, .55], [.3, .4, 1]]], ['White room', 'test', 'void', [[.72, .8, .9], [.45, .55, .68], [.95, .97, 1]]]]; let di = -1, lap = 0;
function demo() { di++; if (di && di % DEMO.length === 0) lap++; const d = DEMO[di % DEMO.length]; setSong({ test: 1, key: d[0] + (lap || ''), title: d[0], who: d[1] + ' ' + (di % DEMO.length + 1), mood: d[2], pal: d[3] }); $('art').style.display = 'none'; $('open').hidden = true; }
$('next').onclick = demo;
