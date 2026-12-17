'use strict';
/* Автомобили: характеристики, процедурные модели, ливреи, салоны */
(function () {
  const R = window.R;

  /* Профили кузова сбоку: x — доля длины (−0.5 зад … 0.5 перед), y — доля высоты */
  const PROFILES = {
    hatch: {
      top: [[-.5, .14], [-.505, .45], [-.49, .6], [-.46, .645], [.17, .66], [.33, .6], [.46, .54], [.5, .47], [.505, .3], [.5, .14]],
      glass: [[-.468, .63], [-.41, .95], [-.37, .995], [-.03, 1], [.02, .97], [.19, .65]], roof: [-.39, -.01], bp: -.12, hl: [.49, .43], tl: [-.5, .52]
    },
    sedan: {
      top: [[-.5, .14], [-.505, .55], [-.48, .66], [-.33, .68], [-.27, .67], [.22, .655], [.36, .6], [.47, .54], [.505, .46], [.505, .28], [.49, .14]],
      glass: [[-.3, .665], [-.2, .97], [-.16, 1], [.06, 1], [.1, .97], [.24, .65]], roof: [-.18, .08], bp: -.05, hl: [.495, .44], tl: [-.5, .56]
    },
    coupe: {
      top: [[-.5, .14], [-.5, .62], [-.47, .67], [-.32, .68], [.16, .66], [.47, .6], [.505, .55], [.505, .27], [.48, .14]],
      glass: [[-.34, .67], [-.21, .975], [-.17, 1], [.01, 1], [.05, .975], [.18, .655]], roof: [-.19, .03], bp: -.07, hl: [.5, .46], tl: [-.5, .57]
    },
    boxy: {
      top: [[-.5, .14], [-.505, .62], [-.49, .66], [.16, .66], [.44, .6], [.505, .56], [.505, .28], [.49, .14]],
      glass: [[-.485, .65], [-.46, .975], [-.43, 1], [-.01, 1], [.03, .975], [.18, .655]], roof: [-.45, 0], bp: -.18, hl: [.5, .47], tl: [-.5, .55]
    },
    classic: {
      top: [[-.5, .14], [-.505, .6], [-.49, .64], [-.28, .645], [.24, .64], [.49, .6], [.505, .55], [.505, .28], [.49, .14]],
      glass: [[-.28, .64], [-.21, .975], [-.18, 1], [.1, 1], [.13, .975], [.25, .635]], roof: [-.19, .11], bp: -.04, hl: [.5, .47], tl: [-.5, .53]
    },
    h205: {
      top: [[-.5, .14], [-.505, .58], [-.49, .645], [.15, .66], [.45, .58], [.505, .52], [.505, .28], [.49, .14]],
      glass: [[-.475, .64], [-.44, .96], [-.4, 1], [-.03, 1], [.01, .97], [.17, .655]], roof: [-.42, -.01], bp: -.17, hl: [.5, .45], tl: [-.5, .52]
    },
    wedge: {
      top: [[-.5, .16], [-.505, .64], [-.47, .68], [-.22, .7], [.06, .7], [.32, .7], [.46, .6], [.505, .48], [.5, .16]],
      glass: [[-.24, .69], [-.17, .97], [-.1, 1], [-.02, .99], [.13, .69]], roof: [-.15, -.03], bp: null, hl: [.48, .52], tl: [-.5, .56]
    }
  };

  /* Каталог машин. Названия вымышленные, «прообраз» — реальная модель, на которую похож силуэт и окраска */
  R.CARS = [
    {
      id: 'gr1', name: 'Kazama GR-1', proto: 'Toyota GR Yaris Rally1', cls: 'Rally1', era: 'modern', shape: 'hatch',
      dims: { L: 4.1, W: 1.875, H: 1.43, wb: 2.63, sh: -.08, R: .335 },
      paint: { body: '#f1f1ee', sec: '#141518', acc: '#e3221b', rim: '#1d1d1f', flap: '#e3221b', roof: '#141518', wing: '#141518' },
      livery: 'rally1', wing: 'rally1', num: 69, suit: '#1b1c20',
      phys: { mass: 1260, hp: 380, rpmMax: 8000, gears: 6, vmax: 56, drive: 'AWD', front: .5, fw: .56, cgH: .46, steer: .56, brake: 1.25, grip: 1, cd: .85, cl: 1.2, freq: 1.75 }
    },
    {
      id: 'n20', name: 'Hanul N20 Rally1', proto: 'Hyundai i20 N Rally1', cls: 'Rally1', era: 'modern', shape: 'hatch',
      dims: { L: 4.1, W: 1.875, H: 1.44, wb: 2.6, sh: -.07, R: .335 },
      paint: { body: '#152440', sec: '#e8762b', acc: '#57b6ff', rim: '#f0f0f0', flap: '#e8762b', roof: '#152440', wing: '#152440' },
      livery: 'n20', wing: 'rally1', num: 11, suit: '#152440',
      phys: { mass: 1260, hp: 380, rpmMax: 8200, gears: 6, vmax: 56, drive: 'AWD', front: .5, fw: .56, cgH: .46, steer: .56, brake: 1.25, grip: 1, cd: .85, cl: 1.2, freq: 1.75 }
    },
    {
      id: 'puma', name: 'Falkon Cougar Rally1', proto: 'Ford Puma Rally1', cls: 'Rally1', era: 'modern', shape: 'hatch',
      dims: { L: 4.2, W: 1.875, H: 1.5, wb: 2.6, sh: -.05, R: .335 },
      paint: { body: '#f4f4f2', sec: '#1d4fb8', acc: '#2fd6a8', rim: '#f4f4f2', flap: '#1d4fb8', roof: '#1d4fb8', wing: '#1d4fb8' },
      livery: 'puma', wing: 'rally1', num: 16, suit: '#1d4fb8',
      phys: { mass: 1270, hp: 380, rpmMax: 7800, gears: 6, vmax: 55, drive: 'AWD', front: .5, fw: .57, cgH: .48, steer: .55, brake: 1.25, grip: 1, cd: .9, cl: 1.2, freq: 1.75 }
    },
    {
      id: 'fab', name: 'Bohema R5 Evo', proto: 'Škoda Fabia RS Rally2', cls: 'Rally2', era: 'modern', shape: 'hatch',
      dims: { L: 4.1, W: 1.82, H: 1.45, wb: 2.56, sh: -.08, R: .33 },
      paint: { body: '#f2f3ef', sec: '#78bd2f', acc: '#101214', rim: '#101214', flap: '#78bd2f', roof: '#101214', wing: '#101214' },
      livery: 'fab', wing: 'rally2', num: 21, suit: '#101214',
      phys: { mass: 1230, hp: 290, rpmMax: 7500, gears: 5, vmax: 52, drive: 'AWD', front: .5, fw: .58, cgH: .47, steer: .55, brake: 1.15, grip: .97, cd: .8, cl: .7, freq: 1.75 }
    },
    {
      id: 'imp', name: 'Plejada WRC 97', proto: 'Subaru Impreza WRC 1997', cls: 'WRC 90-х', era: 'modern', shape: 'sedan',
      dims: { L: 4.35, W: 1.77, H: 1.39, wb: 2.52, sh: .02, R: .33 },
      paint: { body: '#1d3e9c', sec: '#f5d10f', acc: '#ffffff', rim: '#c9a227', flap: '#f5d10f', roof: '#1d3e9c', wing: '#1d3e9c' },
      livery: 'pleiad', wing: 'wrc', num: 3, suit: '#1d3e9c',
      phys: { mass: 1230, hp: 300, rpmMax: 7000, gears: 6, vmax: 54, drive: 'AWD', front: .45, fw: .58, cgH: .48, steer: .55, brake: 1.15, grip: .97, cd: .82, cl: .7, freq: 1.7 }
    },
    {
      id: 'evo', name: 'Mitsuba Lance Evo VI', proto: 'Mitsubishi Lancer Evolution VI', cls: 'Группа A', era: 'modern', shape: 'sedan',
      dims: { L: 4.36, W: 1.77, H: 1.4, wb: 2.51, sh: .03, R: .33 },
      paint: { body: '#f3f3f1', sec: '#d4121b', acc: '#111111', rim: '#f3f3f1', flap: '#d4121b', roof: '#f3f3f1', wing: '#f3f3f1' },
      livery: 'evo', wing: 'wrc', num: 7, suit: '#d4121b',
      phys: { mass: 1230, hp: 290, rpmMax: 7000, gears: 6, vmax: 54, drive: 'AWD', front: .45, fw: .6, cgH: .49, steer: .55, brake: 1.15, grip: .96, cd: .82, cl: .6, freq: 1.7 }
    },
    {
      id: 's1', name: 'Avus Quattuor S1', proto: 'Audi Sport Quattro S1 E2', cls: 'Группа B', era: 'classic', shape: 'coupe',
      dims: { L: 4.24, W: 1.86, H: 1.34, wb: 2.22, sh: .12, R: .335 },
      paint: { body: '#f3f3f0', sec: '#c8102e', acc: '#ffc400', rim: '#f3f3f0', flap: '#c8102e', roof: '#f3f3f0', wing: '#f3f3f0' },
      livery: 'quattro', wing: 'gt', num: 2, pod: true, suit: '#f3f3f0',
      phys: { mass: 1090, hp: 480, rpmMax: 8000, gears: 5, vmax: 57, drive: 'AWD', front: .5, fw: .61, cgH: .5, steer: .55, brake: 1.05, grip: .94, cd: .9, cl: .6, freq: 1.6 }
    },
    {
      id: 't16', name: 'Léon 205 T16', proto: 'Peugeot 205 Turbo 16 E2', cls: 'Группа B', era: 'classic', shape: 'h205',
      dims: { L: 3.83, W: 1.7, H: 1.36, wb: 2.54, sh: -.02, R: .32 },
      paint: { body: '#f4f4f2', sec: '#1e3a8a', acc: '#f5c400', acc2: '#d0202f', rim: '#f4f4f2', flap: '#1e3a8a', roof: '#f4f4f2', wing: '#f4f4f2' },
      livery: 'tricolor', wing: 'roof', num: 1, pod: true, suit: '#f4f4f2',
      phys: { mass: 1000, hp: 430, rpmMax: 8000, gears: 5, vmax: 56, drive: 'AWD', front: .4, fw: .44, cgH: .47, steer: .57, brake: 1.05, grip: .94, cd: .85, cl: .4, freq: 1.6 }
    },
    {
      id: 'strat', name: 'Strato HF', proto: 'Lancia Stratos HF', cls: 'Группа 4', era: 'classic', shape: 'wedge',
      dims: { L: 3.71, W: 1.75, H: 1.11, wb: 2.18, sh: 0, R: .31 },
      paint: { body: '#f6f6f3', sec: '#0b8a43', acc: '#d0202f', rim: '#d8b33a', flap: '#0b8a43', roof: '#f6f6f3', wing: '#f6f6f3' },
      livery: 'alitalia', wing: 'duck', num: 5, pod: true, suit: '#0b8a43',
      phys: { mass: 980, hp: 280, rpmMax: 8500, gears: 5, vmax: 55, drive: 'RWD', front: 0, fw: .43, cgH: .43, steer: .58, brake: 1.0, grip: .92, cd: .78, cl: .2, freq: 1.7 }
    },
    {
      id: 'delta', name: 'Delto Integra Evo', proto: 'Lancia Delta HF Integrale', cls: 'Группа A', era: 'classic', shape: 'boxy',
      dims: { L: 3.9, W: 1.77, H: 1.36, wb: 2.48, sh: .02, R: .325 },
      paint: { body: '#f6f6f3', sec: '#0b2a5b', acc: '#3d9bd9', acc2: '#d32f2f', rim: '#f6f6f3', flap: '#0b2a5b', roof: '#f6f6f3', wing: '#f6f6f3' },
      livery: 'stripes', wing: 'roof', num: 4, pod: true, suit: '#0b2a5b',
      phys: { mass: 1200, hp: 300, rpmMax: 7000, gears: 5, vmax: 53, drive: 'AWD', front: .47, fw: .6, cgH: .5, steer: .55, brake: 1.05, grip: .94, cd: .86, cl: .3, freq: 1.65 }
    },
    {
      id: 'esc', name: 'Eskort RS 1800', proto: 'Ford Escort RS1800 Mk2', cls: 'Классика', era: 'classic', shape: 'classic',
      dims: { L: 4.06, W: 1.68, H: 1.38, wb: 2.4, sh: .02, R: .31 },
      paint: { body: '#f6f6f2', sec: '#1e4fa8', acc: '#d0202f', rim: '#f6f6f2', flap: '#1e4fa8', roof: '#f6f6f2', wing: '#f6f6f2' },
      livery: 'escort', wing: 'duck', num: 8, pod: true, suit: '#1e4fa8',
      phys: { mass: 980, hp: 250, rpmMax: 8500, gears: 5, vmax: 51, drive: 'RWD', front: 0, fw: .53, cgH: .48, steer: .58, brake: .95, grip: .9, cd: .82, cl: 0, freq: 1.55 }
    },
    {
      id: 'vfts', name: 'VFTS 2105', proto: 'ВАЗ-2105 VFTS', cls: 'Классика', era: 'classic', shape: 'classic',
      dims: { L: 4.13, W: 1.68, H: 1.42, wb: 2.42, sh: .02, R: .31 },
      paint: { body: '#c4161c', sec: '#f4f4f0', acc: '#111111', rim: '#f4f4f0', flap: '#111111', roof: '#c4161c', wing: '#c4161c' },
      livery: 'lada', wing: 'none', num: 15, pod: true, suit: '#c4161c',
      phys: { mass: 950, hp: 175, rpmMax: 8000, gears: 5, vmax: 49, drive: 'RWD', front: 0, fw: .53, cgH: .5, steer: .58, brake: .95, grip: .88, cd: .86, cl: 0, freq: 1.5 }
    },
    {
      id: 'truck', name: 'Тайфун 4326 «Дакар»', proto: 'КАМАЗ-4326 «Дакар»', cls: 'Дакар T5', era: 'truck', shape: 'truck',
      dims: { L: 7.0, W: 2.5, H: 3.3, wb: 4.1, sh: .55, R: .6 },
      paint: { body: '#1d4fa3', sec: '#f4f4f2', acc: '#d0202f', rim: '#f4f4f2', flap: '#1d4fa3', roof: '#1d4fa3', wing: '#1d4fa3' },
      livery: 'truck', wing: 'none', num: 500, pod: true, suit: '#1d4fa3',
      phys: { mass: 8800, hp: 1000, rpmMax: 2600, gears: 8, vmax: 42, drive: 'AWD', front: .45, fw: .55, cgH: 1.25, steer: .52, brake: .9, grip: .92, cd: 4.6, cl: 0, freq: 1.35 }
    }
  ];
  R.carById = id => R.CARS.find(c => c.id === id) || R.CARS[0];

  /* ---------- Материалы ---------- */
  function makeMats(spec, env) {
    const p = spec.paint, S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: R.C(c), envMap: env, envMapIntensity: .9 }, o));
    return {
      paint: S(p.body, { metalness: .25, roughness: .33 }),
      sec: S(p.sec, { metalness: .25, roughness: .35 }),
      roof: S(p.roof || p.body, { metalness: .25, roughness: .35 }),
      wing: S(p.wing || p.body, { metalness: .2, roughness: .4 }),
      black: S('#141516', { metalness: .1, roughness: .75 }),
      plastic: S('#1d1e20', { metalness: 0, roughness: .9 }),
      glass: S('#0c141b', { metalness: .85, roughness: .06, envMapIntensity: 1.4 }),
      tire: S('#151515', { metalness: 0, roughness: .96, envMapIntensity: .2 }),
      rim: S(p.rim, { metalness: .6, roughness: .32 }),
      rimDark: S('#18191b', { metalness: .3, roughness: .6, side: THREE.DoubleSide }),
      disc: S('#77797c', { metalness: .8, roughness: .45 }),
      caliper: S(spec.era === 'classic' ? '#c9a227' : '#d6261d', { metalness: .3, roughness: .45 }),
      flap: S(p.flap, { roughness: .8 }),
      liner: S('#0b0b0c', { metalness: 0, roughness: .95, envMapIntensity: .1, side: THREE.DoubleSide }),
      head: new THREE.MeshStandardMaterial({ color: R.C('#e8eef2'), emissive: R.C('#fff6dc'), emissiveIntensity: .6, roughness: .2, metalness: .3, envMap: env }),
      tail: new THREE.MeshStandardMaterial({ color: R.C('#6a0b0b'), emissive: R.C('#ff1a10'), emissiveIntensity: .35, roughness: .3 }),
      pod: new THREE.MeshStandardMaterial({ color: R.C('#dfe7ee'), emissive: R.C('#fff3d0'), emissiveIntensity: 0, roughness: .15, metalness: .4, envMap: env }),
      chrome: S('#cfd3d6', { metalness: 1, roughness: .2 })
    };
  }

  /* ---------- Ливрея (вид сбоку, перед справа) ---------- */
  function drawLivery(spec, mirrorText) {
    const W = 1024, H = 384, c = R.makeCanvas(W, H), x = c.getContext('2d'), p = spec.paint;
    const X = u => u * W, Y = v => (1 - v) * H;
    const poly = (col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(X(q[0]), Y(q[1])) : x.moveTo(X(q[0]), Y(q[1]))); x.closePath(); x.fill(); };
    const band = (col, v0, v1) => { x.fillStyle = col; x.fillRect(0, Y(v1), W, Y(v0) - Y(v1)); };
    const text = (s, u, v, size, col, weight, italic) => {
      x.save(); x.translate(X(u), Y(v)); if (mirrorText) x.scale(-1, 1);
      x.font = (italic ? 'italic ' : '') + (weight || 800) + ' ' + size + 'px "Barlow Condensed", "Arial Narrow", Arial, sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, 0, 0); x.restore();
    };
    const numPanel = (u, v) => {
      x.save(); x.translate(X(u), Y(v)); if (mirrorText) x.scale(-1, 1);
      x.fillStyle = '#ffffff'; x.strokeStyle = '#111'; x.lineWidth = 4;
      const w = 118, h = 92; x.beginPath(); x.rect(-w / 2, -h / 2, w, h); x.fill(); x.stroke();
      x.fillStyle = '#111'; x.font = '800 74px "Barlow Condensed", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(spec.num), 0, 4); x.restore();
    };
    x.fillStyle = p.body; x.fillRect(0, 0, W, H);
    switch (spec.livery) {
      case 'rally1':
        poly(p.sec, [[0, 0], [0, .52], [.3, .38], [.62, .2], [1, .12], [1, 0]]);
        poly(p.acc, [[0, .52], [0, .6], [.32, .44], [.64, .26], [1, .17], [1, .12], [.62, .2], [.3, .38]]);
        poly(p.acc, [[.78, 1], [.92, 1], [1, .8], [1, .62]]);
        text('STENOGRAMMA', .3, .74, 46, p.sec, 800, true); text('TAIGA TYRES', .78, .4, 30, '#ffffff', 700);
        numPanel(.55, .6); break;
      case 'n20':
        poly(p.sec, [[0, .2], [0, .34], [.45, .5], [1, .74], [1, .58], [.5, .38]]);
        poly(p.acc, [[0, .36], [0, .4], [.46, .54], [1, .8], [1, .76], [.45, .5]]);
        text('NORDLYS', .25, .76, 50, '#ffffff', 800, true); text('VOLT', .82, .32, 44, p.sec, 800);
        numPanel(.56, .64); break;
      case 'puma':
        poly(p.sec, [[0, 0], [0, .45], [.4, .55], [1, .3], [1, 0]]);
        poly(p.acc, [[0, .45], [0, .52], [.4, .62], [1, .36], [1, .3], [.4, .55]]);
        text('M-STEP', .24, .25, 52, '#ffffff', 800, true); text('POLAR OIL', .78, .62, 34, p.sec, 800);
        numPanel(.55, .74); break;
      case 'fab':
        poly(p.sec, [[.45, 0], [.7, 1], [1, 1], [1, 0]]);
        poly(p.acc, [[0, 0], [0, .2], [.55, .2], [.5, 0]]);
        poly(p.acc, [[.43, 0], [.68, 1], [.7, 1], [.45, 0]]);
        text('MOTORSPORT', .24, .55, 48, p.acc, 800, true); text('ZELEN', .86, .45, 42, '#ffffff', 800);
        numPanel(.56, .64); break;
      case 'pleiad':
        poly(p.sec, [[0, .3], [0, .5], [.5, .42], [1, .62], [1, .48], [.5, .3]]);
        text('PLEIAD', .26, .72, 60, p.sec, 800, true); text('WORLD RALLY TEAM', .78, .24, 30, p.sec, 700);
        numPanel(.57, .7); break;
      case 'evo':
        band(p.sec, 0, .42); poly(p.acc, [[0, .42], [0, .5], [1, .5], [1, .42]]);
        poly(p.acc, [[.72, 0], [.82, 0], [.92, .5], [.82, .5]]);
        text('RALLY ART', .28, .25, 50, '#ffffff', 800, true); text('ДИАМАНТ', .82, .75, 36, p.sec, 800);
        numPanel(.55, .74); break;
      case 'quattro':
        band(p.sec, 0, .36); band(p.acc, .36, .41); band('#111', .41, .43);
        text('QUATTUOR', .3, .2, 58, '#ffffff', 800, true); text('SPORT', .82, .66, 40, p.sec, 800);
        numPanel(.56, .68); break;
      case 'tricolor':
        poly(p.sec, [[.2, 0], [.36, 0], [.62, 1], [.46, 1]]);
        poly(p.acc, [[.38, 0], [.48, 0], [.74, 1], [.64, 1]]);
        poly(p.acc2, [[.5, 0], [.6, 0], [.86, 1], [.76, 1]]);
        text('LÉON SPORT', .2, .66, 44, p.sec, 800, true);
        numPanel(.85, .32); break;
      case 'alitalia':
        poly(p.sec, [[0, .7], [0, .95], [.55, .62], [1, .34], [1, .1], [.55, .45]]);
        poly(p.acc, [[0, .95], [0, 1], [.2, 1], [.55, .68], [1, .42], [1, .34], [.55, .62]]);
        text('ALITERRA', .35, .22, 50, p.sec, 800, true);
        numPanel(.6, .74); break;
      case 'stripes':
        band(p.sec, .5, .6); band(p.acc, .44, .5); band(p.acc2, .4, .44);
        poly(p.sec, [[0, .5], [0, .95], [.08, .95], [.16, .6]]);
        text('MARTINO', .3, .78, 50, p.sec, 800, true); text('RACING', .8, .22, 40, p.sec, 800);
        numPanel(.57, .76); break;
      case 'escort':
        band(p.sec, .08, .22); band(p.sec, .26, .32);
        text('ESKORT', .3, .62, 56, p.sec, 800, true); text('RS 1800', .82, .62, 40, p.acc, 800);
        numPanel(.56, .62); break;
      case 'lada':
        band('#111', 0, .16); band(p.sec, .44, .52); band(p.sec, .56, .6);
        text('ВФТС', .28, .3, 60, p.sec, 800, true); text('РАЛЛИ', .82, .3, 44, p.sec, 800);
        numPanel(.56, .78); break;
      case 'truck':
        poly(p.sec, [[0, .2], [0, .4], [1, .7], [1, .5]]);
        poly(p.acc, [[0, .42], [0, .48], [1, .78], [1, .72]]);
        text('ТАЙФУН-МАСТЕР', .4, .78, 64, p.sec, 800, true); text('DAKAR', .6, .2, 54, p.sec, 800, true);
        break;
    }
    // лёгкая грязь у порогов
    const g = x.createLinearGradient(0, H, 0, H * .7); g.addColorStop(0, 'rgba(70,55,40,.35)'); g.addColorStop(1, 'rgba(70,55,40,0)');
    x.fillStyle = g; x.fillRect(0, H * .7, W, H * .3);
    return R.canvasTex(c, false);
  }

  function plateTex(spec) {
    const c = R.makeCanvas(256, 64), x = c.getContext('2d');
    x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#111'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 58);
    x.fillStyle = '#111'; x.font = '800 40px "Barlow Condensed", Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('RALLY ' + spec.num, 128, 34);
    return R.canvasTex(c, false);
  }
  function bannerTex(spec) {
    const c = R.makeCanvas(512, 64), x = c.getContext('2d');
    x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, 512, 64);
    x.fillStyle = spec.paint.acc || '#e3221b'; x.fillRect(0, 56, 512, 8);
    x.font = 'italic 800 40px "Barlow Condensed", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.fillText('STENOGRAMMA · RALLY', 256, 30);
    return R.canvasTex(c, false);
  }

  /* ---------- Колесо ---------- */
  function makeWheel(Rw, w, M, side, era) {
    const pivot = new THREE.Group(), spin = new THREE.Group(); pivot.add(spin);
    // шина: профиль с выпуклой боковиной и скруглёнными плечами, протектор — текстурой
    if (!M.tireT) {
      const c = R.makeCanvas(512, 128), x = c.getContext('2d');
      x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, 512, 128);
      x.fillStyle = '#0a0a0a';
      for (let i = 0; i < 28; i++) {
        const u = i / 28 * 512;
        // шашки гравийного протектора в шахматном порядке
        x.fillRect(u + 2, 40, 9, 20); x.fillRect(u + 9, 68, 9, 20);
        x.fillRect(u, 61, 18, 4);
      }
      x.fillStyle = '#262626'; x.fillRect(0, 0, 512, 24); x.fillRect(0, 104, 512, 24); // боковины чуть светлее
      M.tireT = R.canvasTex(c, false); M.tireT.wrapS = THREE.RepeatWrapping;
      M.tireP = new THREE.MeshStandardMaterial({ map: M.tireT, bumpMap: M.tireT, bumpScale: .02, color: R.C('#ffffff'), metalness: 0, roughness: .95, envMap: M.tire.envMap, envMapIntensity: .2, side: THREE.DoubleSide });
    }
    const rr = Rw * .64, h2 = w / 2, rc = Math.min(.045, Rw * .13), prof = [];
    prof.push(new THREE.Vector2(rr, -h2 + .01));
    for (let k = 0; k <= 4; k++) { const t = k / 4; prof.push(new THREE.Vector2(rr + (Rw - rc - rr) * t, -h2 - Math.sin(t * Math.PI) * .012)); }
    for (let k = 1; k <= 5; k++) { const a = k / 5 * Math.PI / 2; prof.push(new THREE.Vector2(Rw - rc + rc * Math.sin(a), -h2 + rc - rc * Math.cos(a))); }
    for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI / 2; prof.push(new THREE.Vector2(Rw - rc + rc * Math.cos(a), h2 - rc + rc * Math.sin(a))); }
    for (let k = 1; k <= 4; k++) { const t = k / 4; prof.push(new THREE.Vector2(Rw - rc - (Rw - rc - rr) * t, h2 + Math.sin(t * Math.PI) * .012)); }
    prof.push(new THREE.Vector2(rr, h2 - .01));
    const tg = new THREE.LatheGeometry(prof, 36); tg.rotateZ(-Math.PI / 2);
    { const uv = tg.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setXY(q, uv.getX(q) * 2, uv.getY(q)); }
    const tire = new THREE.Mesh(tg, M.tireP); spin.add(tire);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(Rw * .66, Rw * .66, w * .92, 18, 1, true).rotateZ(Math.PI / 2), M.rimDark); spin.add(barrel);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(Rw * .655, .014, 6, 24).rotateY(Math.PI / 2), M.rim); lip.position.x = side * (w / 2 - .02); spin.add(lip);
    const n = era === 'classic' ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, sp = new THREE.Mesh(new THREE.BoxGeometry(.035, Rw * .56, era === 'classic' ? .045 : .06), M.rim);
      sp.position.set(side * (w / 2 - .035), Math.cos(a) * Rw * .32, Math.sin(a) * Rw * .32); sp.rotation.x = a; spin.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(Rw * .14, Rw * .14, .05, 10).rotateZ(Math.PI / 2), M.rim); hub.position.x = side * (w / 2 - .03); spin.add(hub);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(Rw * .52, Rw * .52, .03, 20).rotateZ(Math.PI / 2), M.disc); disc.position.x = side * (w / 2 - .1); pivot.add(disc);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(.07, Rw * .3, Rw * .36), M.caliper); cal.position.set(side * (w / 2 - .09), Rw * .36, Rw * .18); pivot.add(cal);
    tire.castShadow = true;
    return { pivot, spin };
  }

  /* ---------- Салон ---------- */
  function carbonTex(classic) {
    const c = R.makeCanvas(64, 64), x = c.getContext('2d');
    if (classic) {
      x.fillStyle = '#2a2624'; x.fillRect(0, 0, 64, 64);
      R.speckle(x, 64, 64, 300, ['#332e2b', '#221f1d'], .5, 1.5, R.rng(4), .4, .8);
    } else {
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
        x.fillStyle = (i + j) % 2 ? '#17181a' : '#202225'; x.fillRect(i * 8, j * 8, 8, 8);
        x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(i * 8, j * 8, 8, 2);
      }
    }
    const t = R.canvasTex(c, true); t.repeat.set(14, 14); return t;
  }

  function faceQ(n) {
    const z = n.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  function buildInterior(spec, A, env) {
    const g = new THREE.Group(), classic = spec.era !== 'modern';
    const S = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: R.C(c), envMap: env, envMapIntensity: .5 }, o));
    const M = {
      dash: S('#ffffff', { map: carbonTex(classic), roughness: .65, metalness: .1 }),
      dark: S('#1a1b1e', { roughness: .9 }),
      fabric: S('#2b2d31', { roughness: 1 }),
      cage: S(spec.era === 'classic' ? '#c8cbcf' : '#d9dcdf', { metalness: .6, roughness: .35 }),
      pad: S('#111214', { roughness: .95 }),
      suit: S(spec.suit || '#222', { roughness: .85 }),
      glove: S('#121316', { roughness: .9 }),
      suede: S('#1d1e21', { roughness: 1 }),
      metal: S('#8d9196', { metalness: .9, roughness: .3 }),
      red: S('#c4161c', { roughness: .5 }),
      helmet: S('#f2f2f0', { roughness: .3, metalness: .1 }),
      visor: S('#0b0e12', { metalness: .9, roughness: .1 }),
      ws: new THREE.MeshBasicMaterial({ color: R.C('#9fb4c8'), transparent: true, opacity: .07, depthWrite: false }),
      note: S('#f4f1e6', { roughness: 1 }),
      seat: S('#18191c', { roughness: .95 }),
      led: [S('#000', { emissive: R.C('#36e05a'), emissiveIntensity: 1.2 }), S('#000', { emissive: R.C('#ffcc22'), emissiveIntensity: 1.2 }), S('#000', { emissive: R.C('#ff3322'), emissiveIntensity: 1.2 }), S('#000', { emissive: R.C('#3aa0ff'), emissiveIntensity: 1.2 })]
    };
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    const iw = A.halfW - .16, eye = A.eye, floor = A.floor, belt = A.belt, roof = A.roof;
    const wb = A.wsBase, wt = A.wsTop, hoopX = A.hoopX;
    const wheelC = V(eye.x + .46, eye.y - .3, eye.z);

    // приборная панель
    const ds = new THREE.Shape([
      new THREE.Vector2(wheelC.x + .08, belt - .32), new THREE.Vector2(wheelC.x + .08, belt + .03), new THREE.Vector2(wheelC.x + .2, belt + .11),
      new THREE.Vector2(wb.x - .1, belt + .08), new THREE.Vector2(wb.x + .04, belt + .01), new THREE.Vector2(wb.x + .04, belt - .32)]);
    const dg = new THREE.ExtrudeGeometry(ds, { depth: iw * 2 + .1, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 });
    dg.translate(0, 0, -(iw + .05)); g.add(new THREE.Mesh(dg, M.dash));
    // козырёк приборов и дисплей
    box(.08, .15, .3, M.dark, wheelC.x + .24, belt + .15, eye.z);
    box(.13, .018, .3, M.dark, wheelC.x + .19, belt + .225, eye.z).rotation.z = .12;
    const dc = R.makeCanvas(256, 128), dctx = dc.getContext('2d'), dtex = new THREE.CanvasTexture(dc); dtex.encoding = THREE.sRGBEncoding;
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(.25, .125), new THREE.MeshBasicMaterial({ map: dtex, toneMapped: false }));
    disp.position.set(wheelC.x + .19, belt + .155, eye.z);
    disp.quaternion.copy(faceQ(V(eye.x - disp.position.x, eye.y - disp.position.y, 0)));
    g.add(disp);
    // панель переключателей по центру
    const sw = box(.04, .14, .3, M.dark, wb.x - .32, belt + .02, 0);
    sw.rotation.z = .35;
    for (let i = 0; i < 8; i++) box(.02, .025, .025, M.led[i % 4], wb.x - .343, belt + .05 - (i >> 2) * .05, -.1 + (i % 4) * .065).rotation.z = .35;

    // руль
    const col = new THREE.Group(); col.position.copy(wheelC);
    col.quaternion.copy(faceQ(V(-1, .5, 0))); g.add(col);
    const wheel = new THREE.Group(); col.add(wheel);
    const rimR = A.truck ? .22 : .175;
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(rimR, .021, 8, 36), M.suede));
    const mark = new THREE.Mesh(new THREE.BoxGeometry(.025, .03, .05), S('#ffd400', { roughness: .6 })); mark.position.set(0, rimR, 0); wheel.add(mark);
    [[0, -1], [-1, .12], [1, .12]].forEach(([sx, sy]) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(.022, rimR * .95, .016), M.dark);
      s.position.set(sx * rimR * .5, sy * rimR * .5, -.02); s.rotation.z = Math.atan2(sy, sx) - Math.PI / 2; wheel.add(s);
    });
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(.055, .06, .05, 14).rotateX(Math.PI / 2), M.dark); hub.position.z = -.03; wheel.add(hub);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.014, .014, .01), M.led[i]); b.position.set(-.03 + i * .02, .025, .0); wheel.add(b); }
    const colTube = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, .3, 10).rotateX(Math.PI / 2), M.dark); colTube.position.z = -.18; col.add(colTube);
    // руки в перчатках на руле
    const hands = [];
    [-1, 1].forEach(sx => {
      const h = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), M.glove); h.scale.set(1, 1.4, 1.1);
      h.position.set(sx * rimR * .97, rimR * .2, .01); wheel.add(h); hands.push(h);
    });
    const arms = [-1, 1].map(() => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.05, .045, 1, 8), M.suit); g.add(t); return t; });
    const shoulders = [V(eye.x - .1, eye.y - .32, eye.z - .21), V(eye.x - .1, eye.y - .32, eye.z + .21)];

    // каркас безопасности
    const tb = (a, b, r, m) => g.add(R.tube(a, b, r || .022, m || M.cage));
    const aB = s => V(wb.x - .06, belt - .14, s * iw), aT = s => V(wt.x - .05, roof - .07, s * (iw - .05));
    const hB = s => V(hoopX, floor, s * iw), hT = s => V(hoopX, roof - .07, s * (iw - .05));
    [-1, 1].forEach(s => {
      tb(aB(s), aT(s)); tb(hB(s), hT(s)); tb(aT(s), hT(s));
      tb(aB(s), V(hoopX, floor + .12, s * iw)); tb(V(wb.x - .1, floor + .12, s * iw), V(hoopX, belt - .12, s * iw));
      const dw = new THREE.Vector3().subVectors(aB(s), aT(s));
      tb(V(wb.x - .06, floor, s * iw), aB(s));
    });
    tb(aT(-1), aT(1)); tb(hT(-1), hT(1)); tb(aT(-1), hT(1)); tb(aB(-1), aB(1), .02);
    tb(V(hoopX, (floor + roof) / 2, -iw), V(hoopX, (floor + roof) / 2, iw));
    // мягкие накладки у головы
    tb(aT(-1).clone().lerp(hT(-1), .1), aT(-1).clone().lerp(hT(-1), .75), .034, M.pad);
    tb(aB(-1).clone().lerp(aT(-1), .55), aT(-1), .032, M.pad);

    // обшивка: потолок, двери, стойки, пол
    const hl = box(Math.max(.2, wt.x - hoopX + .4), .03, iw * 2 + .2, M.fabric, (wt.x + hoopX - .4) / 2, roof - .03, 0);
    [-1, 1].forEach(s => {
      const dp = box(wb.x - hoopX + .1, belt - floor + .1, .05, M.dash, (wb.x + hoopX) / 2, (belt + floor + .06) / 2, s * (iw + .08));
      box(wb.x - hoopX + .1, .05, .12, M.dark, (wb.x + hoopX) / 2, belt + .07, s * (iw + .12));
      const strap = box(.22, .03, .012, M.red, (wb.x + hoopX) / 2 + .1, belt + .02, s * (iw + .05));
      // стойка А
      const p0 = V(wb.x + .02, belt, s * (iw + .08)), p1 = V(wt.x + .02, roof - .02, s * (iw + .02));
      g.add(R.tube(p0, p1, .045, M.dark, 6));
    });
    box(Math.max(.4, wb.x - hoopX), .03, iw * 2, M.dark, (wb.x + hoopX) / 2, floor - .02, 0);
    // колени водителя
    [-1, 1].forEach(s => { const kn = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .42, 8), M.suit); kn.rotation.z = Math.PI / 2 - .25; kn.position.set(eye.x + .25, belt + .05, eye.z + s * .11); g.add(kn); });
    // лобовое стекло и зеркало
    const wsg = new THREE.BufferGeometry(), wz = iw + .1;
    wsg.setAttribute('position', new THREE.Float32BufferAttribute([wb.x, wb.y, -wz, wb.x, wb.y, wz, wt.x, wt.y, wz, wb.x, wb.y, -wz, wt.x, wt.y, wz, wt.x, wt.y, -wz], 3));
    const wsm = new THREE.Mesh(wsg, M.ws); wsm.material.side = THREE.DoubleSide; g.add(wsm);
    const mir = box(.04, .065, .24, M.dark, wt.x + .03, roof - .13, 0);
    box(.006, .05, .22, S('#3b4652', { metalness: 1, roughness: .05 }), wt.x + .008, roof - .13, 0);
    // центральный тоннель, ручник, рычаг КПП
    box(.9, .22, .22, M.dark, eye.x + .25, floor + .1, eye.z + .32);
    const hb = new THREE.Group(); hb.position.set(eye.x + .02, belt - .2, eye.z + .3); g.add(hb);
    const hbs = new THREE.Mesh(new THREE.CylinderGeometry(.014, .018, .48, 8), M.metal); hbs.position.y = .24; hb.add(hbs);
    const hbk = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 6), M.red); hbk.position.y = .49; hb.add(hbk); hb.rotation.z = .25;
    const sh = new THREE.Group(); sh.position.set(eye.x + .3, belt - .16, eye.z + .27); g.add(sh);
    const shs = new THREE.Mesh(new THREE.CylinderGeometry(.012, .015, .36, 8), M.metal); shs.position.y = .18; sh.add(shs);
    const shk = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .07, 10), M.dark); shk.position.y = .38; sh.add(shk); sh.rotation.z = .35;
    // огнетушитель
    const ext = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .3, 10).rotateZ(Math.PI / 2), M.red); ext.position.set(eye.x + .25, floor + .08, -eye.z + .05); g.add(ext);

    // штурман
    const cz = -eye.z;
    box(.12, .62, .5, M.seat, hoopX + .14, floor + .45, cz);
    box(.5, .12, .5, M.seat, hoopX + .45, floor + .12, cz);
    [-1, 1].forEach(s => box(.32, .32, .07, M.seat, hoopX + .25, floor + .42, cz + s * .24));
    const torso = box(.26, .48, .38, M.suit, hoopX + .3, floor + .45, cz); torso.rotation.z = -.12;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), M.helmet); helmet.position.set(hoopX + .36, floor + .86, cz); helmet.scale.set(1.05, 1, .95); g.add(helmet);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(.152, 16, 10, -.9, 1.8, 1.1, .7), M.visor); visor.position.copy(helmet.position); visor.rotation.y = Math.PI / 2; visor.scale.copy(helmet.scale); g.add(visor);
    helmet.rotation.z = -.35; visor.rotation.x = .0;
    const book = box(.2, .015, .26, M.note, hoopX + .6, floor + .48, cz); book.rotation.z = .55;
    [-1, 1].forEach(s => g.add(R.tube(V(hoopX + .32, floor + .58, cz + s * .17), V(hoopX + .6, floor + .5, cz + s * .1), .04, M.suit)));
    // ремни безопасности водителя (видны снизу)
    [-1, 1].forEach(s => g.add(R.tube(V(hoopX + .05, eye.y - .12, eye.z + s * .12), V(eye.x + .12, eye.y - .62, eye.z + s * .05), .025, M.red, 4)));

    return { group: g, wheel, disp: { canvas: dc, ctx: dctx, tex: dtex, t: 0 }, hb, sh, hands, arms, shoulders, hbBase: .25, shBase: .35 };
  }

  /* Рисование дисплея / приборов */
  R.drawDash = function (d, era, s) {
    const x = d.ctx, W = 256, H = 128, f = Math.min(1, s.rpm / s.rpmMax);
    if (era === 'modern') {
      x.fillStyle = '#05070a'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 15; i++) {
        const on = f > .55 + i * .03, col = i < 5 ? '#33e35a' : i < 10 ? '#ffcc22' : '#ff3322';
        x.fillStyle = on ? (f > .97 && (performance.now() / 70 | 0) % 2 ? '#3aa0ff' : col) : '#1a1d22';
        x.beginPath(); x.arc(14 + i * 16.3, 12, 6, 0, 6.283); x.fill();
      }
      x.fillStyle = '#fff'; x.font = '800 74px "Barlow Condensed",Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(s.gearTxt, 128, 72);
      x.font = '700 30px "Barlow Condensed",Arial'; x.textAlign = 'left'; x.fillText(Math.round(s.kmh), 10, 62);
      x.font = '600 14px Barlow,Arial'; x.fillStyle = '#8b95a1'; x.fillText('КМ/Ч', 10, 86);
      x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '700 26px "Barlow Condensed",Arial'; x.fillText((s.rpm / 1000).toFixed(1), 246, 62);
      x.font = '600 14px Barlow,Arial'; x.fillStyle = '#8b95a1'; x.fillText('×1000', 246, 86);
      x.fillStyle = '#1a1d22'; x.fillRect(10, 106, 236, 10); x.fillStyle = f > .9 ? '#ff3322' : '#33e35a'; x.fillRect(10, 106, 236 * f, 10);
    } else {
      x.fillStyle = '#121212'; x.fillRect(0, 0, W, H);
      const dial = (cx, cy, r, v, max, lab, red) => {
        x.fillStyle = '#050505'; x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fill();
        x.strokeStyle = '#ddd'; x.lineWidth = 2;
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI * .75 + i / 10 * Math.PI * 1.5;
          x.strokeStyle = red && i >= 8 ? '#ff3b2f' : '#ddd';
          x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .78, cy + Math.sin(a) * r * .78); x.lineTo(cx + Math.cos(a) * r * .95, cy + Math.sin(a) * r * .95); x.stroke();
        }
        const a = Math.PI * .75 + Math.min(1.02, v / max) * Math.PI * 1.5;
        x.strokeStyle = '#ff6a1a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r * .86, cy + Math.sin(a) * r * .86); x.stroke();
        x.fillStyle = '#bbb'; x.font = '600 11px Barlow,Arial'; x.textAlign = 'center'; x.fillText(lab, cx, cy + r * .5);
      };
      dial(84, 64, 58, s.rpm, s.rpmMax, '×1000', true);
      dial(200, 64, 46, s.kmh, 220, 'км/ч', false);
      x.fillStyle = '#ffb000'; x.font = '800 24px "Barlow Condensed",Arial'; x.textAlign = 'center'; x.fillText(s.gearTxt, 200, 98);
    }
    d.tex.needsUpdate = true;
  };

  /* ---------- Сборка легкового автомобиля ---------- */
  function buildCar(spec, env) {
    if (spec.shape === 'truck') return buildTruck(spec, env);
    const d = spec.dims, L = d.L, W = d.W, H = d.H, Rw = d.R, P = PROFILES[spec.shape];
    const M = makeMats(spec, env);
    const root = new THREE.Group(), shell = new THREE.Group(); shell.rotation.y = Math.PI / 2; root.add(shell);
    const cabin = new THREE.Group(); shell.add(cabin);
    const add = (m, parent) => { (parent || shell).add(m); m.castShadow = true; return m; };
    const xf = d.wb / 2 + d.sh, xr = -d.wb / 2 + d.sh, yBot = Rw * .62, ra = Rw + .085;
    const top = P.top.map(p => [p[0] * L, p[1] * H]);
    top[0][1] = yBot; top[top.length - 1][1] = yBot;
    // ---- кузов: сечения вдоль машины (скруглённые борта и плечи, сужение носа и кормы в плане) ----
    const topC = top.slice(1, -1).sort((a, b) => a[0] - b[0]);
    const yTopAt = x => {
      if (x <= topC[0][0]) return topC[0][1];
      for (let i = 1; i < topC.length; i++) if (x <= topC[i][0]) { const a = topC[i - 1], b = topC[i], t = (x - a[0]) / Math.max(1e-6, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
      return topC[topC.length - 1][1];
    };
    const x0 = topC[0][0], x1 = topC[topC.length - 1][0];
    const halfW = x => { const u = Math.abs(x) / (L / 2), k = u > .76 ? Math.pow((u - .76) / .24, 2) : 0; return W / 2 * (1 - k * (x > 0 ? .17 : .1)); };
    const archY = (x, xa) => Math.abs(x - xa) <= ra ? Rw + Math.sqrt(Math.max(0, ra * ra - (x - xa) * (x - xa))) : yBot;
    const st = [];
    const inArch = x => Math.abs(x - xf) < ra + .004 || Math.abs(x - xr) < ra + .004;
    for (let i = 0; i <= 44; i++) { const x = x0 + (x1 - x0) * i / 44; if (!inArch(x)) st.push({ x, yb: yBot }); }
    topC.forEach(p => { if (!inArch(p[0]) && p[0] > x0 + .01 && p[0] < x1 - .01) st.push({ x: p[0], yb: yBot }); });
    [xf, xr].forEach(xa => {
      st.push({ x: xa - ra - .003, yb: yBot }, { x: xa + ra + .003, yb: yBot });
      for (let i = 0; i <= 16; i++) { const x = xa - ra * Math.cos(i / 16 * Math.PI); st.push({ x: x + (i === 0 ? .001 : i === 16 ? -.001 : 0), yb: archY(x, xa) }); }
    });
    st.sort((a, b) => a.x - b.x);
    for (let i = st.length - 1; i > 0; i--) if (Math.abs(st[i].x - st[i - 1].x) < .0005 && st[i].yb === st[i - 1].yb) st.splice(i, 1);
    const NJ = 18, NU = 5, NL = 6, ring = 2 * NJ;
    const bodyPos = [], bodyUv = [], mxy = Math.max.apply(null, topC.map(p => p[1]));
    const secPt = (s, j) => {
      const th = -Math.PI / 2 + Math.PI * (j <= NJ ? j : 2 * NJ - j) / NJ, side = j <= NJ ? 1 : -1;
      const yt = yTopAt(s.x), ym = yBot + (yt - yBot) * .58, hw = halfW(s.x), c = Math.max(0, Math.cos(th)), sn = Math.sin(th);
      let z, y;
      if (sn >= 0) { z = hw * Math.pow(c, 2 / NU); y = ym + (yt - ym) * Math.pow(sn, 2 / NU); }
      else { z = hw * Math.pow(c, 2 / NL); y = ym - (ym - yBot) * Math.pow(-sn, 2 / NL); }
      return [s.x, Math.max(y, s.yb), z * side];
    };
    st.forEach(s => { for (let j = 0; j < ring; j++) { const p = secPt(s, j); bodyPos.push(p[0], p[1], p[2]); bodyUv.push((p[0] - x0) / (x1 - x0), (p[1] - yBot) / (mxy - yBot)); } });
    const idxPaint = [], idxR = [], idxL = [];
    const livJ = j => { const th = (j - NJ / 2) / NJ * 180; return th > -62 && th < 52; }; // доля сечения, на которую ложится ливрея
    for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < ring; j++) {
      const j2 = (j + 1) % ring, a = i * ring + j, b = (i + 1) * ring + j, c = (i + 1) * ring + j2, d = i * ring + j2;
      const jm = j + .5, arr = jm <= NJ ? (livJ(jm) ? idxR : idxPaint) : (livJ(2 * NJ - jm) ? idxL : idxPaint);
      arr.push(a, b, c, a, c, d);
    }
    // торцы (отдельные вершины, чтобы не смазывать нормали бортов)
    const capStart = bodyPos.length / 3;
    [[0, false], [st.length - 1, true]].forEach(([si, front]) => {
      const base = bodyPos.length / 3, s = st[si];
      let cy = 0; for (let j = 0; j < ring; j++) cy += bodyPos[(si * ring + j) * 3 + 1]; cy /= ring;
      bodyPos.push(s.x, cy, 0); bodyUv.push(front ? 1 : 0, .5);
      for (let j = 0; j < ring; j++) { const q = (si * ring + j) * 3; bodyPos.push(bodyPos[q], bodyPos[q + 1], bodyPos[q + 2]); bodyUv.push(front ? 1 : 0, .5); }
      for (let j = 0; j < ring; j++) { const p1 = base + 1 + j, p2 = base + 1 + (j + 1) % ring; if (front) idxPaint.push(base, p2, p1); else idxPaint.push(base, p1, p2); }
    });
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bodyPos, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(bodyUv, 2));
    bg.setIndex(idxPaint.concat(idxR, idxL));
    bg.addGroup(0, idxPaint.length, 0); bg.addGroup(idxPaint.length, idxR.length, 1); bg.addGroup(idxPaint.length + idxR.length, idxL.length, 2);
    bg.computeVertexNormals();
    // сглаженные нормали торцов портят свет — делаем их плоскими
    { const nn = bg.attributes.normal; for (let q = capStart; q < nn.count; q++) { const front = q >= capStart + ring + 1; nn.setXYZ(q, front ? 1 : -1, 0, 0); } }
    const livR = new THREE.MeshStandardMaterial({ map: drawLivery(spec, false), metalness: .25, roughness: .33, envMap: env, envMapIntensity: .9 });
    const livL = new THREE.MeshStandardMaterial({ map: drawLivery(spec, true), metalness: .25, roughness: .33, envMap: env, envMapIntensity: .9 });
    add(new THREE.Mesh(bg, [M.paint, livR, livL]));
    M.liv = [livR, livL];
    // подкрылки: закрывают сквозной просвет через колёсные ниши
    const trkIn = (W - .26) / 2 - .17;
    [xf, xr].forEach(xa => {
      const sh = new THREE.Shape(); sh.moveTo(xa - ra, yBot - .02); sh.lineTo(xa - ra, Rw); sh.absarc(xa, Rw, ra, Math.PI, 0, true); sh.lineTo(xa + ra, yBot - .02); sh.closePath();
      const lg = new THREE.ShapeGeometry(sh, 12);
      [-1, 1].forEach(s => { const m = new THREE.Mesh(lg, M.liner); m.position.z = s * trkIn; shell.add(m); });
    });
    // ширина кузова в точке (для навесных деталей)
    const zAt = (x, y) => { const s = { x, yb: yBot }; let best = 0; for (let j = 0; j <= NJ; j++) { const p = secPt(s, j); if (Math.abs(p[1] - y) < .06) best = Math.max(best, p[2]); } return best || halfW(x); };

    // стёкла: боковины заваливаются внутрь (как у настоящих машин), низ уходит в кузов
    const gp = P.glass.map(p => new THREE.Vector2(p[0] * L, p[1] * H));
    const gw = W - .4, tumble = .2;
    let gyb = 1e9; gp.forEach(p => { gyb = Math.min(gyb, p.y); });
    const gz = y => gw / 2 * (1 - tumble * R.clamp((y - gyb) / (H - gyb), 0, 1));
    const gg = new THREE.ExtrudeGeometry(new THREE.Shape(gp), { depth: gw - .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, steps: 1 });
    gg.translate(0, 0, -(gw - .06) / 2);
    { const pa = gg.attributes.position; for (let q = 0; q < pa.count; q++) { let y = pa.getY(q); pa.setZ(q, pa.getZ(q) * (1 - tumble * R.clamp((y - gyb) / (H - gyb), 0, 1))); if (y < gyb + .03) pa.setY(q, y - .06); } gg.computeVertexNormals(); }
    add(new THREE.Mesh(gg, M.glass), cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry((P.roof[1] - P.roof[0]) * L, .045, gw * (1 - tumble) + .05), M.roof);
    roof.position.set((P.roof[0] + P.roof[1]) / 2 * L, H + .018, 0); add(roof, cabin);
    if (P.bp != null) { const b = new THREE.Mesh(new THREE.BoxGeometry(.09, H - gp[gp.length - 1].y, gw * (1 - tumble / 2) + .03), M.black); b.position.set(P.bp * L, (H + gp[gp.length - 1].y) / 2, 0); add(b, cabin); }
    const pillar = (a, b, m) => [-1, 1].forEach(s => {
      const t = R.tube(new THREE.Vector3(a.x, a.y, s * (gz(a.y) + .01)), new THREE.Vector3(b.x, b.y, s * (gz(b.y) + .01)), .035, m, 6); add(t, cabin);
    });
    const wsB = gp[gp.length - 1], wsT = gp[gp.length - 2];
    pillar(wsB, wsT, M.paint); pillar(gp[0], gp[1], M.paint);
    // надпись на лобовом
    {
      const t = new THREE.Vector2().subVectors(wsB, wsT), len = t.length(); t.normalize();
      const n = new THREE.Vector2(-t.y, t.x), o = .036, A = wsT.clone().addScaledVector(n, o), B = wsT.clone().addScaledVector(t, len * .2).addScaledVector(n, o), z = gw / 2 * .94;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([A.x, A.y, z, B.x, B.y, z, B.x, B.y, -z, A.x, A.y, z, B.x, B.y, -z, A.x, A.y, -z], 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1], 2));
      shell.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bannerTex(spec), side: THREE.DoubleSide, roughness: .3 })));
    }
    // фары и фонари
    const hlx = P.hl[0] * L, hly = P.hl[1] * H, tlx = P.tl[0] * L, tly = P.tl[1] * H;
    const round = spec.era === 'classic' && spec.shape !== 'coupe';
    const heads = [];
    [-1, 1].forEach(s => {
      let h;
      if (round) { h = new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .06, 16).rotateZ(Math.PI / 2), M.head); h.position.set(hlx + .01, hly, s * (W / 2 - .28)); }
      else { h = new THREE.Mesh(new THREE.BoxGeometry(.08, .1, .34), M.head); h.position.set(hlx + .01, hly, s * (W / 2 - .3)); h.rotation.y = s * -.25; }
      add(h); heads.push(h);
      const t = new THREE.Mesh(new THREE.BoxGeometry(.06, .1, .3), M.tail); t.position.set(tlx - .02, tly, s * (W / 2 - .25)); add(t);
      // зеркала
      const mr = new THREE.Mesh(new THREE.BoxGeometry(.13, .09, .16), M.paint); mr.position.set(wsB.x - .12, wsB.y + .07, s * (gz(wsB.y) + .11)); add(mr, cabin);
      const ma = R.tube(new THREE.Vector3(wsB.x - .1, wsB.y + .03, s * (gz(wsB.y) - .02)), new THREE.Vector3(wsB.x - .12, wsB.y + .06, s * (gz(wsB.y) + .06)), .015, M.black, 5); add(ma, cabin);
      // юбки
      const sk = new THREE.Mesh(new THREE.BoxGeometry(xf - xr - ra * 2 - .1, .09, .06), M.black); sk.position.set((xf + xr) / 2, yBot + .03, s * (Math.min(W / 2, zAt((xf + xr) / 2, yBot + .06)) + .01)); add(sk);
    });
    const grille = new THREE.Mesh(new THREE.BoxGeometry(.05, .16, W - .95), M.black); grille.position.set(hlx + .02, hly - .07, 0); add(grille);
    const wF = 2 * halfW(L / 2) - .02, wR = 2 * halfW(-L / 2) - .02;
    const split = new THREE.Mesh(new THREE.BoxGeometry(.3, .045, wF - .06), M.black); split.position.set(L / 2 - .1, yBot + .02, 0); add(split);
    const diff = new THREE.Mesh(new THREE.BoxGeometry(.3, .07, wR - .25), M.black); diff.position.set(-L / 2 + .1, yBot + .04, 0); add(diff);
    const rbump = new THREE.Mesh(new THREE.BoxGeometry(.1, .17, wR), M.black); rbump.position.set(-L / 2 - .015, yBot + .13, 0); add(rbump);
    const fbump = new THREE.Mesh(new THREE.BoxGeometry(.1, .15, wF), M.black); fbump.position.set(L / 2 + .01, yBot + .12, 0); add(fbump);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(.02, .12, .5), new THREE.MeshStandardMaterial({ map: plateTex(spec), roughness: .4 })); plate.position.set(-L / 2 - .03, tly - .14, 0); add(plate);
    // расширители арок
    const flareShape = new THREE.Shape(); flareShape.absarc(0, 0, ra + .07, 0, Math.PI, false); flareShape.absarc(0, 0, ra - .01, Math.PI, 0, true);
    const fg = new THREE.ExtrudeGeometry(flareShape, { depth: .14, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 16 });
    [xf, xr].forEach(xa => [-1, 1].forEach(s => {
      const zc = Math.min(W / 2, zAt(xa + ra * .9, Rw + ra * .35)) + .01;
      const f = new THREE.Mesh(fg, spec.era === 'modern' ? M.paint : M.black); f.position.set(xa, Rw, s > 0 ? zc - .07 : -zc - .07); add(f);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(.012, yBot - .02, .32), M.flap); fl.position.set(xa - ra - .04, (yBot + .06) / 2 + .02, s * (W / 2 - .2)); add(fl);
    }));
    // антикрыло
    const wingM = M.wing;
    const wingBox = (w, h, dd, x, y, z, rz, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m || wingM); b.position.set(x, y, z); b.rotation.z = rz || 0; add(b); return b; };
    if (spec.wing === 'rally1') {
      wingBox(.34, .03, W * .94, -L / 2 + .16, H * .94, 0, .08);
      wingBox(.18, .025, W * .9, -L / 2 + .02, H * .98, 0, .35);
      [-1, 1].forEach(s => { wingBox(.46, .3, .02, -L / 2 + .12, H * .9, s * W * .47, 0, M.black); wingBox(.16, .25, .03, -L / 2 + .22, H * .8, s * .35, -.4, M.black); });
      wingBox(.24, .05, .34, (P.roof[1] - .06) * L, H + .06, 0, 0, M.black); // воздухозаборник на крыше
    } else if (spec.wing === 'rally2') {
      wingBox(.3, .03, W * .86, -L / 2 + .2, H * .99, 0, .1);
      [-1, 1].forEach(s => wingBox(.36, .18, .02, -L / 2 + .2, H * .95, s * W * .43, 0, M.black));
      wingBox(.2, .05, .3, (P.roof[1] - .06) * L, H + .055, 0, 0, M.black);
    } else if (spec.wing === 'wrc') {
      wingBox(.32, .035, W * .86, -L / 2 + .2, H * .86, 0, .06);
      [-1, 1].forEach(s => { wingBox(.4, .2, .02, -L / 2 + .2, H * .84, s * W * .43); wingBox(.1, H * .2, .04, -L / 2 + .26, H * .76, s * .45); });
      wingBox(.24, .05, .3, (P.roof[1] - .06) * L, H + .055, 0, 0, M.black);
    } else if (spec.wing === 'gt') {
      wingBox(.42, .04, W * .9, -L / 2 + .14, H * .8, 0, .05);
      [-1, 1].forEach(s => wingBox(.5, .26, .025, -L / 2 + .16, H * .76, s * W * .45));
      wingBox(.5, .14, W * .5, L * .34, H * .62, 0, -.12, M.black);
    } else if (spec.wing === 'roof') {
      wingBox(.22, .03, gw, (P.roof[0] - .03) * L, H * .99, 0, .2);
    } else if (spec.wing === 'duck') {
      wingBox(.16, .05, W - .2, -L / 2 + .07, top[1][1] + .03, 0, .35);
    }
    // люстра дополнительных фар
    const podLamps = [];
    if (spec.pod) {
      wingBox(.05, .2, W * .72, L / 2 + .06, hly + .03, 0, 0, M.black);
      for (let i = 0; i < 4; i++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(.085, .09, .07, 16).rotateZ(Math.PI / 2), M.pod);
        l.position.set(L / 2 + .1, hly + .03, (-1.5 + i) * W * .175); add(l); podLamps.push(l);
      }
    }
    // выхлоп и пламя
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .2, 10).rotateZ(Math.PI / 2), M.chrome); ex.position.set(-L / 2 - .02, yBot + .07, W * .28); add(ex);
    const flame = makeFlame(); flame.position.set(-L / 2 - .25, yBot + .07, W * .28); shell.add(flame);

    // колёса (в системе модели: вперёд −Z, вправо +X)
    const trk = W - .26, ww = .24, wheels = [];
    [[xf, -1, true], [xf, 1, true], [xr, -1, false], [xr, 1, false]].forEach(([xa, s, front]) => {
      const wh = makeWheel(Rw, ww, M, s, spec.era);
      wh.pivot.position.set(s * trk / 2, Rw, -xa); root.add(wh.pivot);
      wheels.push({ pivot: wh.pivot, spin: wh.spin, x: s * trk / 2, z: -xa, front });
    });

    // салон
    const A = {
      wsBase: wsB, wsTop: wsT, belt: wsB.y, roof: H, halfW: W / 2, floor: yBot + .12,
      eye: new THREE.Vector3(wsT.x - .5, Math.min(H - .18, wsB.y + .3), -W * .2), hoopX: wsT.x - .95
    };
    const interior = buildInterior(spec, A, env);
    interior.group.visible = false; shell.add(interior.group);
    root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });

    return finish(spec, root, shell, cabin, M, wheels, interior, A, heads, podLamps, flame, { xf, xr, trk, yBot });
  }

  function makeFlame() {
    const c = R.makeCanvas(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.3, 'rgba(255,170,40,.9)'); g.addColorStop(.7, 'rgba(255,60,10,.35)'); g.addColorStop(1, 'rgba(255,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.set(.5, .35, 1); s.visible = false; return s;
  }

  /* ---------- Грузовик ---------- */
  function buildTruck(spec, env) {
    const d = spec.dims, L = d.L, W = d.W, H = d.H, Rw = d.R;
    const M = makeMats(spec, env);
    const root = new THREE.Group(), shell = new THREE.Group(); shell.rotation.y = Math.PI / 2; root.add(shell);
    const cabin = new THREE.Group(); shell.add(cabin);
    const add = (m, p) => { (p || shell).add(m); m.castShadow = true; return m; };
    const box = (w, h, dd, m, x, y, z, p) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), m); b.position.set(x, y, z); return add(b, p); };
    const xf = d.wb / 2 + d.sh, xr = -d.wb / 2 + d.sh;
    const cf = L / 2, cb = L / 2 - 2.25, cy0 = 1.35;
    // кабина
    const cab = new THREE.Shape([[cb, cy0], [cb, H - .1], [cb + .15, H], [cf - .7, H], [cf - .35, 2.15], [cf, 1.95], [cf, cy0]].map(p => new THREE.Vector2(p[0], p[1])));
    const cg = new THREE.ExtrudeGeometry(cab, { depth: W - .12, bevelEnabled: true, bevelSize: .05, bevelThickness: .06, bevelSegments: 2 }); cg.translate(0, 0, -(W - .12) / 2);
    add(new THREE.Mesh(cg, M.paint));
    const gl = new THREE.Shape([[cb + .55, 2.15], [cb + .55, H - .2], [cf - .74, H - .2], [cf - .4, 2.15]].map(p => new THREE.Vector2(p[0], p[1])));
    const glg = new THREE.ExtrudeGeometry(gl, { depth: W + .02, bevelEnabled: false }); glg.translate(0, 0, -(W + .02) / 2);
    add(new THREE.Mesh(glg, M.glass), cabin);
    const ws = new THREE.Shape([[cf - .72, H - .18], [cf - .37, 2.16], [cf - .3, 2.16], [cf - .66, H - .18]].map(p => new THREE.Vector2(p[0], p[1])));
    const wsg = new THREE.ExtrudeGeometry(ws, { depth: W - .3, bevelEnabled: false }); wsg.translate(0, 0, -(W - .3) / 2);
    add(new THREE.Mesh(wsg, M.glass), cabin);
    // кузов-фургон с ливреей
    const bx0 = -L / 2, bx1 = cb - .15, by0 = 1.3, by1 = H - .15;
    box(bx1 - bx0, by1 - by0, W, M.sec, (bx0 + bx1) / 2, (by0 + by1) / 2, 0);
    const lt = [drawLivery(spec, false), drawLivery(spec, true)];
    [1, -1].forEach((s, i) => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0 - .04, by1 - by0 - .04), new THREE.MeshStandardMaterial({ map: lt[i], roughness: .4, metalness: .2, envMap: env, side: s > 0 ? THREE.FrontSide : THREE.BackSide }));
      pl.position.set((bx0 + bx1) / 2, (by0 + by1) / 2, s * (W / 2 + .005)); shell.add(pl);
    });
    // рама, бамперы, крылья
    [-1, 1].forEach(s => box(L - .2, .25, .12, M.black, 0, 1.05, s * .45));
    box(.25, .35, W + .05, M.black, cf + .05, 1.15, 0);
    box(.15, .35, W - .1, M.black, -L / 2 - .02, 1.2, 0);
    box(.06, .4, W - .6, M.black, cf + .01, 1.65, 0);
    const heads = [];
    [-1, 1].forEach(s => {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .06, 16).rotateZ(Math.PI / 2), M.head); h.position.set(cf + .18, 1.18, s * (W / 2 - .3)); add(h); heads.push(h);
      const t = box(.05, .12, .22, M.tail, -L / 2 - .1, 1.2, s * (W / 2 - .25));
      [xf, xr].forEach(xa => {
        const fs = new THREE.Shape(); fs.absarc(0, 0, Rw + .2, 0, Math.PI, false); fs.absarc(0, 0, Rw + .1, Math.PI, 0, true);
        const fg = new THREE.ExtrudeGeometry(fs, { depth: .45, bevelEnabled: false, curveSegments: 14 });
        const f = new THREE.Mesh(fg, M.black); f.position.set(xa, Rw + .05, s > 0 ? W / 2 - .38 : -W / 2 - .07); add(f);
        box(.02, .5, .5, M.flap, xa - Rw - .2, .55, s * (W / 2 - .25));
      });
      box(.18, .1, .12, M.black, cf - .5, 2.25, s * (W / 2 + .1), cabin);
      // запаски
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(Rw * .95, Rw * .95, .35, 20).rotateX(Math.PI / 2), M.tire); sp.position.set(-1.0, 2.15, s * (W / 2 + .15)); add(sp);
    });
    const snork = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 1.6, 10), M.black); snork.position.set(cb - .05, 2.5, W / 2 - .2); add(snork);
    // люстра на крыше
    box(.08, .1, W * .8, M.black, cf - .6, H + .12, 0, cabin);
    const podLamps = [];
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.1, .11, .08, 16).rotateZ(Math.PI / 2), M.pod); l.position.set(cf - .52, H + .14, (-2 + i) * W * .17); add(l, cabin); podLamps.push(l); }
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 1.4, 10), M.chrome); ex.position.set(cb - .1, 2.4, -W / 2 + .15); add(ex);
    const flame = makeFlame(); flame.position.set(cb - .1, 3.2, -W / 2 + .15); flame.scale.set(.8, .8, 1); shell.add(flame);
    // колёса
    const trk = W - .4, ww = .42, wheels = [];
    [[xf, -1, true], [xf, 1, true], [xr, -1, false], [xr, 1, false]].forEach(([xa, s, front]) => {
      const wh = makeWheel(Rw, ww, M, s, 'classic');
      wh.pivot.position.set(s * trk / 2, Rw, -xa); root.add(wh.pivot);
      wheels.push({ pivot: wh.pivot, spin: wh.spin, x: s * trk / 2, z: -xa, front });
    });
    const A = {
      wsBase: new THREE.Vector2(cf - .36, 2.15), wsTop: new THREE.Vector2(cf - .7, H - .18), belt: 2.15, roof: H - .08, halfW: W / 2, floor: 1.5,
      eye: new THREE.Vector3(cf - 1.45, 2.62, -W * .22), hoopX: cf - 1.95, truck: true
    };
    const interior = buildInterior(spec, A, env); interior.group.visible = false; shell.add(interior.group);
    return finish(spec, root, shell, cabin, M, wheels, interior, A, heads, podLamps, flame, { xf, xr, trk, yBot: 1.0 });
  }

  function finish(spec, root, shell, cabin, M, wheels, interior, A, heads, podLamps, flame, geo) {
    const s2m = v => new THREE.Vector3(v.z, v.y, -v.x); // shell → модель
    const eye = s2m(A.eye);
    const hood = s2m(new THREE.Vector3(A.wsBase.x + .35, A.belt + .28, 0));
    if (spec.shape === 'truck') hood.set(0, A.belt + .5, -(A.wsBase.x + .1));
    const bumper = s2m(new THREE.Vector3(spec.dims.L / 2 + .2, .55, 0));
    if (spec.shape === 'truck') bumper.y = 1.4;
    const baseColors = { paint: M.paint.color.clone(), roof: M.roof.color.clone(), sec: M.sec.color.clone() };
    // в виде из салона срезаем кузов выше линии окон, чтобы его верх не перекрывал интерьер
    const clip = new THREE.Plane(), clipMats = [];
    const skip = new Set(); [cabin, interior.group].forEach(gr => gr.traverse(o => skip.add(o)));
    shell.traverse(o => { if (o.isMesh && !skip.has(o) && o.material) [].concat(o.material).forEach(m => { if (clipMats.indexOf(m) < 0) clipMats.push(m); }); });
    const cUp = new THREE.Vector3(), cP = new THREE.Vector3(), beltY = A.belt + .012;
    return {
      spec, root, shell, cabin, M, wheels, interior, eye, hood, bumper, heads, podLamps, flame, geo, baseColors,
      setDirt(k, col) {
        M.paint.color.copy(baseColors.paint).lerp(col, k * .45);
        M.roof.color.copy(baseColors.roof).lerp(col, k * .4);
        M.sec.color.copy(baseColors.sec).lerp(col, k * .4);
        if (M.liv) M.liv.forEach(m => m.color.setRGB(1, 1, 1).lerp(col, k * .5));
      },
      setLights(on) {
        M.head.emissiveIntensity = on ? 2.2 : .6;
        M.pod.emissiveIntensity = on ? 2.4 : 0;
      },
      setCockpit(on) {
        cabin.visible = !on; interior.group.visible = on;
        clipMats.forEach(m => { m.clippingPlanes = on ? [clip] : null; m.needsUpdate = true; });
      },
      updateClip() {
        root.updateMatrixWorld();
        cUp.set(0, 1, 0).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
        cP.set(0, beltY, 0); shell.localToWorld(cP);
        clip.setFromNormalAndCoplanarPoint(cUp.negate(), cP);
      }
    };
  }

  R.buildCar = buildCar;
})();
