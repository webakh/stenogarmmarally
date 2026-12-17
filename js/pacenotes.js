'use strict';
/* Стенограмма: разметка поворотов по кривизне, голос штурмана, иконки */
(function () {
  const R = window.R;
  const DIST = [30, 50, 70, 100, 150, 200, 250, 300, 400, 500];

  R.makeNotes = function (T, rnd) {
    const n = T.n, ds = T.ds, k = T.k, th = 1 / 380;
    const segs = [];
    let i = 0;
    while (i < n) {
      if (Math.abs(k[i]) < th) { i++; continue; }
      const sg = Math.sign(k[i]); let j = i;
      while (j < n && Math.sign(k[j]) === sg && Math.abs(k[j]) >= th * .7) j++;
      segs.push({ a: i, b: j - 1, dir: sg });
      i = j;
    }
    // слить близкие однонаправленные
    const m = [];
    segs.forEach(s => { const p = m[m.length - 1]; if (p && p.dir === s.dir && (s.a - p.b) * ds < 14) p.b = s.b; else m.push(Object.assign({}, s)); });
    const notes = [];
    m.forEach(s => {
      let ang = 0, kmax = 0, imax = s.a;
      for (let q = s.a; q <= s.b; q++) { ang += Math.abs(k[q]) * ds; if (Math.abs(k[q]) > kmax) { kmax = Math.abs(k[q]); imax = q; } }
      const angD = ang * 180 / Math.PI; if (angD < 16) return;
      const rmin = 1 / kmax, s0 = s.a * ds, s1 = s.b * ds;
      if (s0 < T.startS - 10 || s0 > T.finishS) return;
      let g;
      if ((rmin < 18 && angD > 100) || rmin < 14) g = 0;
      else if (rmin < 27) g = 1; else if (rmin < 42) g = 2; else if (rmin < 62) g = 3; else if (rmin < 92) g = 4; else if (rmin < 145) g = 5; else g = 6;
      if (angD < 32 && g > 0) g = Math.min(6, g + 1);
      const mods = [];
      if (g > 0 && angD > 110) mods.push('длинный');
      const L = s.b - s.a;
      if (L > 12 && g > 0) {
        const third = Math.max(2, Math.floor(L / 3));
        let k0 = 0, k2 = 0; for (let q = 0; q < third; q++) { k0 = Math.max(k0, Math.abs(k[s.a + q])); k2 = Math.max(k2, Math.abs(k[s.b - q])); }
        if (k2 > k0 * 1.5 && imax > s.a + L * .55) mods.push('закрывается');
        else if (k0 > k2 * 1.5 && imax < s.a + L * .45) mods.push('открывается');
      }
      const nt = { type: 'corner', s: s0, s1, dir: s.dir, grade: g, ang: angD, mods };
      if (g >= 1 && g <= 3 && rnd() < .3) { nt.cut = true; nt.mods.push('не резать'); }
      notes.push(nt);
    });
    T.crests.forEach(c => { if (c.s > T.startS && c.s < T.finishS - 10) notes.push({ type: c.type, s: c.s - 6, s1: c.s + 6, mods: [] }); });
    notes.push({ type: 'finish', s: T.finishS - 4, s1: T.finishS, mods: [] });
    notes.sort((a, b) => a.s - b.s);
    for (let q = 0; q < notes.length; q++) {
      const a = notes[q], b = notes[q + 1];
      if (!b) break;
      const gap = b.s - a.s1;
      if (gap < 22) a.into = true;
      else { let best = DIST[0]; DIST.forEach(d => { if (Math.abs(d - gap) < Math.abs(best - gap)) best = d; }); if (gap < 650) a.dist = best; }
      if (b.type === 'corner' && b.grade <= 1 && gap > 140) b.caution = true;
    }
    notes.forEach((nt, q) => { nt.id = q; nt.say = sayText(nt); });
    return notes;
  };

  function core(nt) {
    if (nt.type === 'jump') return 'Трамплин';
    if (nt.type === 'crest') return 'Гребень';
    if (nt.type === 'finish') return 'Финиш';
    const side = nt.dir > 0 ? 'правый' : 'левый';
    if (nt.grade === 0) return 'шпилька ' + (nt.dir > 0 ? 'правая' : 'левая');
    return side + ' ' + nt.grade;
  }
  function sayText(nt) {
    let t = core(nt);
    if (nt.mods.length) t += ' ' + nt.mods.join(' ');
    if (nt.caution) t = 'Внимание! ' + t;
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  R.noteLabel = nt => {
    if (nt.type === 'jump') return 'Трамплин';
    if (nt.type === 'crest') return 'Гребень';
    if (nt.type === 'finish') return 'Финиш';
    return nt.grade === 0 ? 'Шпилька' : (nt.dir > 0 ? 'Правый ' : 'Левый ') + nt.grade;
  };

  /* SVG-иконка для ленты подсказок */
  R.noteIcon = function (nt) {
    const st = 'fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"';
    if (nt.type === 'jump') return '<svg viewBox="0 0 100 100"><path d="M8 78 H30 Q50 30 70 78 H92" ' + st + '/><path d="M44 22 l8 -12 l8 12" ' + st + ' stroke-width="7"/></svg>';
    if (nt.type === 'crest') return '<svg viewBox="0 0 100 100"><path d="M8 74 Q50 22 92 74" ' + st + '/></svg>';
    if (nt.type === 'finish') {
      let r = ''; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) if ((a + b) % 2 === 0) r += '<rect x="' + (30 + a * 12) + '" y="' + (18 + b * 12) + '" width="12" height="12" fill="currentColor"/>';
      return '<svg viewBox="0 0 100 100"><path d="M30 18 V88" ' + st + ' stroke-width="7"/>' + r + '<rect x="30" y="18" width="48" height="36" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
    }
    const ang = [175, 150, 125, 100, 75, 52, 32][nt.grade] * Math.PI / 180;
    const rad = [14, 18, 22, 26, 32, 40, 52][nt.grade];
    const sx = 50 - nt.dir * (nt.grade === 0 ? 14 : 6);
    let x = sx, y = 90, h = -Math.PI / 2, d = 'M' + x + ' ' + y;
    y -= 22; d += ' L' + x + ' ' + y;
    const steps = 14, da = ang / steps * nt.dir, arc = rad * Math.abs(da);
    for (let i = 0; i < steps; i++) { h += da; x += Math.cos(h) * arc; y += Math.sin(h) * arc; d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1); }
    const ex = x + Math.cos(h) * 8, ey = y + Math.sin(h) * 8;
    const l = h + 2.5, r = h - 2.5;
    const head = 'M' + (ex + Math.cos(l) * 14).toFixed(1) + ' ' + (ey + Math.sin(l) * 14).toFixed(1) + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1) + ' L' + (ex + Math.cos(r) * 14).toFixed(1) + ' ' + (ey + Math.sin(r) * 14).toFixed(1);
    return '<svg viewBox="0 0 100 100"><path d="' + d + ' L' + ex.toFixed(1) + ' ' + ey.toFixed(1) + '" ' + st + '/><path d="' + head + '" ' + st + ' stroke-width="8"/></svg>';
  };

  /* Штурман: очередь голосовых подсказок */
  /* Голоса: штурман в ралли почти всегда мужчина, поэтому по умолчанию ищем мужской русский голос,
     причём «нейросетевые» (Natural / Online в Edge, Enhanced/Premium на iOS/macOS) — в приоритете. */
  const MALE = /dmitr|дмитр|pavel|павел|yuri|юри|maxim|максим|aleksandr|александр|nikolai|николай|ivan|иван|\bmale|муж|ru-ru-x-ru[cd]|ru-ru-x-dfc|ru-ru-standard-b|ru-ru-standard-d|ru-ru-wavenet-b|ru-ru-wavenet-d/i;
  const FEMALE = /svetlana|светлана|irina|ирина|milena|милена|katya|катя|ekaterina|екатерина|alena|алёна|алена|dariya|дарья|polina|полина|tatyana|татьяна|anna|анна|female|жен/i;
  const QUALITY = /natural|online|neural|enhanced|premium|wavenet/i;
  const isRu = v => /^ru/i.test(v.lang) || /russian|русск/i.test(v.name);
  const score = v => (MALE.test(v.name) ? 40 : FEMALE.test(v.name) ? 0 : 15) + (QUALITY.test(v.name) ? 30 : 0) + (v.localService ? 2 : 0);
  const listVoices = function () {
    if (!window.speechSynthesis) return [];
    return speechSynthesis.getVoices().filter(isRu).sort((a, b) => score(b) - score(a)).map(v => ({
      name: v.name, voice: v,
      label: v.name.replace(/^(Microsoft|Google|Apple)\s+/i, '').replace(/\s*-\s*Russian.*$/i, '').replace(/\s*\(Russia\)/i, '') + (MALE.test(v.name) ? ' · мужской' : FEMALE.test(v.name) ? ' · женский' : '') + (QUALITY.test(v.name) ? ' · HD' : '')
    }));
  };
  R.CoDriver = Object.assign(function (notes, opts) {
    this.notes = notes; this.next = 0; this.queue = []; this.speaking = false; this.opts = opts;
    this.voice = null;
    const synth = window.speechSynthesis;
    this.ok = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';
    const pick = () => this.setVoice(this.opts.voiceName);
    pick(); if (this.ok && synth.addEventListener) synth.addEventListener('voiceschanged', pick);
  }, { voices: listVoices });
  R.CoDriver.prototype = {
    setVoice(name) {
      if (!this.ok) return;
      this.opts.voiceName = name || '';
      const vs = R.CoDriver.voices();
      const v = (name && vs.find(x => x.name === name)) || vs[0];
      this.voice = v ? v.voice : null;
    },
    preview() {
      if (!this.ok) return;
      const was = this.opts.voice; this.opts.voice = true;
      this.reset(); this.say('Левый четыре, сто, в правый два не резать', null);
      this.opts.voice = was;
    },
    reset() { this.next = 0; this.queue = []; if (this.ok) { try { speechSynthesis.cancel(); } catch (e) { } } this.speaking = false; },
    say(text, s) {
      if (!this.ok || !this.opts.voice) return;
      this.queue.push({ text, s }); this.pump();
    },
    pump(curS) {
      if (this.speaking || !this.queue.length) return;
      let it = this.queue.shift();
      while (it && curS != null && it.s != null && it.s < curS - 5) it = this.queue.shift();
      if (!it) return;
      const u = new SpeechSynthesisUtterance(it.text);
      u.lang = 'ru-RU'; if (this.voice) u.voice = this.voice;
      const calm = this.opts.style === 'calm', hd = this.voice && QUALITY.test(this.voice.name);
      // «нейросетевые» голоса и так говорят живо — их ускоряем меньше
      u.rate = calm ? 1.0 : hd ? 1.15 : 1.28; u.pitch = calm ? 1 : .9; u.volume = Math.max(.2, this.opts.vol);
      this.speaking = true;
      const done = () => { this.speaking = false; setTimeout(() => this.pump(this.curS), 30); };
      u.onend = done; u.onerror = done;
      try { speechSynthesis.speak(u); } catch (e) { this.speaking = false; }
      clearTimeout(this._wd); this._wd = setTimeout(() => { if (this.speaking) { this.speaking = false; this.pump(this.curS); } }, 4000);
    },
    /* вызывается каждый кадр; возвращает индекс текущей подсказки */
    update(s, speed) {
      this.curS = s;
      const lead = 45 + speed * 3.1;
      while (this.next < this.notes.length && this.notes[this.next].s - s < lead) {
        const a = this.notes[this.next];
        if (a.s1 < s - 2) { this.next++; continue; }
        let text = a.say, last = a;
        this.next++;
        while (last.into && this.next < this.notes.length) { const b = this.notes[this.next]; text += ', в ' + b.say.charAt(0).toLowerCase() + b.say.slice(1); last = b; this.next++; }
        if (last.dist) text += ', ' + last.dist;
        this.say(text, a.s);
        if (this.onCall) this.onCall(a);
      }
      this.pump(s);
    },
    unlock() {
      if (!this.ok) return;
      try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { }
    }
  };
})();
