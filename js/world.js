'use strict';
/* Спецучастки: генерация трассы, рельефа, окружения, погоды */
(function () {
  const R = window.R;
  const D2R = Math.PI / 180;

  R.STAGES = [
    { id: 'lakes', name: 'Тысяча озёр', biome: 'forest', surf: 'gravel', time: 'day', weather: 'clear', len: 3400, twist: .35, hills: 16, jumps: 5, hw: 3.7, seed: 101, desc: 'Быстрый гравий, трамплины и озёра между соснами' },
    { id: 'taiga', name: 'Глухая тайга', biome: 'taiga', surf: 'gravel', time: 'overcast', weather: 'clear', len: 3000, twist: .62, hills: 12, jumps: 2, hw: 3.4, seed: 202, desc: 'Узкая техничная дорога в плотном ельнике' },
    { id: 'autumn', name: 'Золотая осень', biome: 'autumn', surf: 'gravel', time: 'evening', weather: 'clear', len: 3200, twist: .5, hills: 14, jumps: 3, hw: 3.6, seed: 303, desc: 'Берёзы, низкое солнце и рыхлый гравий' },
    { id: 'ice', name: 'Ледяной хребет', biome: 'winter', surf: 'snow', time: 'day', weather: 'clear', len: 3300, twist: .45, hills: 18, jumps: 2, hw: 3.8, seed: 404, desc: 'Укатанный снег и сугробы-отбойники' },
    { id: 'polar', name: 'Полярная ночь', biome: 'winter', surf: 'snow', time: 'night', weather: 'snow', len: 2800, twist: .5, hills: 12, jumps: 1, hw: 3.8, seed: 505, desc: 'Ночь, снегопад и свет люстры' },
    { id: 'dunes', name: 'Золотые барханы', biome: 'desert', surf: 'sand', time: 'day', weather: 'clear', len: 3800, twist: .3, hills: 9, jumps: 3, hw: 5, seed: 606, desc: 'Широкая песчаная трасса среди дюн' },
    { id: 'canyon', name: 'Красный каньон', biome: 'canyon', surf: 'canyon', time: 'sunset', weather: 'clear', len: 3200, twist: .5, hills: 14, jumps: 2, hw: 4, seed: 707, desc: 'Твёрдый грунт между столовыми горами на закате' },
    { id: 'serp', name: 'Горный серпантин', biome: 'mountain', surf: 'asphalt', time: 'day', weather: 'clear', len: 3200, twist: .8, hills: 34, jumps: 0, hw: 3.9, hairpins: .22, seed: 808, desc: 'Асфальт, шпильки и отбойники над морем' },
    { id: 'rain', name: 'Туманный дол', biome: 'wet', surf: 'mud', time: 'overcast', weather: 'rain', len: 3000, twist: .55, hills: 14, jumps: 2, hw: 3.5, seed: 909, desc: 'Дождь, туман и скользкая грязь' },
    { id: 'safari', name: 'Сафари', biome: 'savanna', surf: 'dirt', time: 'golden', weather: 'clear', len: 3600, twist: .35, hills: 10, jumps: 3, hw: 4.4, seed: 1010, desc: 'Красная земля саванны и акации' }
  ];
  R.stageById = id => R.STAGES.find(s => s.id === id) || R.STAGES[0];

  R.SURF = {
    asphalt: { mu: 1.05, B: 12, C: 1.65, rr: .013, name: 'Асфальт', fx: 'smoke' },
    wet: { mu: .76, B: 11, C: 1.6, rr: .015, name: 'Мокрый асфальт', fx: 'spray' },
    gravel: { mu: .85, B: 8, C: 1.4, rr: .024, name: 'Гравий', fx: 'dust' },
    canyon: { mu: .84, B: 8.5, C: 1.42, rr: .022, name: 'Твёрдый грунт', fx: 'dust' },
    dirt: { mu: .8, B: 8.5, C: 1.42, rr: .024, name: 'Грунт', fx: 'dust' },
    mud: { mu: .64, B: 7, C: 1.35, rr: .04, name: 'Грязь', fx: 'mud' },
    snow: { mu: .6, B: 7, C: 1.33, rr: .03, name: 'Снег', fx: 'snow' },
    sand: { mu: .7, B: 6.5, C: 1.3, rr: .055, name: 'Песок', fx: 'dust' },
    grass: { mu: .55, B: 6.5, C: 1.3, rr: .07, fx: 'dust' },
    offsnow: { mu: .42, B: 6, C: 1.3, rr: .11, fx: 'snow' },
    offsand: { mu: .55, B: 6, C: 1.25, rr: .12, fx: 'dust' },
    verge: { mu: .66, B: 7, C: 1.35, rr: .04, fx: 'dust' }
  };

  const BIOMES = {
    forest: { ground: ['#4d6a33', '#3a5728', '#6b7f3d'], verge: '#8c7b5b', rock: '#77756d', tex: 'grass', off: 'grass', mix: [['pine', .5], ['spruce', .3], ['birch', .2]], dens: 1, rocks: .25, bush: .2, water: true, dust: '#a8916f', mount: '#3f5848', hay: true },
    taiga: { ground: ['#3b5527', '#2f4a22', '#4d5f30'], verge: '#7d6e52', rock: '#6c6b66', tex: 'grass', off: 'grass', mix: [['spruce', .7], ['pine', .25], ['birch', .05]], dens: 1.45, rocks: .2, bush: .25, water: false, dust: '#9a8466', mount: '#34483c', hay: true },
    autumn: { ground: ['#7b6d34', '#8a5e2b', '#6a6a33'], verge: '#94805e', rock: '#7c7468', tex: 'grass', off: 'grass', mix: [['birchA', .4], ['maple', .3], ['pine', .3]], dens: 1.1, rocks: .2, bush: .25, water: true, dust: '#a8916f', mount: '#6a5b44', hay: true },
    winter: { ground: ['#eef2f7', '#e1e8f0', '#f8fafc'], verge: '#e6ecf2', rock: '#8a8f96', tex: 'snow', off: 'offsnow', mix: [['snowpine', .65], ['snowspruce', .35]], dens: .85, rocks: .1, bush: 0, water: false, dust: '#f4f7fb', mount: '#c9d4e0', bank: true, poles: true },
    desert: { ground: ['#d9b179', '#cfa368', '#e4c28c'], verge: '#d2ab74', rock: '#a88a66', tex: 'sand', off: 'offsand', mix: [['drybush', 1]], dens: .16, rocks: .5, bush: 0, water: false, dust: '#d9b780', mount: '#c99d6a', dunes: true, fz: 22, poles: true },
    canyon: { ground: ['#b5643c', '#c47a4c', '#9e5332'], verge: '#c08560', rock: '#9c4f30', tex: 'rock', off: 'verge', mix: [['drybush', 1]], dens: .2, rocks: .6, bush: 0, water: false, dust: '#c98d66', mount: '#a5583a', mesa: true },
    mountain: { ground: ['#6c8746', '#86955a', '#5c7a3e'], verge: '#8f8a7c', rock: '#8b8881', tex: 'grass', off: 'grass', mix: [['cypress', .4], ['pine', .35], ['bushT', .25]], dens: .55, rocks: .4, bush: .2, water: true, dust: '#b5aa96', mount: '#6d7d74', rails: true, fz: 11 },
    wet: { ground: ['#3d5a2d', '#4a6634', '#344d27'], verge: '#5a4a38', rock: '#5d5c58', tex: 'grass', off: 'grass', mix: [['spruce', .5], ['birch', .2], ['bushT', .3]], dens: 1.2, rocks: .2, bush: .3, water: true, dust: '#4e3d2c', mount: '#40504a', hay: true },
    savanna: { ground: ['#c8a75a', '#b8954a', '#a4884a'], verge: '#b06840', rock: '#8e6a50', tex: 'grass', off: 'grass', mix: [['acacia', .55], ['bushT', .45]], dens: .22, rocks: .3, bush: 0, water: false, dust: '#b8683e', mount: '#9a7a5a' }
  };

  const TIMES = {
    day: { sun: [.45, .75, .35], sunC: '#fff2dc', sunI: 2.2, hemi: ['#cfe2ff', '#5d5240'], hemiI: .35, top: '#2a68c0', hor: '#cfe1f0', bot: '#8a9aa8', fog: '#c4d5e4', clouds: .5, cloudC: '#ffffff', env: 1 },
    overcast: { sun: [.3, .9, .2], sunC: '#e9edf1', sunI: .9, hemi: ['#c9d0d6', '#4a4a42'], hemiI: .55, top: '#7d8a97', hor: '#bfc6cc', bot: '#8d949a', fog: '#b4bcc3', clouds: 1, cloudC: '#a9b1b9', env: .9 },
    evening: { sun: [-.7, .22, .4], sunC: '#ffbf80', sunI: 2.1, hemi: ['#b9c7e6', '#5a4030'], hemiI: .3, top: '#355a9a', hor: '#f3bd8a', bot: '#7a6a5e', fog: '#d6b392', clouds: .55, cloudC: '#ffd6b0', env: .9 },
    sunset: { sun: [.75, .13, -.3], sunC: '#ff9a55', sunI: 2.0, hemi: ['#b0a6d0', '#5a3524'], hemiI: .3, top: '#2f3f78', hor: '#ff9c66', bot: '#6a4a40', fog: '#c88a6a', clouds: .45, cloudC: '#ffb28a', env: .9 },
    golden: { sun: [-.6, .3, -.5], sunC: '#ffd08a', sunI: 2.2, hemi: ['#cfd9ee', '#5d4632'], hemiI: .32, top: '#4a7cc0', hor: '#f2d09c', bot: '#8a7a64', fog: '#dcc39c', clouds: .35, cloudC: '#fff0d8', env: 1 },
    night: { sun: [.3, .55, -.45], sunC: '#9fb6e0', sunI: .22, hemi: ['#2a3a5a', '#0a0a10'], hemiI: .18, top: '#02050d', hor: '#0b1424', bot: '#05070c', fog: '#070b14', clouds: 0, stars: 1, env: .25 }
  };

  /* ---------- Генерация линии трассы ---------- */
  R.genPath = function (st) {
    const ds = 2;
    for (let attempt = 0; attempt < 80; attempt++) {
      const rnd = R.rng(st.seed * 7919 + attempt * 104729);
      const els = [{ t: 'S', len: 70 }];
      let total = 70, h = 0, dirPrev = 0;
      const phase = rnd() * 6.28;
      while (total < st.len + 140) {
        const sl = rnd() < .28 ? 6 + rnd() * 18 : 18 + rnd() * 140 * (1.25 - st.twist);
        els.push({ t: 'S', len: sl }); total += sl;
        let r, ang;
        if (st.hairpins && rnd() < st.hairpins) { r = 12 + rnd() * 4; ang = (148 + rnd() * 22) * D2R; }
        else {
          const u = Math.pow(rnd(), 1 + st.twist * 2.2);
          r = 17 + u * 250;
          ang = (18 + rnd() * 100) * D2R; ang = Math.min(ang, 270 / r); ang = Math.max(ang, 14 * D2R);
        }
        const target = Math.sin(total / 1300 + phase) * 1.1;
        let dir = (h > target ? -1 : 1);
        if (rnd() < .3) dir = -dir;
        if (Math.abs(h + dir * ang - target) > 1.9) dir = -dir;
        els.push({ t: 'A', r, ang, dir }); total += r * ang; h += dir * ang;
        if (rnd() < .22) { // составной поворот
          const r2 = Math.max(15, r * (.5 + rnd() * 1.1)), a2 = Math.min(70 * D2R, 200 / r2) * (.4 + rnd() * .6);
          const d2 = rnd() < .5 ? dir : -dir;
          if (d2 !== dir) { els.push({ t: 'S', len: 4 + rnd() * 14 }); }
          els.push({ t: 'A', r: r2, ang: a2, dir: d2 }); total += r2 * a2; h += d2 * a2;
        }
        dirPrev = dir;
      }
      // дискретизация кривизны
      const ks = [];
      els.forEach(e => {
        const L = e.t === 'S' ? e.len : e.r * e.ang, n = Math.max(1, Math.round(L / ds)), k = e.t === 'S' ? 0 : e.dir / e.r;
        for (let i = 0; i < n; i++) ks.push(k);
      });
      const n = ks.length;
      let k1 = Float32Array.from(ks);
      for (let pass = 0; pass < 2; pass++) {
        const k2 = new Float32Array(n);
        for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = -4; j <= 4; j++) { const q = i + j; if (q >= 0 && q < n) { s += k1[q]; c++; } } k2[i] = s / c; }
        k1 = k2;
      }
      const x = new Float32Array(n), z = new Float32Array(n), hd = new Float32Array(n);
      let px = 0, pz = 0, ph = 0;
      for (let i = 0; i < n; i++) { x[i] = px; z[i] = pz; hd[i] = ph; ph += k1[i] * ds; px += Math.cos(ph) * ds; pz += Math.sin(ph) * ds; }
      // проверка самопересечений
      const minSep = st.hw * 2 + (st.hairpins ? 9 : 15), cell = 30, hash = new Map();
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        const cx = Math.floor(x[i] / cell), cz = Math.floor(z[i] / cell);
        for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) {
          const l = hash.get((cx + a) + ',' + (cz + b)); if (!l) continue;
          for (const j of l) if (i - j > 45) { const dx = x[i] - x[j], dz = z[i] - z[j]; if (dx * dx + dz * dz < minSep * minSep) { ok = false; break; } }
        }
        const key = cx + ',' + cz; if (!hash.has(key)) hash.set(key, []); hash.get(key).push(i);
      }
      if (!ok && attempt < 79) continue;
      return { n, ds, x, z, hd, k: k1, len: (n - 1) * ds };
    }
  };

  /* ---------- Геометрия деревьев и камней ---------- */
  function treeGeo(type, low) {
    const s = low ? 5 : 7, C = R.C, P = [];
    const cyl = (r0, r1, h, y, c, seg) => P.push({ geo: new THREE.CylinderGeometry(r0, r1, h, seg || s), m: R.mat(0, y, 0), c: C(c) });
    const cone = (r, h, y, c, j) => P.push({ geo: new THREE.ConeGeometry(r, h, s), m: R.mat(0, y, 0, 0, j || 0, 0), c: C(c), jit: .12 });
    const blob = (r, x, y, z, sx, sy, sz, c) => P.push({ geo: new THREE.IcosahedronGeometry(r, low ? 0 : 1), m: R.mat(x, y, z, 0, 0, 0, sx, sy, sz), c: C(c), jit: .15 });
    switch (type) {
      case 'pine': cyl(.16, .28, 5, 2.5, '#5a4232'); cone(2.3, 4.2, 4.6, '#2d4a2a'); cone(1.8, 3.6, 6.6, '#33532e', .4); cone(1.2, 3, 8.4, '#3b5c33', .8); break;
      case 'spruce': cyl(.15, .25, 3, 1.5, '#4a3628'); cone(2.5, 3.6, 3.2, '#1f3a26'); cone(2.0, 3.2, 5, '#234129', .4); cone(1.5, 2.8, 6.7, '#284730', .8); cone(.9, 2.4, 8.2, '#2c4c33', 1.2); break;
      case 'snowpine': cyl(.16, .26, 3, 1.5, '#4a3628'); cone(2.4, 3.4, 3.2, '#284232'); cone(2.2, 1.6, 4.3, '#eef3f8', .3); cone(1.9, 3, 5.4, '#2a4634', .5); cone(1.6, 1.4, 6.4, '#f4f7fa', .8); cone(1.2, 2.6, 7.4, '#2c4a36', 1); cone(.9, 1.4, 8.4, '#f8fafc', 1.3); break;
      case 'snowspruce': cyl(.15, .24, 2.5, 1.25, '#4a3628'); cone(2.0, 4, 3.5, '#e9eff5'); cone(1.5, 3.4, 5.6, '#203a2a', .6); cone(1.3, 1.4, 6.6, '#f4f7fa', .9); cone(.8, 2.2, 7.8, '#eef3f8', 1.2); break;
      case 'birch': cyl(.1, .17, 7, 3.5, '#e9e4d8'); blob(1.6, 0, 6.6, 0, 1, 1.4, 1, '#6e9a3c'); blob(1.1, .7, 5.2, .3, 1, 1.2, 1, '#7ba646'); break;
      case 'birchA': cyl(.1, .17, 7, 3.5, '#e9e4d8'); blob(1.6, 0, 6.6, 0, 1, 1.4, 1, '#e3a526'); blob(1.1, .7, 5.2, .3, 1, 1.2, 1, '#f0bf3a'); break;
      case 'maple': cyl(.16, .26, 4, 2, '#4d3a2c'); blob(2, 0, 5.4, 0, 1.2, 1, 1.2, '#cf5f26'); blob(1.5, 1.2, 4.6, .5, 1, 1, 1, '#b8432a'); blob(1.4, -1, 4.8, -.6, 1, 1, 1, '#e08a2c'); break;
      case 'cypress': cyl(.15, .2, 1.6, .8, '#4a3a2c'); blob(1, 0, 4.6, 0, .95, 3.6, .95, '#2d4a2b'); break;
      case 'acacia': P.push({ geo: new THREE.CylinderGeometry(.12, .2, 4.6, s), m: R.mat(.3, 2.2, 0, 0, 0, -.12), c: C('#5a4636') }); P.push({ geo: new THREE.CylinderGeometry(3.4, 2.6, .9, s + 2), m: R.mat(.7, 4.8, 0), c: C('#6f7d38'), jit: .15 }); P.push({ geo: new THREE.CylinderGeometry(2.2, 2, .6, s + 2), m: R.mat(.2, 5.4, .3), c: C('#7c8a40'), jit: .15 }); break;
      case 'bushT': blob(1, 0, .6, 0, 1.3, .85, 1.2, '#4d6a2e'); blob(.8, .7, .5, .3, 1, .8, 1, '#5a7834'); break;
      case 'drybush': blob(.8, 0, .4, 0, 1.3, .6, 1.2, '#8c7a50'); blob(.5, .5, .35, .2, 1, .7, 1, '#9a8658'); break;
    }
    return R.merge(P);
  }
  function rockGeo(seed, col) {
    const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position, rnd = R.rng(seed);
    const map = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3);
      if (!map.has(k)) map.set(k, .75 + rnd() * .5);
      const f = map.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * .7, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return R.merge([{ geo: g, c: R.C(col), jit: .12 }]);
  }

  /* ---------- Сборка мира ---------- */
  R.buildWorld = async function (st, Q, renderer, progress) {
    const tick = async (p, msg) => { progress(p, msg); await new Promise(r => setTimeout(r, 0)); };
    const B = BIOMES[st.biome], T = TIMES[st.time], hw = st.hw, fz = B.fz || 14;
    const noise = new R.Noise(st.seed * 31 + 7), rnd = R.rng(st.seed * 13 + 5);
    await tick(.05, 'Прокладываем трассу');
    const P = R.genPath(st), n = P.n, ds = P.ds;

    // естественный рельеф
    const A = st.hills;
    const Hn = (x, z) => {
      let h = noise.fbm(x / 430, z / 430, 4) * A * 2.2 + noise.fbm(x / 110 + 50, z / 110, 3) * A * .28;
      if (B.dunes) h += Math.pow(Math.max(0, noise.ridge(x / 95 + 9, z / 150, 3)), 2.2) * 12 - 3;
      if (st.biome === 'mountain') h += noise.ridge(x / 260, z / 260, 4) * A * .9;
      return h;
    };
    // профиль высоты дороги
    let hr = new Float32Array(n);
    for (let i = 0; i < n; i++) hr[i] = Hn(P.x[i], P.z[i]);
    for (let pass = 0; pass < 3; pass++) {
      const h2 = new Float32Array(n), w = 14;
      for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let j = -w; j <= w; j++) { const q = i + j; if (q >= 0 && q < n) { s += hr[q]; c++; } } h2[i] = s / c; }
      hr = h2;
    }
    const gmax = (st.biome === 'mountain' ? .1 : .085) * ds;
    for (let i = 1; i < n; i++) hr[i] = R.clamp(hr[i], hr[i - 1] - gmax, hr[i - 1] + gmax);
    for (let i = n - 2; i >= 0; i--) hr[i] = R.clamp(hr[i], hr[i + 1] - gmax, hr[i + 1] + gmax);
    // трамплины
    const crests = [];
    const startS = 40, finishS = P.len - 70;
    let lastJ = 0;
    const cand = [];
    for (let i = 60; i < n - 80; i += 3) {
      let mk = 0; for (let j = -30; j <= 30; j++) mk = Math.max(mk, Math.abs(P.k[i + j] || 0));
      if (mk < 1 / 500) cand.push(i);
    }
    for (let t = 0; t < 400 && crests.length < st.jumps && cand.length; t++) {
      const i = cand[(rnd() * cand.length) | 0];
      if (crests.some(c => Math.abs(c.i - i) < 150)) continue;
      const Aj = 1.0 + rnd() * .9, wj = 12 + rnd() * 5;
      for (let j = -40; j <= 40; j++) { const q = i + j; if (q > 0 && q < n) hr[q] += Aj * Math.exp(-Math.pow(j * ds / wj, 2)); }
      crests.push({ i, s: i * ds, type: 'jump' });
    }
    for (let i = 20; i < n - 20; i++) {
      const c = (hr[i + 10] - 2 * hr[i] + hr[i - 10]) / Math.pow(10 * ds, 2);
      if (c < -.0032 && !crests.some(q => Math.abs(q.i - i) < 40)) {
        let best = i; for (let j = i; j < Math.min(n - 10, i + 20); j++) if (hr[j] > hr[best]) best = j;
        crests.push({ i: best, s: best * ds, type: 'crest' }); i += 40;
      }
    }
    crests.sort((a, b) => a.s - b.s);

    await tick(.15, 'Формируем рельеф');
    // сетка рельефа
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    for (let i = 0; i < n; i++) { mnx = Math.min(mnx, P.x[i]); mxx = Math.max(mxx, P.x[i]); mnz = Math.min(mnz, P.z[i]); mxz = Math.max(mxz, P.z[i]); }
    const margin = Q.margin, cs = Q.cell;
    mnx -= margin; mnz -= margin; mxx += margin; mxz += margin;
    const nx = Math.ceil((mxx - mnx) / cs) + 1, nz = Math.ceil((mxz - mnz) / cs) + 1, NV = nx * nz;
    const H = new Float32Array(NV), Dd = new Float32Array(NV).fill(1e4), S = new Float32Array(NV).fill(-1);
    const RR = hw + fz + 6;
    for (let i = 0; i < n - 1; i++) {
      const ax = P.x[i], az = P.z[i], bx = P.x[i + 1], bz = P.z[i + 1], ex = bx - ax, ez = bz - az, ee = ex * ex + ez * ez;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - RR - mnx) / cs)), i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + RR - mnx) / cs));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - RR - mnz) / cs)), j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + RR - mnz) / cs));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) {
        const px = mnx + ii * cs, pz = mnz + j * cs;
        let t = ((px - ax) * ex + (pz - az) * ez) / ee; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = px - ax - ex * t, dz = pz - az - ez * t, d = Math.sqrt(dx * dx + dz * dz), v = j * nx + ii;
        if (d < Dd[v]) { Dd[v] = d; S[v] = i + t; }
      }
    }
    const hrAt = s => { const i = Math.max(0, Math.min(n - 2, Math.floor(s))), t = s - i; return hr[i] + (hr[i + 1] - hr[i]) * t; };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v = j * nx + i, x = mnx + i * cs, z = mnz + j * cs;
      let h = Hn(x, z);
      if (S[v] >= 0) {
        const d = Dd[v], r = hrAt(S[v]), w = R.sstep(hw + 1.3, hw + fz, d);
        h = r + (h - r) * w;
        if (B.bank) h += 1.1 * Math.exp(-Math.pow((d - (hw + 3.6)) / 1.9, 2));
      }
      H[v] = h;
    }
    if (st.time === 'night' || st.weather !== 'clear') await tick(.3, 'Меняем погоду');
    let minHr = 1e9; for (let i = 0; i < n; i++) minHr = Math.min(minHr, hr[i]);
    const wl = B.water ? minHr - 2.2 : -1e9;

    // ---------- запросы к земле ----------
    const offS = R.SURF[B.off], roadS = R.SURF[st.weather === 'rain' && st.surf === 'asphalt' ? 'wet' : st.surf], vergeS = R.SURF.verge;
    const ground = (x, z, out) => {
      let gx = (x - mnx) / cs, gz = (z - mnz) / cs;
      gx = gx < 0 ? 0 : gx > nx - 1.001 ? nx - 1.001 : gx; gz = gz < 0 ? 0 : gz > nz - 1.001 ? nz - 1.001 : gz;
      const i = gx | 0, j = gz | 0, fx = gx - i, fzz = gz - j, v = j * nx + i;
      const h00 = H[v], h10 = H[v + 1], h01 = H[v + nx], h11 = H[v + nx + 1];
      let h = (h00 * (1 - fx) + h10 * fx) * (1 - fzz) + (h01 * (1 - fx) + h11 * fx) * fzz;
      const d = (Dd[v] * (1 - fx) + Dd[v + 1] * fx) * (1 - fzz) + (Dd[v + nx] * (1 - fx) + Dd[v + nx + 1] * fx) * fzz;
      let dx = ((h10 - h00) * (1 - fzz) + (h11 - h01) * fzz) / cs, dz = ((h01 - h00) * (1 - fx) + (h11 - h10) * fx) / cs;
      out.surf = d < hw + .2 ? roadS : d < hw + 1.6 ? vergeS : offS; out.road = d < hw + .2; out.d = d;
      if (d < hw + .5) {
        let s = S[v]; if (s < 0) s = 0;
        // уточнение по ближайшему отрезку
        const si = Math.max(0, Math.min(n - 2, Math.round(s)));
        let best = 1e9, bs = s;
        for (let k = Math.max(0, si - 2); k <= Math.min(n - 2, si + 2); k++) {
          const ax = P.x[k], az = P.z[k], ex = P.x[k + 1] - ax, ez = P.z[k + 1] - az;
          let t = ((x - ax) * ex + (z - az) * ez) / (ds * ds); t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = x - ax - ex * t, qz = z - az - ez * t, dd = qx * qx + qz * qz;
          if (dd < best) { best = dd; bs = k + t; }
        }
        const rh = hrAt(bs) + .08, w = R.sstep(hw, hw + .5, Math.sqrt(best));
        h = rh + (h - rh) * w;
        const k = Math.min(n - 2, bs | 0), g = (hr[k + 1] - hr[k]) / ds, hd = P.hd[k];
        dx = dx * w + g * Math.cos(hd) * (1 - w); dz = dz * w + g * Math.sin(hd) * (1 - w);
      }
      const inv = 1 / Math.sqrt(dx * dx + 1 + dz * dz);
      out.h = h; out.nx = -dx * inv; out.ny = inv; out.nz = -dz * inv;
      out.water = h < wl;
      return out;
    };
    const locate = (x, z, hint) => {
      let i0 = hint == null ? 0 : Math.max(0, hint - 20), i1 = hint == null ? n - 2 : Math.min(n - 2, hint + 45);
      let best = 1e12, bi = 0, bt = 0;
      const scan = (a, b) => {
        for (let k = a; k <= b; k++) {
          const ax = P.x[k], az = P.z[k], ex = P.x[k + 1] - ax, ez = P.z[k + 1] - az;
          let t = ((x - ax) * ex + (z - az) * ez) / (ds * ds); t = t < 0 ? 0 : t > 1 ? 1 : t;
          const qx = x - ax - ex * t, qz = z - az - ez * t, dd = qx * qx + qz * qz;
          if (dd < best) { best = dd; bi = k; bt = t; }
        }
      };
      scan(i0, i1);
      if (best > 900 && hint != null) scan(0, n - 2);
      const k = bi, hd = P.hd[k], rx = -Math.sin(hd), rz = Math.cos(hd);
      const lat = (x - P.x[k]) * rx + (z - P.z[k]) * rz;
      return { i: k, s: (k + bt) * ds, dist: Math.sqrt(best), lat };
    };

    // ---------- сцена ----------
    const scene = new THREE.Scene();
    const fogFar = (st.weather === 'rain' ? 300 : st.weather === 'snow' ? 330 : st.time === 'night' ? 320 : Q.far);
    scene.fog = new THREE.Fog(R.C(T.fog).getHex(), st.weather === 'clear' && st.time !== 'night' ? 80 : 25, fogFar);
    const fogC = R.C(T.fog);
    scene.fog.color.copy(fogC);
    const sunDir = new THREE.Vector3().fromArray(T.sun).normalize();
    const sky = R.makeSky({ top: T.top, horizon: T.hor, bottom: T.bot, sunDir, sunColor: T.sunC, stars: T.stars, clouds: T.clouds, cloudColor: T.cloudC });
    sky.scale.setScalar(fogFar * .92);
    // карта окружения из неба
    const envScene = new THREE.Scene(); const sky2 = sky.clone(); sky2.scale.setScalar(50); envScene.add(sky2);
    const gplane = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: R.C(B.ground[0]).multiplyScalar(T.env * .6) }));
    gplane.position.y = -2; envScene.add(gplane);
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(envScene, .02).texture; pm.dispose();
    scene.environment = env;
    scene.add(sky);

    const hemi = new THREE.HemisphereLight(R.C(T.hemi[0]), R.C(T.hemi[1]), T.hemiI); scene.add(hemi);
    const sun = new THREE.DirectionalLight(R.C(T.sunC), T.sunI);
    sun.position.copy(sunDir).multiplyScalar(100); scene.add(sun); scene.add(sun.target);
    if (Q.shadows) {
      sun.castShadow = true; sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
      const c = sun.shadow.camera; c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.near = 1; c.far = 260;
      sun.shadow.bias = -.0005; sun.shadow.normalBias = .03;
    }

    await tick(.38, 'Красим землю');
    // ---------- меш рельефа ----------
    {
      const pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), uv = new Float32Array(NV * 2);
      const c0 = R.C(B.ground[0]), c1 = R.C(B.ground[1]), c2 = R.C(B.ground[2]), cv = R.C(B.verge), cr = R.C(B.rock), cb = R.C(st.biome === 'winter' ? '#cfd8e0' : '#a89a78'), tmp = new THREE.Color();
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const v = j * nx + i, x = mnx + i * cs, z = mnz + j * cs, h = H[v];
        pos[v * 3] = x; pos[v * 3 + 1] = h; pos[v * 3 + 2] = z; uv[v * 2] = x / 9; uv[v * 2 + 1] = z / 9;
        const a = noise.fbm(x / 70, z / 70, 3) * .5 + .5, b = noise.fbm(x / 23 + 40, z / 23, 2) * .5 + .5;
        tmp.copy(c0).lerp(c1, R.sstep(.3, .7, a)).lerp(c2, R.sstep(.55, .8, b) * .7);
        const hx = H[v + (i < nx - 1 ? 1 : -1)] - h, hz = H[v + (j < nz - 1 ? nx : -nx)] - h, slope = Math.sqrt(hx * hx + hz * hz) / cs;
        tmp.lerp(cr, R.sstep(.55, 1.1, slope) * (st.biome === 'winter' ? .7 : .85));
        tmp.lerp(cv, R.sstep(hw + 4.5, hw + .6, Dd[v]) * .85);
        if (B.water) tmp.lerp(cb, R.sstep(wl + 1.2, wl + .1, h));
        col[v * 3] = tmp.r; col[v * 3 + 1] = tmp.g; col[v * 3 + 2] = tmp.b;
      }
      const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let o = 0;
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: R.groundTexture(B.tex, st.seed), roughness: .96, metalness: 0, envMapIntensity: T.env * .8 }));
      m.receiveShadow = true; scene.add(m);
      // подложка до горизонта
      const skirt = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: c0.clone().lerp(c1, .5), roughness: 1 }));
      skirt.position.set((mnx + mxx) / 2, minHr - 6, (mnz + mxz) / 2); scene.add(skirt);
    }
    if (B.water) {
      const wm = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: R.C(st.biome === 'mountain' ? '#1d5a78' : '#28485a'), roughness: .06, metalness: .7, envMapIntensity: 1.2, transparent: true, opacity: .9 }));
      wm.position.set((mnx + mxx) / 2, wl, (mnz + mxz) / 2); scene.add(wm);
    }

    await tick(.5, 'Укладываем покрытие');
    // ---------- дорога ----------
    {
      const offs = [-hw - .45, -hw, -hw * .5, 0, hw * .5, hw, hw + .45], us = [0, 0, .25, .5, .75, 1, 1], K = offs.length;
      const pos = new Float32Array(n * K * 3), uv = new Float32Array(n * K * 2), tmp = {};
      for (let i = 0; i < n; i++) {
        const hd = P.hd[i], rx = -Math.sin(hd), rz = Math.cos(hd);
        for (let k = 0; k < K; k++) {
          const o = offs[k], x = P.x[i] + rx * o, z = P.z[i] + rz * o, q = (i * K + k);
          let y;
          if (Math.abs(o) <= hw + .01) y = hr[i] + .08 + (k === 3 ? .03 : 0);
          else { ground(x, z, tmp); y = Math.min(tmp.h, hr[i] + .05) + .01; }
          pos[q * 3] = x; pos[q * 3 + 1] = y; pos[q * 3 + 2] = z;
          uv[q * 2] = us[k]; uv[q * 2 + 1] = i * ds / 16;
        }
      }
      const idx = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + 1, c = a + K, d = c + 1; idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const surfKey = st.weather === 'rain' && st.surf === 'asphalt' ? 'wet' : st.surf;
      const rough = { asphalt: .78, wet: .25, snow: .5, mud: .45, sand: .95 }[surfKey] || .93;
      const mat = new THREE.MeshStandardMaterial({ map: R.roadTexture(surfKey, st.seed), roughness: st.weather === 'rain' ? Math.min(rough, .4) : rough, metalness: st.weather === 'rain' ? .15 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: T.env });
      const road = new THREE.Mesh(g, mat); road.receiveShadow = true; scene.add(road);
    }

    // ---------- стенограмма ----------
    const track = { n, ds, x: P.x, z: P.z, hd: P.hd, k: P.k, hr, len: P.len, hw, startS, finishS, crests };
    track.splits = [startS + (finishS - startS) / 3, startS + (finishS - startS) * 2 / 3];
    const notes = R.makeNotes(track, rnd);

    await tick(.62, 'Сажаем лес');
    // ---------- растительность и препятствия ----------
    const obst = new Map(), OC = 12;
    const addOb = (x, z, r, kind) => { const k = Math.floor(x / OC) + ',' + Math.floor(z / OC); if (!obst.has(k)) obst.set(k, []); obst.get(k).push({ x, z, r, kind }); };
    const tmpG = {};
    const chunk = 220, buckets = new Map();
    const place = (type, x, z, s, ry, y) => {
      const key = type + '|' + Math.floor(x / chunk) + ',' + Math.floor(z / chunk);
      if (!buckets.has(key)) buckets.set(key, { type, list: [] });
      buckets.get(key).list.push([x, y, z, s, ry]);
    };
    const pickType = () => { let u = rnd(); for (const [t, w] of B.mix) { if ((u -= w) <= 0) return t; } return B.mix[0][0]; };
    const nTrees = Math.round(B.dens * (P.len / 1000) * 1000 * Q.trees);
    for (let t = 0; t < nTrees * 1.6 && t < 60000; t++) {
      const i = (rnd() * n) | 0, side = rnd() < .5 ? -1 : 1, d = hw + 4.5 + Math.pow(rnd(), 1.6) * 170;
      const hd = P.hd[i], x = P.x[i] - Math.sin(hd) * d * side + (rnd() - .5) * 8, z = P.z[i] + Math.cos(hd) * d * side + (rnd() - .5) * 8;
      if (noise.n2(x / 90 + 7, z / 90) < -.18 + (B.dens > 1 ? -.15 : 0)) continue;
      ground(x, z, tmpG);
      if (tmpG.d < hw + 4 || tmpG.water || tmpG.h < wl + .4) continue;
      if (tmpG.ny < .72 && st.biome !== 'mountain') continue;
      const type = pickType(), s = (.75 + rnd() * .6) * (type === 'drybush' || type === 'bushT' ? .9 : 1);
      place(type, x, z, s, rnd() * 6.28, tmpG.h - .15);
      if (tmpG.d < hw + 30 && !/bush/.test(type)) addOb(x, z, .35 * s, 'tree');
    }
    // кусты у обочин
    if (B.bush) for (let t = 0; t < n * B.bush * Q.trees * .7; t++) {
      const i = (rnd() * n) | 0, side = rnd() < .5 ? -1 : 1, d = hw + 2.5 + rnd() * 6, hd = P.hd[i];
      const x = P.x[i] - Math.sin(hd) * d * side, z = P.z[i] + Math.cos(hd) * d * side;
      ground(x, z, tmpG); if (tmpG.d < hw + 2.2 || tmpG.water) continue;
      place(st.biome === 'desert' || st.biome === 'canyon' ? 'drybush' : 'bushT', x, z, .5 + rnd() * .5, rnd() * 6.28, tmpG.h - .1);
    }
    // камни
    const rockList = [];
    const nRocks = Math.round(B.rocks * (P.len / 1000) * 120 * Q.trees);
    for (let t = 0; t < nRocks * 2 && rockList.length < nRocks; t++) {
      const i = (rnd() * n) | 0, side = rnd() < .5 ? -1 : 1, d = hw + 3 + Math.pow(rnd(), 2) * 80, hd = P.hd[i];
      const x = P.x[i] - Math.sin(hd) * d * side, z = P.z[i] + Math.cos(hd) * d * side;
      ground(x, z, tmpG); if (tmpG.d < hw + 2.6 || tmpG.water) continue;
      const s = .5 + Math.pow(rnd(), 2) * 2.2; rockList.push([x, tmpG.h - s * .2, z, s, rnd() * 6.28]);
      if (tmpG.d < hw + 25) addOb(x, z, s * .8, 'rock');
    }
    // «не резать»: камни на внутренней стороне поворотов
    notes.forEach(nt => {
      if (!nt.cut) return;
      const i = Math.round((nt.s + nt.s1) / 2 / ds), hd = P.hd[i], side = nt.dir; // внутренняя сторона
      for (let k = -1; k <= 1; k++) {
        const ii = Math.min(n - 1, Math.max(0, i + k * 4)), h2 = P.hd[ii], d = hw + 1.4 + rnd() * .6;
        const x = P.x[ii] - Math.sin(h2) * d * side, z = P.z[ii] + Math.cos(h2) * d * side;
        ground(x, z, tmpG); const s = .7 + rnd() * .5;
        rockList.push([x, tmpG.h - .2, z, s, rnd() * 6.28]); addOb(x, z, s * .8, 'rock');
      }
    });

    await tick(.74, 'Расставляем зрителей');
    // ---------- материалы и инстансы ----------
    const vegMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, flatShading: true, envMapIntensity: T.env * .7 });
    const geos = {};
    buckets.forEach(b => {
      if (!geos[b.type]) geos[b.type] = treeGeo(b.type, Q.low);
      const g = geos[b.type].clone();
      const im = new THREE.InstancedMesh(g, vegMat, b.list.length);
      let cx = 0, cz = 0; b.list.forEach(p => { cx += p[0]; cz += p[2]; }); cx /= b.list.length; cz /= b.list.length;
      let rad = 0;
      b.list.forEach((p, k) => { im.setMatrixAt(k, R.mat(p[0], p[1], p[2], 0, p[4], 0, p[3])); rad = Math.max(rad, Math.hypot(p[0] - cx, p[2] - cz)); });
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, b.list[0][1] + 5, cz), rad + 20);
      im.castShadow = Q.shadows && Q.treeShadows; im.receiveShadow = false;
      scene.add(im);
    });
    if (rockList.length) {
      const rg = rockGeo(st.seed, B.rock), im = new THREE.InstancedMesh(rg, vegMat, rockList.length);
      rockList.forEach((p, k) => im.setMatrixAt(k, R.mat(p[0], p[1], p[2], 0, p[4], 0, p[3])));
      im.frustumCulled = false; im.castShadow = Q.shadows; scene.add(im);
    }
    // столовые горы каньона
    if (B.mesa) {
      const parts = [];
      for (let t = 0; t < 40; t++) {
        const i = (rnd() * n) | 0, side = rnd() < .5 ? -1 : 1, d = 70 + rnd() * 200, hd = P.hd[i];
        const x = P.x[i] - Math.sin(hd) * d * side, z = P.z[i] + Math.cos(hd) * d * side;
        ground(x, z, tmpG); if (tmpG.d < 50) continue;
        const r = 14 + rnd() * 26, h = 25 + rnd() * 55, y = tmpG.h - 3;
        parts.push({ geo: new THREE.CylinderGeometry(r * .82, r, h * .6, 7), m: R.mat(x, y + h * .3, z, 0, rnd() * 6, 0), c: R.C('#a5532f'), jit: .12 });
        parts.push({ geo: new THREE.CylinderGeometry(r * .7, r * .8, h * .4, 7), m: R.mat(x, y + h * .8, z, 0, rnd() * 6, 0), c: R.C('#c26a3c'), jit: .12 });
        parts.push({ geo: new THREE.CylinderGeometry(r * .72, r * .7, 1.5, 7), m: R.mat(x, y + h + .5, z), c: R.C('#d58e5a') });
      }
      if (parts.length) { const m = new THREE.Mesh(R.merge(parts), vegMat); m.castShadow = Q.shadows; scene.add(m); }
    }

    // зрители у шпилек и трамплинов
    const crowd = [];
    const spots = notes.filter(nt => (nt.grade != null && nt.grade <= 2) || nt.type === 'jump');
    spots.forEach(nt => {
      const i = Math.round((nt.type === 'jump' ? nt.s : (nt.s + nt.s1) / 2) / ds), hd = P.hd[Math.min(n - 1, i)];
      const side = nt.dir ? -nt.dir : (rnd() < .5 ? 1 : -1), cnt = 6 + (rnd() * 10 | 0);
      for (let k = 0; k < cnt; k++) {
        const ii = Math.min(n - 1, Math.max(0, i + ((rnd() - .5) * 14 | 0))), h2 = P.hd[ii], d = hw + 9 + rnd() * 5;
        const x = P.x[ii] - Math.sin(h2) * d * side, z = P.z[ii] + Math.cos(h2) * d * side;
        ground(x, z, tmpG); if (tmpG.d < hw + 7 || tmpG.water) continue;
        crowd.push([x, tmpG.h, z, Math.atan2(P.x[i] - x, P.z[i] - z)]);
      }
    });
    if (crowd.length) {
      const body = R.merge([
        { geo: new THREE.BoxGeometry(.5, .7, .3), m: R.mat(0, 1.15, 0), c: new THREE.Color(1, 1, 1) },
        { geo: new THREE.BoxGeometry(.42, .8, .26), m: R.mat(0, .4, 0), c: R.C('#3a3f4a') }
      ]);
      const head = R.merge([{ geo: new THREE.SphereGeometry(.14, 8, 6), m: R.mat(0, 1.66, 0), c: R.C('#e0b394') }, { geo: new THREE.SphereGeometry(.15, 8, 4, 0, 6.3, 0, 1.4), m: R.mat(0, 1.7, 0), c: R.C('#2a2420') }]);
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
      const ib = new THREE.InstancedMesh(body, mat, crowd.length), ih = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), crowd.length);
      const jackets = ['#d0202f', '#f2c400', '#1e4fa8', '#ff7a1a', '#2a9d5a', '#f4f4f2', '#16181c', '#7a3fb0'];
      crowd.forEach((p, k) => { const m = R.mat(p[0], p[1], p[2], 0, p[3] + (rnd() - .5) * .6, 0, .9 + rnd() * .2); ib.setMatrixAt(k, m); ih.setMatrixAt(k, m); ib.setColorAt(k, R.C(jackets[(rnd() * jackets.length) | 0])); });
      ib.frustumCulled = ih.frustumCulled = false; scene.add(ib, ih);
    }

    // таблички-шевроны перед крутыми поворотами
    const chevTex = dir => {
      const c = R.makeCanvas(256, 128), x = c.getContext('2d'); x.fillStyle = '#c8161d'; x.fillRect(0, 0, 256, 128);
      x.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { const ox = 40 + k * 70; x.beginPath(); if (dir > 0) { x.moveTo(ox, 20); x.lineTo(ox + 34, 64); x.lineTo(ox, 108); x.lineTo(ox + 22, 108); x.lineTo(ox + 56, 64); x.lineTo(ox + 22, 20); } else { x.moveTo(ox + 56, 20); x.lineTo(ox + 22, 64); x.lineTo(ox + 56, 108); x.lineTo(ox + 34, 108); x.lineTo(ox, 64); x.lineTo(ox + 34, 20); } x.fill(); }
      x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 122);
      return R.canvasTex(c, false);
    };
    const chevM = { '1': new THREE.MeshStandardMaterial({ map: chevTex(1), roughness: .5, emissive: R.C('#330000'), side: THREE.DoubleSide }), '-1': new THREE.MeshStandardMaterial({ map: chevTex(-1), roughness: .5, emissive: R.C('#330000'), side: THREE.DoubleSide }) };
    const postM = new THREE.MeshStandardMaterial({ color: R.C('#444'), roughness: .8 });
    const boardG = new THREE.PlaneGeometry(1.6, .8), postG = new THREE.CylinderGeometry(.04, .04, 1.4, 6);
    notes.forEach(nt => {
      if (nt.grade == null || nt.grade > 2) return;
      const i0 = Math.round(nt.s / ds);
      for (let k = 0; k < 3; k++) {
        const i = Math.min(n - 1, i0 + 4 + k * 4), hd = P.hd[i], side = -nt.dir, d = hw + 2.6;
        const x = P.x[i] - Math.sin(hd) * d * side, z = P.z[i] + Math.cos(hd) * d * side;
        ground(x, z, tmpG);
        const g = new THREE.Group(); g.position.set(x, tmpG.h, z);
        const b = new THREE.Mesh(boardG, chevM[nt.dir]); b.position.y = 1.5; g.add(b);
        const p = new THREE.Mesh(postG, postM); p.position.y = .7; g.add(p);
        g.rotation.y = -hd - Math.PI / 2; scene.add(g);
      }
    });

    // снежные вешки
    if (B.poles) {
      const cnt = Math.floor(n / 12) * 2, pg = R.merge([{ geo: new THREE.CylinderGeometry(.03, .03, 1.7, 5), m: R.mat(0, .85, 0), c: R.C('#ff5a1a') }, { geo: new THREE.CylinderGeometry(.031, .031, .3, 5), m: R.mat(0, 1.55, 0), c: R.C('#111') }]);
      const im = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: R.C('#200800') }), cnt);
      let k = 0;
      for (let i = 6; i < n && k < cnt - 1; i += 12) [-1, 1].forEach(sd => { const hd = P.hd[i], d = hw + 1.3, x = P.x[i] - Math.sin(hd) * d * sd, z = P.z[i] + Math.cos(hd) * d * sd; ground(x, z, tmpG); im.setMatrixAt(k++, R.mat(x, tmpG.h - .2, z)); });
      im.count = k; im.frustumCulled = false; scene.add(im);
    }
    // отбойники на серпантине
    if (B.rails) {
      const rail = [], posts = [];
      for (let i = 4; i < n - 2; i += 2) [-1, 1].forEach(sd => {
        const hd = P.hd[i], d = hw + 1.1, x = P.x[i] - Math.sin(hd) * d * sd, z = P.z[i] + Math.cos(hd) * d * sd;
        const dx = P.x[i] - Math.sin(hd) * (hw + 6) * sd, dz = P.z[i] + Math.cos(hd) * (hw + 6) * sd;
        if (Hn(dx, dz) > hr[i] - 2.5) return;
        rail.push([x, hr[i] + .55, z, -hd]); if (i % 4 === 0) posts.push([x, hr[i], z]);
        addOb(x, z, .45, 'rail');
      });
      if (rail.length) {
        const rm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, .32, .08), new THREE.MeshStandardMaterial({ color: R.C('#b9bdc2'), metalness: .8, roughness: .35 }), rail.length);
        rail.forEach((p, k) => rm.setMatrixAt(k, R.mat(p[0], p[1], p[2], 0, p[3], 0)));
        const pm2 = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .8, .1), new THREE.MeshStandardMaterial({ color: R.C('#6d7176'), roughness: .6 }), posts.length);
        posts.forEach((p, k) => pm2.setMatrixAt(k, R.mat(p[0], p[1] + .4, p[2])));
        rm.frustumCulled = pm2.frustumCulled = false; rm.castShadow = Q.shadows; scene.add(rm, pm2);
      }
    }
    // тюки сена у шпилек
    if (B.hay) {
      const hay = [];
      notes.forEach(nt => {
        if (nt.grade == null || nt.grade > 2) return;
        const i0 = Math.round((nt.s + nt.s1) / 2 / ds);
        for (let k = -2; k <= 2; k++) { const i = Math.min(n - 1, Math.max(0, i0 + k * 2)), hd = P.hd[i], sd = -nt.dir, d = hw + 1.3, x = P.x[i] - Math.sin(hd) * d * sd, z = P.z[i] + Math.cos(hd) * d * sd; ground(x, z, tmpG); hay.push([x, tmpG.h + .55, z, -hd]); addOb(x, z, .7, 'hay'); }
      });
      if (hay.length) {
        const hm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.6, .6, 1.3, 12).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: R.C('#d8c27a'), roughness: 1 }), hay.length);
        hay.forEach((p, k) => hm.setMatrixAt(k, R.mat(p[0], p[1], p[2], 0, p[3], 0)));
        hm.frustumCulled = false; hm.castShadow = Q.shadows; scene.add(hm);
      }
    }

    // старт и финиш
    const arch = (s, label, color) => {
      const i = Math.round(s / ds), hd = P.hd[i], g = new THREE.Group();
      g.position.set(P.x[i], hr[i], P.z[i]); g.rotation.y = -hd;
      const pm3 = new THREE.MeshStandardMaterial({ color: R.C('#1d1f23'), roughness: .6 });
      [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.BoxGeometry(.35, 5.2, .35), pm3); p.position.set(0, 2.6, sd * (hw + 1.2)); g.add(p); addOb(P.x[i] - Math.sin(hd) * (hw + 1.2) * sd, P.z[i] + Math.cos(hd) * (hw + 1.2) * sd, .35, 'post'); });
      const c = R.makeCanvas(1024, 128), x = c.getContext('2d');
      x.fillStyle = color; x.fillRect(0, 0, 1024, 128);
      if (label === 'ФИНИШ') for (let a = 0; a < 32; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#fff' : '#111'; x.fillRect(a * 32, b * 32, 32, 32); }
      x.fillStyle = label === 'ФИНИШ' ? 'rgba(0,0,0,.75)' : 'rgba(0,0,0,0)'; x.fillRect(260, 14, 504, 100);
      x.font = 'italic 800 92px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(label, 512, 66);
      const tm = new THREE.MeshStandardMaterial({ map: R.canvasTex(c), roughness: .5 });
      const ban = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.2, hw * 2 + 2.8), [tm, tm, pm3, pm3, pm3, pm3]);
      ban.position.y = 5; g.add(ban);
      const line = new THREE.Mesh(new THREE.PlaneGeometry(.6, hw * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: label === 'ФИНИШ' ? R.C('#fff') : R.C('#f2f2f2'), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      line.position.y = .1; g.add(line);
      scene.add(g);
    };
    arch(startS, 'СТАРТ', '#c8161d'); arch(finishS, 'ФИНИШ', '#111');

    await tick(.86, 'Поднимаем горы');
    // ---------- дальние горы (следуют за камерой) ----------
    const far = new THREE.Group();
    {
      const parts = [], mc = R.C(B.mount), fc = fogC.clone(), rr = fogFar * .82;
      for (let ring = 0; ring < 2; ring++) {
        const cnt = 28, rad = rr * (ring ? .98 : .86), tint = mc.clone().lerp(fc, ring ? .6 : .35);
        for (let k = 0; k < cnt; k++) {
          const a = k / cnt * 6.283 + rnd() * .2, r = rad * (.95 + rnd() * .1);
          const big = st.biome === 'mountain' || st.biome === 'winter' ? 1.6 : st.biome === 'desert' ? .45 : st.biome === 'canyon' ? .9 : 1;
          const hgt = (40 + rnd() * 110) * big * (fogFar / 700), wid = 90 + rnd() * 160;
          if (B.mesa && rnd() < .6) parts.push({ geo: new THREE.CylinderGeometry(wid * .4, wid * .5, hgt * .8, 6), m: R.mat(Math.cos(a) * r, hgt * .4, Math.sin(a) * r), c: tint });
          else parts.push({ geo: new THREE.ConeGeometry(wid, hgt, 7), m: R.mat(Math.cos(a) * r, hgt / 2, Math.sin(a) * r, 0, rnd() * 3, 0), c: tint, jit: .06 });
          if ((st.biome === 'mountain' || st.biome === 'winter') && hgt > 120) parts.push({ geo: new THREE.ConeGeometry(wid * .3, hgt * .3, 7), m: R.mat(Math.cos(a) * r, hgt * .85, Math.sin(a) * r), c: R.C('#f2f5f8').lerp(fc, .3) });
        }
      }
      const fm = new THREE.Mesh(R.merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
      fm.frustumCulled = false; fm.renderOrder = -5; far.add(fm);
      scene.add(far);
    }

    // ---------- погода ----------
    let precip = null;
    if (st.weather === 'rain' || st.weather === 'snow') {
      const snow = st.weather === 'snow', N = Math.round((snow ? 2600 : 3200) * Q.fx);
      const g = new THREE.BufferGeometry(), arr = new Float32Array(N * (snow ? 3 : 6));
      for (let k = 0; k < N; k++) {
        const x = (rnd() - .5) * 60, y = rnd() * 30, z = (rnd() - .5) * 60;
        if (snow) arr.set([x, y, z], k * 3); else arr.set([x, y, z, x + .05, y + .7, z], k * 6);
      }
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const obj = snow ? new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .14, map: R.dotTexture(), transparent: true, depthWrite: false, opacity: .9 }))
        : new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: R.C('#b8c6d4'), transparent: true, opacity: .32 }));
      obj.frustumCulled = false; scene.add(obj);
      precip = { obj, snow, N, arr, base: new THREE.Vector3() };
    }

    await tick(.95, 'Готово');
    const world = {
      st, B, T, scene, sky, far, sun, hemi, env, fogFar, track, notes, ground, locate, wl,
      dustColor: R.C(B.dust), surfRoad: roadS, night: st.time === 'night',
      bounds: { mnx, mxx, mnz, mxz },
      obstacles(x, z, r, cb) {
        const c0 = Math.floor((x - r - 3) / OC), c1 = Math.floor((x + r + 3) / OC), d0 = Math.floor((z - r - 3) / OC), d1 = Math.floor((z + r + 3) / OC);
        for (let a = c0; a <= c1; a++) for (let b = d0; b <= d1; b++) { const l = obst.get(a + ',' + b); if (l) for (const o of l) cb(o); }
      },
      update(dt, cam, carPos) {
        sky.position.copy(cam.position);
        far.position.set(cam.position.x, minHr - 25, cam.position.z);
        sun.position.copy(carPos).addScaledVector(sunDir, 120); sun.target.position.copy(carPos);
        if (precip) {
          const a = precip.arr, N = precip.N, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
          if (precip.snow) {
            const tt = performance.now() / 1000;
            for (let k = 0; k < N; k++) {
              let y = a[k * 3 + 1] - dt * 2.6; if (y < cy - 12) y += 30;
              let x = a[k * 3] + Math.sin(tt * .8 + k) * dt * .6, z = a[k * 3 + 2];
              if (x - cx > 30) x -= 60; if (x - cx < -30) x += 60; if (z - cz > 30) z -= 60; if (z - cz < -30) z += 60;
              a[k * 3] = x; a[k * 3 + 1] = y; a[k * 3 + 2] = z;
            }
          } else {
            for (let k = 0; k < N; k++) {
              const o = k * 6; let y = a[o + 1] - dt * 24; if (y < cy - 10) y += 30;
              let x = a[o], z = a[o + 2];
              if (x - cx > 30) x -= 60; if (x - cx < -30) x += 60; if (z - cz > 30) z -= 60; if (z - cz < -30) z += 60;
              if (y > cy + 20) y -= 30;
              a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = x + .03; a[o + 4] = y + .75; a[o + 5] = z;
            }
          }
          precip.obj.geometry.attributes.position.needsUpdate = true;
        }
      }
    };
    return world;
  };
})();
