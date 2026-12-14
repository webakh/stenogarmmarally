'use strict';
/* Общие утилиты: шум, ГСЧ, текстуры, небо, слияние геометрий */
(function () {
  const R = window.R = window.R || {};

  R.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  R.lerp = (a, b, t) => a + (b - a) * t;
  R.sstep = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  R.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  R.C = hex => new THREE.Color(hex).convertSRGBToLinear();
  R.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  R.isMobile = R.isTouch && Math.min(screen.width, screen.height) < 900;

  R.rng = function (seed) {
    let s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  R.store = {
    get(k, d) { try { const v = localStorage.getItem('steno.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('steno.' + k, JSON.stringify(v)); } catch (e) { } }
  };

  R.fmtTime = t => {
    if (t == null || !isFinite(t)) return '—';
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
  };

  /* Перлин-шум 2D */
  R.Noise = function (seed) {
    const rnd = R.rng(seed), p = new Uint8Array(512), perm = [];
    for (let i = 0; i < 256; i++) perm[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const gx = [1, -1, 1, -1, 1, -1, 0, 0], gy = [1, 1, -1, -1, 0, 0, 1, -1];
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const n2 = (x, y) => {
      let X = Math.floor(x), Y = Math.floor(y); x -= X; y -= Y; X &= 255; Y &= 255;
      const u = fade(x), v = fade(y), a = p[X] + Y, b = p[X + 1] + Y;
      const h00 = p[a] & 7, h10 = p[b] & 7, h01 = p[a + 1] & 7, h11 = p[b + 1] & 7;
      const n00 = gx[h00] * x + gy[h00] * y, n10 = gx[h10] * (x - 1) + gy[h10] * y;
      const n01 = gx[h01] * x + gy[h01] * (y - 1), n11 = gx[h11] * (x - 1) + gy[h11] * (y - 1);
      const l0 = n00 + (n10 - n00) * u, l1 = n01 + (n11 - n01) * u;
      return l0 + (l1 - l0) * v;
    };
    this.n2 = n2;
    this.fbm = (x, y, oct) => { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * n2(x * f + i * 17.1, y * f - i * 9.3); n += a; a *= 0.5; f *= 2.03; } return s / n; };
    this.ridge = (x, y, oct) => { let s = 0, a = 1, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(n2(x * f, y * f)) * 1.6); n += a; a *= 0.5; f *= 2.1; } return s / n; };
  };

  R.makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  R.canvasTex = (c, repeat) => {
    const t = new THREE.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = R.aniso || 4;
    return t;
  };

  /* Пятна с бесшовным повтором */
  function speckle(ctx, w, h, n, cols, rmin, rmax, rnd, amin, amax, stretch) {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = rmin + rnd() * (rmax - rmin);
      ctx.fillStyle = cols[(rnd() * cols.length) | 0];
      ctx.globalAlpha = amin + rnd() * (amax - amin);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const px = x + dx * w, py = y + dy * h;
        if (px < -r * 3 || px > w + r * 3 || py < -r * 3 || py > h + r * 3) continue;
        ctx.beginPath(); ctx.ellipse(px, py, r, r * (stretch || 1), 0, 0, 6.283); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  R.speckle = speckle;

  /* Детальная текстура земли (умножается на цвет вершин) */
  R.groundTexture = function (kind, seed) {
    const rnd = R.rng(seed), S = 256, c = R.makeCanvas(S, S), x = c.getContext('2d');
    x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, S, S);
    if (kind === 'snow') {
      x.fillStyle = '#f4f6f8'; x.fillRect(0, 0, S, S);
      speckle(x, S, S, 900, ['#dfe6ee', '#ffffff', '#cfd9e4'], 1, 5, rnd, .3, .7);
      speckle(x, S, S, 300, ['#ffffff'], .4, 1, rnd, .6, 1);
    } else if (kind === 'sand') {
      x.fillStyle = '#e6e0d4'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(120,100,70,.14)'; x.lineWidth = 2 + rnd() * 3; x.beginPath(); const y0 = i / 26 * S; for (let k = 0; k <= S; k += 8) x.lineTo(k, y0 + Math.sin(k / S * 6.283 * 2 + i) * 4); x.stroke(); }
      speckle(x, S, S, 1500, ['#c9bda7', '#f2ece0', '#b5a68b'], .4, 1.4, rnd, .3, .8);
    } else {
      speckle(x, S, S, 2600, ['#b9b9b9', '#ececec', '#a5a5a5', '#ffffff', '#c7c7c7'], .6, 3.2, rnd, .25, .7);
      if (kind === 'grass') for (let i = 0; i < 2500; i++) { x.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.22)' : 'rgba(0,0,0,.16)'; x.lineWidth = 1; const px = rnd() * S, py = rnd() * S; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 3, py - 2 - rnd() * 5); x.stroke(); }
      if (kind === 'rock') speckle(x, S, S, 400, ['#8a8a8a', '#f0f0f0'], 2, 8, rnd, .15, .35, .5);
    }
    return R.canvasTex(c, true);
  };

  /* Текстура дорожного покрытия: U поперёк, V вдоль (16 м на повтор) */
  R.roadTexture = function (surf, seed) {
    const rnd = R.rng(seed), W = 256, H = 512, c = R.makeCanvas(W, H), x = c.getContext('2d');
    const P = {
      gravel: { base: '#8f7c5f', sp: ['#6f604a', '#a8977a', '#5c5040', '#b9a98d', '#7e6d54'], track: 'rgba(78,64,46,.55)', mid: 'rgba(190,172,140,.35)', edge: 'rgba(170,152,120,.6)' },
      dirt: { base: '#a2573a', sp: ['#8a4630', '#b86a4a', '#743a26', '#c57b58'], track: 'rgba(100,46,28,.5)', mid: 'rgba(200,120,90,.3)', edge: 'rgba(190,110,80,.5)' },
      canyon: { base: '#b98260', sp: ['#9b6648', '#d09a77', '#865640', '#c99070'], track: 'rgba(120,72,48,.5)', mid: 'rgba(220,170,130,.3)', edge: 'rgba(210,160,120,.5)' },
      mud: { base: '#5d4935', sp: ['#3f3124', '#71604b', '#4b3a2a', '#86745c'], track: 'rgba(35,26,18,.65)', mid: 'rgba(120,100,76,.35)', edge: 'rgba(90,74,54,.6)' },
      snow: { base: '#e4eaf0', sp: ['#ffffff', '#cfd8e2', '#f6f8fb', '#bfcad6'], track: 'rgba(150,168,188,.55)', mid: 'rgba(255,255,255,.5)', edge: 'rgba(255,255,255,.75)' },
      sand: { base: '#bf935c', sp: ['#a9804e', '#d2aa74', '#9a7243', '#dcb886'], track: 'rgba(120,86,48,.6)', mid: 'rgba(225,195,150,.3)', edge: 'rgba(235,205,160,.5)' },
      asphalt: { base: '#3c3e42', sp: ['#2e3033', '#4a4d52', '#55585d', '#26282a', '#62656a'], track: 'rgba(24,25,27,.35)', mid: 'rgba(0,0,0,0)', edge: 'rgba(0,0,0,0)' },
      wet: { base: '#2f3134', sp: ['#25272a', '#3c3f43', '#46494e', '#1e2022'], track: 'rgba(15,16,18,.45)', mid: 'rgba(0,0,0,0)', edge: 'rgba(0,0,0,0)' }
    }[surf] || null;
    const p = P || { base: '#888', sp: ['#777', '#999'], track: 'rgba(0,0,0,.3)', mid: 'rgba(0,0,0,0)', edge: 'rgba(0,0,0,0)' };
    x.fillStyle = p.base; x.fillRect(0, 0, W, H);
    speckle(x, W, H, 7000, p.sp, .5, 2.2, rnd, .35, .9);
    const band = (u, w, col) => {
      const g = x.createLinearGradient((u - w) * W, 0, (u + w) * W, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.3, col); g.addColorStop(.7, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect((u - w) * W, 0, w * 2 * W, H);
    };
    band(.5, .12, p.mid);
    band(.29, .085, p.track); band(.71, .085, p.track);
    band(.02, .05, p.edge); band(.98, .05, p.edge);
    if (surf === 'snow') { speckle(x, W, H, 500, ['#ffffff'], .3, .9, rnd, .7, 1); for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(140,160,185,.35)'; x.lineWidth = 1; const u = (rnd() < .5 ? .29 : .71) * W + (rnd() - .5) * 30; x.beginPath(); x.moveTo(u, rnd() * H); x.lineTo(u + (rnd() - .5) * 6, rnd() * H); x.stroke(); } }
    if (surf === 'mud') speckle(x, W, H, 40, ['rgba(40,32,24,.8)', 'rgba(110,120,125,.5)'], 6, 18, rnd, .4, .8, .45);
    if (surf === 'gravel' || surf === 'canyon' || surf === 'dirt') speckle(x, W, H, 260, ['#d8cbb0', '#4c4134'], 1.5, 3.5, rnd, .5, .9);
    if (surf === 'asphalt' || surf === 'wet') {
      speckle(x, W, H, 18, ['rgba(20,21,23,.5)'], 14, 40, rnd, .3, .55, .6);
      x.fillStyle = surf === 'wet' ? '#cfd2d4' : '#e9e9e4';
      x.fillRect(.035 * W, 0, .022 * W, H); x.fillRect((1 - .057) * W, 0, .022 * W, H);
      for (let k = 0; k < 2; k++) x.fillRect(.49 * W, k * H / 2, .02 * W, H * .22);
    }
    return R.canvasTex(c, true);
  };

  /* Мягкий круглый спрайт для частиц */
  R.dotTexture = function () {
    const c = R.makeCanvas(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); return t;
  };

  /* Небо: градиент, солнце, облака, звёзды */
  R.makeSky = function (o) {
    const u = {
      top: { value: R.C(o.top) }, hor: { value: R.C(o.horizon) }, bot: { value: R.C(o.bottom) },
      sunDir: { value: o.sunDir.clone().normalize() }, sunCol: { value: R.C(o.sunColor) },
      stars: { value: o.stars || 0 }, cloud: { value: o.clouds || 0 }, cloudCol: { value: R.C(o.cloudColor || '#ffffff') }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: [
        'uniform vec3 top,hor,bot,sunCol,sunDir,cloudCol;uniform float stars,cloud;varying vec3 vDir;',
        'float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
        'float n3(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}',
        'void main(){vec3 d=normalize(vDir);float h=d.y;',
        'vec3 c=h>0.0?mix(hor,top,pow(clamp(h,0.,1.),0.5)):mix(hor,bot,clamp(-h*5.,0.,1.));',
        'float s=max(dot(d,normalize(sunDir)),0.);',
        'c+=sunCol*(pow(s,900.)*6.0+pow(s,40.)*0.35+pow(s,5.)*0.18);',
        'if(cloud>0.0&&h>0.0){vec2 uv=d.xz/(h+0.12)*1.4;float n=n3(vec3(uv*1.1,0.))*0.55+n3(vec3(uv*2.6,1.7))*0.3+n3(vec3(uv*6.3,3.1))*0.15;',
        'float cl=smoothstep(0.5,0.86,n)*cloud*smoothstep(0.0,0.2,h);c=mix(c,cloudCol+sunCol*pow(s,3.)*0.25,cl*0.9);}',
        'if(stars>0.0&&h>0.0){vec3 q=floor(d*320.);float st=step(0.9972,hash(q))*hash(q+3.1);c+=vec3(st)*stars*smoothstep(0.,0.25,h);}',
        'gl_FragColor=linearToOutputTexel(vec4(c,1.0));}'
      ].join('\n')
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), mat);
    m.renderOrder = -10; m.frustumCulled = false;
    return m;
  };

  /* Слияние геометрий в одну с цветами вершин */
  R.merge = function (parts) {
    let n = 0;
    const gs = parts.map(p => {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      if (p.m) g.applyMatrix4(p.m);
      n += g.attributes.position.count; return g;
    });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    let o = 0;
    gs.forEach((g, i) => {
      const cnt = g.attributes.position.count, c = parts[i].c, jit = parts[i].jit || 0;
      pos.set(g.attributes.position.array, o * 3);
      if (!g.attributes.normal) g.computeVertexNormals();
      nor.set(g.attributes.normal.array, o * 3);
      for (let k = 0; k < cnt; k++) {
        const j = jit ? 1 + (Math.sin((o + k) * 12.9898) * 0.5) * jit : 1;
        col[(o + k) * 3] = c.r * j; col[(o + k) * 3 + 1] = c.g * j; col[(o + k) * 3 + 2] = c.b * j;
      }
      o += cnt; g.dispose();
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    G.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    G.setAttribute('color', new THREE.BufferAttribute(col, 3));
    G.computeBoundingSphere();
    return G;
  };

  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  R.mat = (x, y, z, rx, ry, rz, sx, sy, sz) => {
    _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
    return new THREE.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
  };

  /* Трубка-цилиндр между двумя точками */
  R.tube = function (a, b, r, mat, seg) {
    const d = new THREE.Vector3().subVectors(b, a), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg || 8), mat);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };
  R.setTube = function (m, a, b) {
    const d = _v.subVectors(b, a), len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(_s.set(0, 1, 0), d.normalize());
  };
})();
