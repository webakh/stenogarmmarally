'use strict';
/* Игра: экраны, гараж, заезд, камеры, HUD, частицы */
(function () {
  const R = window.R;
  const $ = id => document.getElementById(id);
  const V = () => new THREE.Vector3();

  const QUALITY = {
    low: { cell: 6, margin: 190, far: 480, trees: .38, shadows: false, shadowSize: 1024, treeShadows: false, pr: 1, fx: .5, low: true },
    mid: { cell: 5, margin: 230, far: 620, trees: .65, shadows: true, shadowSize: 1024, treeShadows: false, pr: 1.25, fx: .8, low: false },
    high: { cell: 4, margin: 260, far: 760, trees: 1, shadows: true, shadowSize: 2048, treeShadows: true, pr: 2, fx: 1, low: false }
  };
  const defaults = { quality: 'auto', voice: true, notesUI: true, vol: .8, auto: true, assist: true, cam: 'chase', touch: 'buttons', units: 'kmh', steerSens: 1.25, voiceName: '', voiceStyle: 'pro' };
  const settings = Object.assign({}, defaults, R.store.get('settings', {}));
  const saveSettings = () => R.store.set('settings', settings);
  const qKey = () => settings.quality === 'auto' ? (R.isMobile ? 'low' : 'mid') : settings.quality;

  const canvas = $('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !R.isMobile, powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  R.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const camera = new THREE.PerspectiveCamera(60, 1, .05, 1000);
  const audio = new R.Audio(); audio.setVol(settings.vol);
  const input = new R.Input(); input.bindTouch($('ui'));

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, QUALITY[qKey()].pr));
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    document.body.classList.toggle('portrait', h > w);
  }
  addEventListener('resize', resize);

  /* ---------- Гараж ---------- */
  const garage = new THREE.Scene();
  let garageEnv;
  {
    const sk = R.makeSky({ top: '#0e0f11', horizon: '#24272c', bottom: '#24272c', sunDir: new THREE.Vector3(.4, .6, .5), sunColor: '#1a1b1e', clouds: 0 });
    sk.scale.setScalar(60); garage.add(sk);
    const es = new THREE.Scene();
    const box = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), new THREE.MeshBasicMaterial({ color: R.C('#22252a'), side: THREE.BackSide })); box.position.y = 5; es.add(box);
    [[-6, 8, 0], [6, 8, 0], [0, 8, -7], [0, 8, 7]].forEach(p => { const l = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5), side: THREE.DoubleSide })); l.position.set(p[0], p[1], p[2]); l.rotation.x = Math.PI / 2; es.add(l); });
    const pm = new THREE.PMREMGenerator(renderer); garageEnv = pm.fromScene(es, .03).texture; pm.dispose();
    garage.environment = garageEnv;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: R.C('#2a2d33'), roughness: .55, metalness: .2 }));
    floor.receiveShadow = true; garage.add(floor);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.3, .08, 64), new THREE.MeshStandardMaterial({ color: R.C('#3a3e45'), roughness: .35, metalness: .5 }));
    disc.position.y = .04; disc.receiveShadow = true; garage.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.25, .025, 6, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: R.C('#ff3b2f') })); ring.position.y = .085; garage.add(ring);
    garage.add(new THREE.HemisphereLight(R.C('#dfe6f0'), R.C('#30333a'), .4));
    const key = new THREE.SpotLight(R.C('#ffffff'), 2.2, 40, .55, .6); key.position.set(5, 9, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); garage.add(key);
    const rim = new THREE.SpotLight(R.C('#ff7a5a'), 1.1, 30, .35, .8); rim.position.set(-6, 5, -7); garage.add(rim);
    const fill = new THREE.SpotLight(R.C('#bcd2ff'), .9, 30, .4, .8); fill.position.set(-7, 6, 6); garage.add(fill);
    garage.fog = new THREE.Fog(0, 14, 45); garage.fog.color.copy(R.C('#24272c'));
  }
  const turntable = new THREE.Group(); garage.add(turntable);
  let garageCar = null, garageAngle = .6, garageDrag = null;
  function showGarageCar(spec) {
    if (garageCar) turntable.remove(garageCar.root);
    garageCar = R.buildCar(spec, garageEnv);
    garageCar.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    turntable.add(garageCar.root);
    const s = spec.shape === 'truck' ? .62 : 1; turntable.scale.setScalar(s);
  }
  canvas.addEventListener('pointerdown', e => { if (game.state === 'menu') garageDrag = e.clientX; });
  addEventListener('pointermove', e => { if (garageDrag != null) { garageAngle += (e.clientX - garageDrag) * .008; garageDrag = e.clientX; } });
  addEventListener('pointerup', () => garageDrag = null);

  /* ---------- Частицы ---------- */
  function Particles(n) {
    const g = new THREE.BufferGeometry();
    this.n = n; this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.grow = new Float32Array(n); this.a0 = new Float32Array(n); this.i = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: R.dotTexture() }, scale: { value: 400 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aSize;attribute float aAlpha;attribute vec3 color;varying float vA;varying vec3 vC;uniform float scale;void main(){vA=aAlpha;vC=color;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSize*scale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D map;varying float vA;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=linearToOutputTexel(vec4(vC,t.a*vA));}'
    });
    this.mesh = new THREE.Points(g, mat); this.mesh.frustumCulled = false; this.geo = g; this.mat = mat;
  }
  Particles.prototype = {
    emit(p, v, col, size, life, grow, a) {
      const i = this.i; this.i = (this.i + 1) % this.n;
      this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
      this.vel[i * 3] = v.x; this.vel[i * 3 + 1] = v.y; this.vel[i * 3 + 2] = v.z;
      this.col[i * 3] = col.r; this.col[i * 3 + 1] = col.g; this.col[i * 3 + 2] = col.b;
      this.size[i] = size; this.life[i] = 0; this.max[i] = life; this.grow[i] = grow; this.a0[i] = a;
    },
    update(dt) {
      for (let i = 0; i < this.n; i++) {
        if (this.max[i] <= 0) { this.alpha[i] = 0; continue; }
        const l = this.life[i] += dt, t = l / this.max[i];
        if (t >= 1) { this.max[i] = 0; this.alpha[i] = 0; continue; }
        const dr = Math.exp(-dt * 1.6);
        this.vel[i * 3] *= dr; this.vel[i * 3 + 2] *= dr; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * dr - .6 * dt;
        this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
        this.size[i] += this.grow[i] * dt;
        this.alpha[i] = this.a0[i] * Math.min(1, t * 6) * (1 - t);
      }
      ['position', 'aSize', 'aAlpha', 'color'].forEach(k => this.geo.attributes[k].needsUpdate = true);
    },
    clear() { this.max.fill(0); this.alpha.fill(0); }
  };

  /* ---------- Игра ---------- */
  const game = R.game = {
    state: 'menu', carIdx: Math.max(0, R.CARS.findIndex(c => c.id === R.store.get('car', 'gr1'))), stageIdx: Math.max(0, R.STAGES.findIndex(s => s.id === R.store.get('stage', 'lakes'))),
    world: null, car: null, veh: null, cam: settings.cam, t: 0, resets: 0
  };
  const CAMS = ['chase', 'far', 'hood', 'cockpit', 'bumper'];
  const CAM_NAMES = { chase: 'Камера: сзади', far: 'Камера: дальняя', hood: 'Камера: капот', cockpit: 'Камера: салон', bumper: 'Камера: бампер' };

  /* экраны */
  function show(id) {
    document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id));
    document.body.dataset.screen = id;
  }
  function overlay(id, on) { $(id).classList.toggle('on', on); }

  /* ---------- Список машин ---------- */
  function renderCars() {
    $('car-strip').innerHTML = R.CARS.map((c, i) => '<button class="chip' + (i === game.carIdx ? ' sel' : '') + '" data-car="' + i + '"><span class="sw" style="background:linear-gradient(90deg,' + c.paint.body + ' 0 55%,' + c.paint.sec + ' 55% 80%,' + c.paint.acc + ' 80%)"></span><b>' + c.name + '</b><small>' + c.cls + '</small></button>').join('');
    const c = R.CARS[game.carIdx], P = c.phys;
    $('ci-cls').textContent = c.cls + ' · ' + (P.drive === 'AWD' ? 'полный привод' : P.drive === 'RWD' ? 'задний привод' : 'передний привод');
    $('ci-name').textContent = c.name;
    $('ci-proto').textContent = 'Прообраз: ' + c.proto;
    const stat = (lab, val, f) => '<div class="st"><span>' + lab + '</span><b>' + val + '</b><i><em style="width:' + Math.round(R.clamp(f, .04, 1) * 100) + '%"></em></i></div>';
    const pw = P.hp / (P.mass / 1000);
    $('ci-stats').innerHTML = stat('Мощность', P.hp + ' л.с.', P.hp / 1000 * 1.6) + stat('Масса', P.mass.toLocaleString('ru') + ' кг', 1 - (P.mass - 900) / 9000 * 1.2) + stat('Мощность / масса', Math.round(pw) + ' л.с./т', pw / 450) + stat('Макс. скорость', Math.round(P.vmax * 3.6) + ' км/ч', (P.vmax - 35) / 25) + stat('Сцепление шин', Math.round(P.grip * 100) + '%', (P.grip - .8) / .2);
    const best = Object.entries(R.store.get('best', {})).filter(([k, v]) => v.car === c.id).length;
    $('ci-note').textContent = best ? 'Рекордов на этой машине: ' + best : '';
    const el = $('car-strip').children[game.carIdx]; if (el) el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    showGarageCar(c);
  }
  $('car-strip').addEventListener('click', e => { const b = e.target.closest('[data-car]'); if (b) { game.carIdx = +b.dataset.car; renderCars(); } });

  /* ---------- Список этапов ---------- */
  const TIME_RU = { day: 'день', overcast: 'пасмурно', evening: 'вечер', sunset: 'закат', golden: 'золотой час', night: 'ночь' };
  const W_RU = { clear: '', rain: ' · дождь', snow: ' · снег' };
  const BIOME_BG = {
    forest: ['#2f5a3a', '#86a66a'], taiga: ['#1f3b2b', '#5c7a5a'], autumn: ['#7a4a1c', '#e0a23a'], winter: ['#8fb0cc', '#eef3f8'], desert: ['#c9873e', '#f2d49a'],
    canyon: ['#7a2e1a', '#e08a52'], mountain: ['#2a5a7a', '#8fbf9a'], wet: ['#2c3a33', '#7d8f86'], savanna: ['#8a5a22', '#e6bf6a']
  };
  const pathCache = {};
  function stageSvg(st) {
    if (!pathCache[st.id]) {
      const P = R.genPath(st); let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
      for (let i = 0; i < P.n; i++) { mnx = Math.min(mnx, P.x[i]); mxx = Math.max(mxx, P.x[i]); mnz = Math.min(mnz, P.z[i]); mxz = Math.max(mxz, P.z[i]); }
      const sc = 86 / Math.max(mxx - mnx, mxz - mnz); let d = '';
      for (let i = 0; i < P.n; i += 4) d += (i ? 'L' : 'M') + ((P.x[i] - mnx) * sc + 7 + (86 - (mxx - mnx) * sc) / 2).toFixed(1) + ' ' + ((P.z[i] - mnz) * sc + 7 + (86 - (mxz - mnz) * sc) / 2).toFixed(1);
      const e = P.n - 1;
      pathCache[st.id] = { d, s: [(P.x[0] - mnx) * sc + 7 + (86 - (mxx - mnx) * sc) / 2, (P.z[0] - mnz) * sc + 7 + (86 - (mxz - mnz) * sc) / 2], e: [(P.x[e] - mnx) * sc + 7 + (86 - (mxx - mnx) * sc) / 2, (P.z[e] - mnz) * sc + 7 + (86 - (mxz - mnz) * sc) / 2], len: P.len };
    }
    const c = pathCache[st.id];
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + c.d + '" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="5" stroke-linejoin="round"/><path d="' + c.d + '" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="' + c.s[0] + '" cy="' + c.s[1] + '" r="3.4" fill="#2bd46a"/><circle cx="' + c.e[0] + '" cy="' + c.e[1] + '" r="3.4" fill="#ff3b2f"/></svg>';
  }
  function renderStages() {
    const best = R.store.get('best', {});
    $('stage-grid').innerHTML = R.STAGES.map((st, i) => {
      const bg = BIOME_BG[st.biome], b = best[st.id], len = (st.len / 1000).toFixed(1).replace('.', ',');
      return '<button class="stage' + (i === game.stageIdx ? ' sel' : '') + '" data-stage="' + i + '" style="--a:' + bg[0] + ';--b:' + bg[1] + '">' + stageSvg(st) +
        '<div class="sinfo"><b>' + st.name + '</b><small>' + R.SURF[st.surf].name + ' · ' + len + ' км · ' + TIME_RU[st.time] + W_RU[st.weather] + '</small><p>' + st.desc + '</p>' +
        '<span class="rec">' + (b ? 'Рекорд ' + R.fmtTime(b.t) + ' · ' + R.carById(b.car).name : 'Рекорда нет') + '</span></div></button>';
    }).join('');
  }
  $('stage-grid').addEventListener('click', e => {
    const b = e.target.closest('[data-stage]'); if (!b) return;
    if (game.stageIdx === +b.dataset.stage && e.detail > 1) { startRace(); return; }
    game.stageIdx = +b.dataset.stage; document.querySelectorAll('.stage').forEach((s, i) => s.classList.toggle('sel', i === game.stageIdx));
  });

  /* ---------- Настройки ---------- */
  function renderSettings() {
    const seg = (key, opts) => '<div class="seg" data-key="' + key + '">' + opts.map(([v, l]) => '<button data-v="' + v + '" class="' + (String(settings[key]) === String(v) ? 'on' : '') + '">' + l + '</button>').join('') + '</div>';
    $('set-body').innerHTML =
      '<label>Графика</label>' + seg('quality', [['auto', 'Авто'], ['low', 'Низкая'], ['mid', 'Средняя'], ['high', 'Высокая']]) +
      '<label>Голос штурмана</label>' + seg('voice', [[true, 'Включён'], [false, 'Выключен']]) +
      '<label>Подсказки на экране</label>' + seg('notesUI', [[true, 'Показывать'], [false, 'Скрыть']]) +
      '<label>Коробка передач</label>' + seg('auto', [[true, 'Автомат'], [false, 'Ручная (Q / E)']]) +
      '<label>Помощники (ABS, ТКС, контрруление)</label>' + seg('assist', [[true, 'Включены'], [false, 'Симулятор']]) +
      '<label>Руление на телефоне</label>' + seg('touch', [['buttons', 'Кнопки'], ['swipe', 'Свайп-руль']]) +
      '<label>Голос штурмана: диктор</label><div class="vrow"><select id="set-vname">' + voiceOptions() + '</select><button class="btn ghost sm" id="set-vtest" type="button">Прослушать</button></div>' +
      '<label>Манера штурмана</label>' + seg('voiceStyle', [['pro', 'Быстрая, как в WRC'], ['calm', 'Спокойная']]) +
      '<label>Чувствительность руля: <b id="sens-v">' + Math.round(settings.steerSens * 100) + '%</b></label><input type="range" id="set-sens" min="0.5" max="2" step="0.05" value="' + settings.steerSens + '">' +
      '<label>Громкость</label><input type="range" id="set-vol" min="0" max="1" step="0.05" value="' + settings.vol + '">';
    $('set-vol').addEventListener('input', e => { settings.vol = +e.target.value; audio.setVol(settings.vol); if (codriver) codriver.opts.vol = settings.vol; saveSettings(); });
    $('set-sens').addEventListener('input', e => { settings.steerSens = +e.target.value; $('sens-v').textContent = Math.round(settings.steerSens * 100) + '%'; input.sens = settings.steerSens; saveSettings(); });
    $('set-vname').addEventListener('change', e => { settings.voiceName = e.target.value; saveSettings(); applySettings(); getCodriver().preview(); });
    $('set-vtest').addEventListener('click', () => getCodriver().preview());
  }
  function voiceOptions() {
    const vs = R.CoDriver.voices(), cur = settings.voiceName;
    const esc = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return '<option value="">Авто (лучший мужской голос)</option>' + vs.map(v => '<option value="' + esc(v.name) + '"' + (v.name === cur ? ' selected' : '') + '>' + esc(v.label) + '</option>').join('');
  }
  function getCodriver() {
    if (!codriver) codriver = new R.CoDriver([], { voice: settings.voice, vol: settings.vol, voiceName: settings.voiceName, style: settings.voiceStyle });
    return codriver;
  }
  if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', () => { if ($('s-settings').classList.contains('on')) renderSettings(); });
  $('set-body').addEventListener('click', e => {
    const b = e.target.closest('.seg button'); if (!b) return;
    const key = b.parentNode.dataset.key; let v = b.dataset.v; if (v === 'true') v = true; else if (v === 'false') v = false;
    settings[key] = v; saveSettings(); renderSettings(); applySettings();
  });
  function applySettings() {
    resize();
    document.body.classList.toggle('touchdev', R.isTouch);
    document.body.classList.toggle('swipe', settings.touch === 'swipe');
    document.body.classList.toggle('manual', !settings.auto);
    document.body.classList.toggle('nonotes', !settings.notesUI);
    input.sens = settings.steerSens;
    if (codriver) { codriver.opts.voice = settings.voice; codriver.opts.style = settings.voiceStyle; codriver.setVoice(settings.voiceName); if (!settings.voice) codriver.reset(); }
  }

  /* ---------- Действия ---------- */
  let settingsFrom = 's-menu';
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    audio.init();
    const a = b.dataset.act;
    if (a === 'play') { show('s-cars'); renderCars(); }
    else if (a === 'quick') startRace();
    else if (a === 'back-menu') { show('s-menu'); }
    else if (a === 'to-stages') { R.store.set('car', R.CARS[game.carIdx].id); show('s-stages'); renderStages(); }
    else if (a === 'back-cars') { show('s-cars'); renderCars(); }
    else if (a === 'car-prev') { game.carIdx = (game.carIdx + R.CARS.length - 1) % R.CARS.length; renderCars(); }
    else if (a === 'car-next') { game.carIdx = (game.carIdx + 1) % R.CARS.length; renderCars(); }
    else if (a === 'start') startRace();
    else if (a === 'settings') { settingsFrom = game.state === 'paused' ? 'pause' : 'menu'; renderSettings(); overlay('s-settings', true); }
    else if (a === 'close-settings') overlay('s-settings', false);
    else if (a === 'help') overlay('s-help', true);
    else if (a === 'close-help') overlay('s-help', false);
    else if (a === 'pause') pause(true);
    else if (a === 'resume') pause(false);
    else if (a === 'restart') { overlay('s-pause', false); overlay('s-finish', false); startRace(); }
    else if (a === 'next-stage') { overlay('s-finish', false); game.stageIdx = (game.stageIdx + 1) % R.STAGES.length; startRace(); }
    else if (a === 'quit') quit();
    else if (a === 'cam') cycleCam();
    else if (a === 'reset') resetToRoad(true);
    else if (a === 'fullscreen') { const d = document.documentElement; try { if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen).call(d).catch(() => { }); else document.exitFullscreen(); } catch (er) { } }
  });

  function quit() {
    overlay('s-pause', false); overlay('s-finish', false);
    if (codriver) codriver.reset();
    disposeWorld();
    game.state = 'menu'; show('s-menu'); renderCars(); show('s-menu');
    audio.suspend(false); if (audio.eng) audio.eng.gain.value = 0;
  }
  function pause(on) {
    if (game.state !== 'race' && game.state !== 'countdown' && game.state !== 'paused') return;
    if (on && game.state !== 'paused') { game.prevState = game.state; game.state = 'paused'; overlay('s-pause', true); audio.suspend(true); try { speechSynthesis.pause(); } catch (e) { } }
    else if (!on && game.state === 'paused') { game.state = game.prevState; overlay('s-pause', false); overlay('s-settings', false); audio.suspend(false); try { speechSynthesis.resume(); } catch (e) { } }
  }
  function cycleCam() { game.cam = CAMS[(CAMS.indexOf(game.cam) + 1) % CAMS.length]; settings.cam = game.cam; saveSettings(); flash(CAM_NAMES[game.cam], 1.2); applyCam(); }
  function applyCam() { if (game.car) game.car.setCockpit(game.cam === 'cockpit'); camInit = true; }

  /* ---------- Загрузка заезда ---------- */
  let codriver = null, parts = null, camInit = true, headL = null, podL = null;
  function disposeWorld() {
    if (!game.world) return;
    game.world.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
    if (game.world.env) game.world.env.dispose();
    game.world = null; game.car = null; game.veh = null;
  }
  const TIPS = ['Слушайте штурмана: цифра — скорость поворота, 6 — почти прямо, 1 — очень медленно.', 'Ручник (Пробел) помогает развернуть машину в шпильке.', '«Не резать» — на внутренней стороне поворота камни.', 'На снегу и в грязи тормозите раньше: сцепление вдвое ниже асфальта.', 'Камера «салон» — клавиша C. Там же руль, приборы и штурман.', 'Застряли? Клавиша R вернёт на трассу (+5 с).'];
  async function startRace() {
    audio.init();
    overlay('s-pause', false); overlay('s-finish', false);
    disposeWorld();
    const spec = R.CARS[game.carIdx], st = R.STAGES[game.stageIdx];
    R.store.set('car', spec.id); R.store.set('stage', st.id);
    game.state = 'loading'; show('s-load');
    $('ld-name').textContent = st.name; $('ld-sub').textContent = spec.name + ' · ' + R.SURF[st.surf].name + ' · ' + (st.len / 1000).toFixed(1).replace('.', ',') + ' км';
    $('ld-tip').textContent = TIPS[(Math.random() * TIPS.length) | 0];
    const prog = (p, msg) => { $('ld-bar').style.width = Math.round(p * 100) + '%'; $('ld-msg').textContent = msg; };
    const Q = QUALITY[qKey()];
    getCodriver();
    codriver.reset(); codriver.unlock();
    let world;
    try { world = await R.buildWorld(st, Q, renderer, prog); }
    catch (err) { console.error(err); $('ld-msg').textContent = 'Ошибка загрузки: ' + err.message; return; }
    game.world = world;
    prog(.97, 'Готовим машину');
    await new Promise(r => setTimeout(r, 0));
    const car = R.buildCar(spec, world.env);
    car.root.traverse(o => { if (o.isMesh && o.castShadow) o.castShadow = Q.shadows; });
    const holder = new THREE.Group(); holder.add(car.root); world.scene.add(holder);
    const veh = new R.Vehicle(spec, car);
    car.root.position.copy(veh.cg).multiplyScalar(-1);
    car.holder = holder;
    game.car = car; game.veh = veh;
    car.setLights(world.night || world.st.weather !== 'clear');
    // фары ночью
    headL = null;
    if (world.night || st.weather === 'rain' || st.weather === 'snow') {
      headL = new THREE.SpotLight(R.C('#fff4dc'), world.night ? 3.2 : 1.4, world.night ? 140 : 80, .55, .5, 1.2);
      headL.position.set(0, .2, -car.spec.dims.L / 2 + veh.cg.z); holder.add(headL); holder.add(headL.target); headL.target.position.set(0, -2.5, -40);
      if (spec.pod && world.night) { podL = new THREE.SpotLight(R.C('#fff8e8'), 2.2, 200, .32, .6, 1.2); podL.position.set(0, .4, -car.spec.dims.L / 2); holder.add(podL); holder.add(podL.target); podL.target.position.set(0, -1, -90); }
    }
    parts = new Particles(Math.round(700 * Q.fx)); world.scene.add(parts.mesh);
    parts.mat.uniforms.scale.value = innerHeight * .8;
    codriver.notes = world.notes; codriver.reset();
    codriver.onCall = nt => { game.lastCalled = nt.id; };
    // старт
    const T = world.track, si = Math.round(T.startS / T.ds) - 6;
    const g = {}; world.ground(T.x[si], T.z[si], g);
    veh.place(T.x[si], g.h, T.z[si], T.hd[si]);
    for (let i = 0; i < 30; i++) veh.step(1 / 60, { steer: 0, throttle: 0, brake: 1, hb: true }, world, true, false);
    game.track = T; game.trackIdx = si; game.t = 0; game.resets = 0; game.penalty = 0; game.splits = [null, null]; game.splitShown = 0;
    game.topSpeed = 0; game.dist = 0; game.lastCalled = -1; game.flipT = 0; game.offT = 0; game.dirt = 0; game.wrongT = 0;
    game.best = R.store.get('best', {})[st.id] || null;
    game.bestSplits = R.store.get('splits', {})[st.id + '|' + spec.id] || null;
    game.cam = settings.cam; applyCam();
    $('h-stage').textContent = st.name;
    buildMinimap();
    renderNotes(true);
    show('s-hud'); applySettings();
    game.state = 'countdown'; game.count = 3.6; game.countShown = 4;
    camera.fov = 60; camera.far = world.fogFar + 60; camera.updateProjectionMatrix();
    // первая подсказка во время отсчёта
    setTimeout(() => { if (game.state === 'countdown' && settings.voice) codriver.update(T.startS, 0); }, 900);
  }

  /* ---------- Мини-карта ---------- */
  let mm = null;
  function buildMinimap() {
    const T = game.track; mm = { pts: [] };
    for (let i = 0; i < T.n; i += 3) mm.pts.push([T.x[i], T.z[i]]);
  }
  function drawMinimap(pos, hd) {
    const c = $('minimap'), x = c.getContext('2d'), W = c.width, H = c.height, sc = W / 520;
    x.clearRect(0, 0, W, H);
    x.save(); x.translate(W / 2, H * .62); x.rotate(-hd - Math.PI / 2);
    x.lineJoin = 'round'; x.lineCap = 'round';
    const path = (from, to) => { x.beginPath(); for (let i = from; i < to; i++) { const p = mm.pts[i]; const px = (p[0] - pos.x) * sc, pz = (p[1] - pos.z) * sc; i === from ? x.moveTo(px, pz) : x.lineTo(px, pz); } x.stroke(); };
    const ci = Math.floor(game.trackIdx / 3);
    x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 9; path(0, mm.pts.length);
    x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 5; path(0, ci + 1);
    x.strokeStyle = '#ffffff'; x.lineWidth = 5; path(ci, mm.pts.length);
    const T = game.track, fi = Math.floor(T.finishS / T.ds / 3);
    if (mm.pts[fi]) { x.fillStyle = '#ff3b2f'; x.beginPath(); x.arc((mm.pts[fi][0] - pos.x) * sc, (mm.pts[fi][1] - pos.z) * sc, 6, 0, 6.283); x.fill(); }
    x.restore();
    x.fillStyle = '#ff3b2f'; x.beginPath(); x.moveTo(W / 2, H * .62 - 9); x.lineTo(W / 2 + 7, H * .62 + 7); x.lineTo(W / 2, H * .62 + 3); x.lineTo(W / 2 - 7, H * .62 + 7); x.closePath(); x.fill();
  }

  /* ---------- Подсказки на экране ---------- */
  let notesKey = '';
  function renderNotes(force, s) {
    const w = game.world; if (!w) return;
    const N = w.notes; let i = 0; s = s == null ? w.track.startS : s;
    while (i < N.length && N[i].s1 < s) i++;
    const list = N.slice(i, i + 3), key = list.map(n => n.id).join(',') + '|' + game.lastCalled;
    if (!force && key === notesKey) return;
    notesKey = key;
    $('notes').innerHTML = list.map((nt, k) => {
      const sev = nt.type === 'corner' ? (nt.grade <= 1 ? ' hot' : nt.grade <= 3 ? ' warm' : '') : nt.type === 'jump' ? ' warm' : '';
      const num = nt.type === 'corner' && nt.grade > 0 ? '<span class="num">' + nt.grade + '</span>' : '';
      const mods = (nt.caution ? ['!'] : []).concat(nt.mods).map(m => '<em>' + m + '</em>').join('');
      const tail = nt.into ? '<span class="link">в</span>' : nt.dist ? '<span class="link">' + nt.dist + '</span>' : '';
      return '<div class="note' + (k === 0 ? ' cur' : '') + sev + (nt.id <= game.lastCalled ? ' called' : '') + '"><div class="ic">' + R.noteIcon(nt) + num + '</div><div class="nt"><b>' + R.noteLabel(nt) + '</b><span>' + mods + '</span></div>' + tail + (k === 0 ? '<i class="dm" id="note-dist"></i>' : '') + '</div>';
    }).join('');
  }

  /* ---------- Сообщения ---------- */
  let flashT = 0;
  function flash(text, t, cls) { const el = $('h-msg'); el.textContent = text; el.className = 'msg on ' + (cls || ''); flashT = t || 1.6; }

  /* ---------- Сброс на трассу ---------- */
  function resetToRoad(manual) {
    if (game.state !== 'race' && game.state !== 'countdown') return;
    const w = game.world, T = w.track, veh = game.veh;
    let i = Math.max(Math.round(T.startS / T.ds) - 6, game.trackIdx - 4);
    const g = {}; w.ground(T.x[i], T.z[i], g);
    veh.place(T.x[i], g.h, T.z[i], T.hd[i]);
    if (game.state === 'race') { game.penalty += 5; game.resets++; flash('Возврат на трассу · +5 с', 1.6, 'warn'); }
    parts.clear();
  }

  /* ---------- Финиш ---------- */
  function finishRace() {
    game.state = 'finished';
    const st = R.STAGES[game.stageIdx], spec = R.CARS[game.carIdx], total = game.t + game.penalty;
    const best = R.store.get('best', {}), prev = best[st.id];
    const rec = !prev || total < prev.t;
    if (rec) { best[st.id] = { t: total, car: spec.id }; R.store.set('best', best); }
    const sp = R.store.get('splits', {}), key = st.id + '|' + spec.id;
    if (!sp[key] || total < sp[key].t) { sp[key] = { t: total, s: game.splits }; R.store.set('splits', sp); }
    const avg = (game.track.finishS - game.track.startS) / Math.max(1, game.t) * 3.6;
    $('f-title').textContent = rec ? 'Новый рекорд этапа' : 'Финиш';
    $('f-time').textContent = R.fmtTime(total);
    $('f-sub').textContent = st.name + ' · ' + spec.name;
    $('f-stats').innerHTML = [['Чистое время', R.fmtTime(game.t)], ['Штраф', game.penalty ? '+' + game.penalty + ' с' : 'нет'], ['Средняя скорость', Math.round(avg) + ' км/ч'], ['Максимальная', Math.round(game.topSpeed) + ' км/ч'], ['Повреждения', Math.round(game.veh.damage) + '%'], ['Рекорд этапа', prev ? R.fmtTime(Math.min(prev.t, total)) + (rec ? '' : ' · ' + R.carById(prev.car).name) : R.fmtTime(total)]].map(([a, b]) => '<div><span>' + a + '</span><b>' + b + '</b></div>').join('');
    $('f-delta').textContent = prev ? (rec ? '−' + (prev.t - total).toFixed(2) + ' с к прошлому рекорду' : '+' + (total - prev.t).toFixed(2) + ' с до рекорда') : 'Первое прохождение';
    $('f-delta').className = 'delta ' + (rec ? 'good' : 'bad');
    setTimeout(() => overlay('s-finish', true), 1400);
    if (settings.voice && codriver) codriver.say(rec ? 'Финиш! Новый рекорд!' : 'Финиш!', null);
  }

  /* ---------- Камеры ---------- */
  const camPos = V(), camLook = V(), tmpV = V(), tmpQ = new THREE.Quaternion();
  let shake = 0, lookYaw = 0;
  function updateCamera(dt) {
    const veh = game.veh, car = game.car; if (!veh) return;
    const q = veh.q, fwd = V().set(0, 0, -1).applyQuaternion(q), up = V().set(0, 1, 0).applyQuaternion(q);
    const sp = veh.vel.length();
    const truck = veh.spec.shape === 'truck';
    const mode = game.cam;
    if (mode === 'chase' || mode === 'far') {
      const flat = V().set(fwd.x, 0, fwd.z).normalize();
      const vdir = V().set(veh.vel.x, 0, veh.vel.z);
      if (vdir.length() > 4 && veh.vf > 0) { vdir.normalize(); flat.lerp(vdir, .35).normalize(); }
      const dist = (mode === 'far' ? 9.5 : 6.4) * (truck ? 1.7 : 1), hgt = (mode === 'far' ? 3.3 : 2.1) * (truck ? 1.6 : 1);
      const target = V().copy(veh.pos).addScaledVector(flat, -dist); target.y += hgt;
      const g = {}; game.world.ground(target.x, target.z, g); target.y = Math.max(target.y, g.h + 1.2);
      if (camInit) { camPos.copy(target); camInit = false; }
      camPos.x = R.damp(camPos.x, target.x, 7, dt); camPos.z = R.damp(camPos.z, target.z, 7, dt); camPos.y = R.damp(camPos.y, target.y, 5, dt);
      camera.position.copy(camPos);
      camLook.copy(veh.pos).addScaledVector(flat, 4); camLook.y += truck ? 2 : 1;
      camera.up.set(0, 1, 0); camera.lookAt(camLook);
      camera.fov = R.damp(camera.fov, 58 + Math.min(16, sp * .3), 3, dt);
    } else {
      const holder = car.holder;
      let off;
      if (mode === 'cockpit') off = car.eye.clone(); else if (mode === 'hood') off = car.hood.clone(); else off = car.bumper.clone();
      off.sub(veh.cg);
      // голова смещается от перегрузок
      const acc = veh.acc || V();
      if (mode === 'cockpit') { off.x -= R.clamp(acc.x * .006, -.05, .05); off.z += R.clamp(acc.z * .004, -.04, .04); off.y -= R.clamp(acc.y * .003, -.03, .03); }
      camera.position.copy(off).applyQuaternion(q).add(veh.pos);
      if (shake > 0) camera.position.addScaledVector(V().set(Math.random() - .5, Math.random() - .5, Math.random() - .5), shake * .05);
      const yawRate = veh.w.dot(up);
      lookYaw = R.damp(lookYaw, R.clamp(-yawRate * .18, -.35, .35), 4, dt);
      tmpQ.setFromAxisAngle(V().set(0, 1, 0), lookYaw);
      camera.quaternion.copy(q).multiply(tmpQ);
      if (mode === 'cockpit') camera.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V().set(1, 0, 0), -.06));
      camera.fov = R.damp(camera.fov, mode === 'cockpit' ? 68 : 64 + Math.min(12, sp * .25), 3, dt);
    }
    camera.updateProjectionMatrix();
  }

  /* ---------- Кадр заезда ---------- */
  const gq = {};
  let popT = 0, lastGear = 1, dashT = 0, uiT = 0;
  function raceFrame(dt) {
    const w = game.world, veh = game.veh, car = game.car, T = w.track;
    const ev = input.poll(dt, veh.vel.length());
    const inp = { steer: input.steer, throttle: input.throttle, brake: input.brake, hb: input.hb, analog: input.analog, sens: settings.steerSens, shiftUp: false, shiftDown: false };
    ev.forEach(c => {
      if (c === 'KeyC') cycleCam(); else if (c === 'KeyR') resetToRoad(true);
      else if (c === 'KeyE' || c === 'ShiftRight') inp.shiftUp = true; else if (c === 'KeyQ' || c === 'ControlRight') inp.shiftDown = true;
      else if (c === 'Escape' || c === 'KeyP') pause(true);
      else if (c === 'KeyV') { settings.voice = !settings.voice; saveSettings(); applySettings(); flash(settings.voice ? 'Голос штурмана включён' : 'Голос штурмана выключен'); }
      else if (c === 'KeyH') { settings.notesUI = !settings.notesUI; saveSettings(); applySettings(); }
    });
    if (game.state === 'countdown') {
      game.count -= dt;
      const c = Math.ceil(game.count - .6);
      if (c !== game.countShown && c >= 0) { game.countShown = c; $('h-count').textContent = c > 0 ? c : 'СТАРТ'; $('h-count').className = 'count on' + (c === 0 ? ' go' : ''); audio.beep(c > 0 ? 660 : 1320, c > 0 ? .15 : .4); }
      inp.throttle *= .0; inp.brake = 1; inp.hb = true;
      // разрешаем газовать на месте
      veh.rpm = R.lerp(veh.rpm, veh.idle + input.throttle * (veh.P.rpmMax * .75 - veh.idle), .1);
      if (game.count <= .6) { game.state = 'race'; setTimeout(() => $('h-count').classList.remove('on'), 700); }
    }
    const vprev = veh.vel.clone();
    if (game.state === 'race' || game.state === 'finished') {
      if (game.state === 'finished') { inp.throttle = 0; inp.brake = .6; }
      veh.step(dt, inp, w, settings.assist, settings.auto);
    } else veh.step(dt, inp, w, settings.assist, false);
    // ускорение в системе машины (для головы)
    veh.acc = V().subVectors(veh.vel, vprev).divideScalar(Math.max(dt, 1e-3)).applyQuaternion(veh.q.clone().invert());
    // прогресс
    const loc = w.locate(veh.pos.x, veh.pos.z, game.trackIdx);
    if (loc.dist < 40) game.trackIdx = loc.i;
    const s = loc.s, sp = veh.vel.length(), kmh = sp * 3.6;
    if (game.state === 'race') {
      game.t += dt; game.topSpeed = Math.max(game.topSpeed, kmh);
      codriver.update(s, sp);
      // сплиты
      for (let k = 0; k < 2; k++) if (!game.splits[k] && s > T.splits[k] && loc.dist < 20) {
        game.splits[k] = game.t + game.penalty;
        let txt = 'Сплит ' + (k + 1) + ' · ' + R.fmtTime(game.splits[k]);
        let cls = '';
        if (game.bestSplits && game.bestSplits.s && game.bestSplits.s[k]) { const d = game.splits[k] - game.bestSplits.s[k]; txt += '  ' + (d < 0 ? '−' : '+') + Math.abs(d).toFixed(2); cls = d < 0 ? 'good' : 'bad'; }
        flash(txt, 2.2, cls); $('h-split').textContent = txt; $('h-split').className = 'split ' + cls;
      }
      if (s >= T.finishS && loc.dist < T.hw + 6) finishRace();
      // переворот
      const upY = V().set(0, 1, 0).applyQuaternion(veh.q).y;
      if (upY < .35 && sp < 3) { game.flipT += dt; if (game.flipT > 2.2) { game.flipT = 0; resetToRoad(false); } } else game.flipT = 0;
      if (veh.inWater) { game.offT += dt; if (game.offT > 2) { game.offT = 0; resetToRoad(false); } }
      else if (loc.dist > 45) { game.offT += dt; if (game.offT > 4) { game.offT = 0; resetToRoad(false); } } else game.offT = 0;
      // не туда
      const fwd = V().set(0, 0, -1).applyQuaternion(veh.q), hd = T.hd[loc.i];
      if (fwd.x * Math.cos(hd) + fwd.z * Math.sin(hd) < -.5 && veh.vf > 5) { game.wrongT += dt; if (game.wrongT > 1.2) flash('Не туда!', .6, 'warn'); } else game.wrongT = 0;
    }
    // удары
    if (veh.impact > 4) { audio.hit(veh.impact); shake = Math.min(1, veh.impact / 12); }
    veh.impact = 0; shake = Math.max(0, shake - dt * 3);
    // переключение
    if (veh.gear !== lastGear) { audio.shift(); if (car.interior.sh) car.interior.sh.rotation.z = car.interior.shBase + (veh.gear > lastGear ? -.35 : .35); lastGear = veh.gear; }
    if (car.interior.sh) car.interior.sh.rotation.z = R.damp(car.interior.sh.rotation.z, car.interior.shBase, 10, dt);
    // хлопки при сбросе газа
    popT -= dt;
    if (veh.thr < .1 && veh.rpm > veh.P.rpmMax * .55 && popT < 0 && Math.random() < .2 && veh.spec.era !== 'truck') { audio.pop(); car.flame.visible = true; car.flame.material.opacity = 1; popT = .06 + Math.random() * .12; }
    else if (car.flame.visible) { car.flame.material.opacity -= dt * 14; if (car.flame.material.opacity <= 0) car.flame.visible = false; }

    // визуальное обновление машины
    car.holder.position.copy(veh.pos); car.holder.quaternion.copy(veh.q);
    let loose = 0, slip = 0, tarmac = false, grounded = false;
    veh.wheels.forEach((wh, i) => {
      const vw = car.wheels[i];
      vw.pivot.position.y = wh.modelMountY - wh.len;
      vw.pivot.rotation.y = wh.front ? -veh.steerA : 0;
      vw.spin.rotation.x = wh.rot;
      if (!wh.ground) return;
      grounded = true;
      const fx = wh.surf && wh.surf.fx; slip = Math.max(slip, wh.slip);
      if (fx === 'smoke' || fx === 'spray') tarmac = true; else loose += .25;
      // частицы
      const amt = (fx === 'smoke' ? Math.max(0, wh.slip - .35) * 2 : Math.min(1, sp / 25) * .55 + wh.slip * .8) * (wh.front ? .5 : 1);
      if (amt > .05 && Math.random() < amt * dt * 60 * QUALITY[qKey()].fx) {
        const p = wh.contact, back = V().copy(veh.vel).multiplyScalar(-.08);
        let col = w.dustColor, size = .9, life = 1.6, grow = 2.4, a = .45;
        if (fx === 'snow') { col = R.C('#f4f7fb'); size = .7; life = 1.1; grow = 2; a = .7; }
        else if (fx === 'mud') { col = R.C('#4a3a2a'); size = .35; life = .8; grow = .6; a = .9; back.y += 2.5; }
        else if (fx === 'spray') { col = R.C('#c9d2da'); size = .5; life = .7; grow = 2.2; a = .35; }
        else if (fx === 'smoke') { col = R.C('#d8d8d8'); size = .8; life = 1.6; grow = 2.2; a = .35; }
        if (!wh.road && fx === 'dust') a *= 1.2;
        parts.emit(V().copy(p).add(V().set((Math.random() - .5) * .4, .15, (Math.random() - .5) * .4)), back.add(V().set((Math.random() - .5) * 1.2, .6 + Math.random() * 1.2, (Math.random() - .5) * 1.2)), col, size, life, grow, a);
      }
    });
    // грязь на кузове
    game.dirt = Math.min(1, game.dirt + dt * sp * .0004 * (w.st.surf === 'asphalt' ? .15 : 1));
    if ((uiT += dt) > .5) car.setDirt(game.dirt, w.dustColor);
    // салон
    if (game.cam === 'cockpit') {
      const I = car.interior;
      car.updateClip();
      I.wheel.rotation.z = -veh.steerA / veh.P.steer * 2.4;
      I.hb.rotation.z = R.damp(I.hb.rotation.z, I.hbBase + (inp.hb ? -.5 : 0), 14, dt);
      // руки
      I.hands.forEach((h, k) => { const hp = car.shell.worldToLocal(h.getWorldPosition(V())); R.setTube(I.arms[k], hp, I.shoulders[k]); });
      if ((dashT += dt) > .05) { dashT = 0; R.drawDash(I.disp, veh.spec.era === 'modern' ? 'modern' : 'classic', { rpm: veh.rpm, rpmMax: veh.P.rpmMax, kmh, gearTxt: veh.gearTxt }); }
    }
    // стоп-сигналы
    car.M.tail.emissiveIntensity = veh.brk > .1 ? 2.5 : (w.night ? 1 : .35);
    // камера
    updateCamera(dt);
    w.update(dt, camera, veh.pos);
    parts.update(dt);
    audio.update(veh, { cockpit: game.cam === 'cockpit', loose: Math.min(1, loose), tarmac, slip, ground: grounded, paused: false }, dt);
    // HUD
    const shown = game.state === 'race' ? game.t + game.penalty : game.state === 'finished' ? game.t + game.penalty : 0;
    $('h-time').textContent = R.fmtTime(shown);
    const prog = R.clamp((s - T.startS) / (T.finishS - T.startS), 0, 1);
    $('h-prog').style.width = (prog * 100).toFixed(1) + '%';
    $('h-dist').textContent = 'до финиша ' + Math.max(0, (T.finishS - s) / 1000).toFixed(2).replace('.', ',') + ' км';
    $('h-spd').textContent = Math.round(kmh);
    $('h-gear').textContent = veh.gearTxt;
    const rf = R.clamp(veh.rpm / veh.P.rpmMax, 0, 1);
    $('h-rpm').style.strokeDasharray = (rf * 75).toFixed(1) + ' 100';
    document.body.classList.toggle('redline', rf > .93);
    $('h-dmg').style.width = Math.round(veh.damage) + '%';
    if (settings.notesUI) {
      renderNotes(false, s);
      const d = $('note-dist'), N = w.notes; let i = 0; while (i < N.length && N[i].s1 < s) i++;
      if (d && N[i]) d.textContent = Math.max(0, Math.round(N[i].s - s)) + ' м';
    }
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) $('h-msg').classList.remove('on'); }
    if ((game.mmT = (game.mmT || 0) + dt) > .05) { game.mmT = 0; drawMinimap(veh.pos, Math.atan2(V().set(0, 0, -1).applyQuaternion(veh.q).z, V().set(0, 0, -1).applyQuaternion(veh.q).x)); }
    if (!game.noRender) renderer.render(w.scene, camera);
  }

  /* ---------- Главный цикл ---------- */
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(.05, (now - last) / 1000); last = now;
    if (game.state === 'race' || game.state === 'countdown' || game.state === 'finished') { raceFrame(dt); return; }
    if (game.state === 'paused') { const ev = input.poll(0, 0); if (ev.includes('Escape') || ev.includes('KeyP')) pause(false); renderer.render(game.world.scene, camera); return; }
    if (game.state === 'menu' || game.state === 'loading') {
      if (game.state === 'loading') return;
      const ev = input.poll(dt, 0);
      if (document.body.dataset.screen === 's-cars') { if (ev.includes('ArrowLeft')) { game.carIdx = (game.carIdx + R.CARS.length - 1) % R.CARS.length; renderCars(); } if (ev.includes('ArrowRight')) { game.carIdx = (game.carIdx + 1) % R.CARS.length; renderCars(); } if (ev.includes('Enter')) document.querySelector('[data-act="to-stages"]').click(); }
      else if (document.body.dataset.screen === 's-stages' && ev.includes('Enter')) startRace();
      if (garageDrag == null) garageAngle += dt * .25;
      turntable.rotation.y = garageAngle;
      const wide = innerWidth > innerHeight * 1.2, scr = document.body.dataset.screen;
      const cx = scr === 's-menu' && wide ? -2.2 : scr === 's-cars' && wide ? -1.2 : 0;
      camera.fov = innerWidth < 700 ? 52 : 38; camera.far = 200; camera.updateProjectionMatrix();
      camera.position.set(7.4 + cx * .3, 2.5, 7.4 - cx); camera.lookAt(cx * .55, .65, -cx * .55);
      if (garageCar && garageCar.wheels) garageCar.wheels.forEach(w => { if (w.front) w.pivot.rotation.y = Math.sin(now / 1400) * .25; });
      renderer.render(garage, camera);
    }
  }

  // старт
  resize(); applySettings(); renderCars(); show('s-menu');
  $('boot').remove();
  requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'race') pause(true); });
  R.debug = { game, settings, startRace, camera, renderer, input, sim(sec, keys) { game.noRender = true; const k = input.keys; Object.assign(k, keys || {}); for (let t = 0; t < sec; t += 1 / 60) raceFrame(1 / 60); game.noRender = false; } };
})();
