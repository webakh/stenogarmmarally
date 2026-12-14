'use strict';
/* Звук: синтез двигателя, шорох покрытия, ветер, хлопки, удары, сигналы старта */
(function () {
  const R = window.R;
  R.Audio = function () { this.ctx = null; this.vol = 0.8; this.on = false; };
  R.Audio.prototype = {
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = this.vol; this.master.connect(c.destination);
      const comp = c.createDynamicsCompressor(); comp.connect(this.master); this.out = comp;
      // двигатель
      this.eng = c.createGain(); this.eng.gain.value = 0;
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 1200; this.lp.Q.value = 2;
      const shaper = c.createWaveShaper(), curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.6); }
      shaper.curve = curve;
      this.o1 = c.createOscillator(); this.o1.type = 'sawtooth';
      this.o2 = c.createOscillator(); this.o2.type = 'square';
      this.o3 = c.createOscillator(); this.o3.type = 'sawtooth';
      const g1 = c.createGain(), g2 = c.createGain(), g3 = c.createGain(); g1.gain.value = .5; g2.gain.value = .32; g3.gain.value = .14;
      this.o1.connect(g1); this.o2.connect(g2); this.o3.connect(g3);
      [g1, g2, g3].forEach(g => g.connect(shaper)); shaper.connect(this.lp); this.lp.connect(this.eng); this.eng.connect(comp);
      [this.o1, this.o2, this.o3].forEach(o => { o.frequency.value = 40; o.start(); });
      // шум
      const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .97 * b + .03 * w; d[i] = w * .6 + b * 2; }
      this.noiseBuf = buf;
      const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(comp); s.start(0, Math.random() * 1.5); return { g, fl }; };
      this.road = mk('bandpass', 380, .7);
      this.skid = mk('bandpass', 1100, 3);
      this.wind = mk('lowpass', 500, .5);
      this.turbo = c.createOscillator(); this.turbo.type = 'sine'; this.tg = c.createGain(); this.tg.gain.value = 0; this.turbo.connect(this.tg); this.tg.connect(comp); this.turbo.start();
      this.on = true;
    },
    setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
    suspend(s) { if (!this.ctx) return; if (s) this.ctx.suspend(); else this.ctx.resume(); },
    update(car, info, dt) {
      if (!this.on) return;
      const c = this.ctx, t = c.currentTime, P = car.P;
      const truck = car.spec.shape === 'truck';
      const cyl = truck ? 8 : 4, f = car.rpm / 60 * cyl / 2 * (truck ? 1 : 1);
      const thr = car.thr || 0;
      this.o1.frequency.setTargetAtTime(f, t, .02);
      this.o2.frequency.setTargetAtTime(f * .5, t, .02);
      this.o3.frequency.setTargetAtTime(f * 2.01, t, .02);
      const inside = info.cockpit ? .7 : 1;
      this.lp.frequency.setTargetAtTime((truck ? 260 : 420) + thr * (truck ? 1200 : 2600) * inside + car.rpm / P.rpmMax * 900, t, .03);
      this.eng.gain.setTargetAtTime((.16 + thr * .22) * (info.paused ? 0 : 1), t, .05);
      const sp = car.vel.length();
      this.road.g.gain.setTargetAtTime(Math.min(.5, sp / 40) * info.loose * (info.cockpit ? 1.3 : 1) * (info.ground ? 1 : .1), t, .05);
      this.road.fl.frequency.setTargetAtTime(info.loose > .5 ? 300 + sp * 6 : 160 + sp * 3, t, .1);
      this.skid.g.gain.setTargetAtTime(info.tarmac ? Math.min(.4, info.slip * .5) : Math.min(.15, info.slip * .15), t, .04);
      this.wind.g.gain.setTargetAtTime(Math.min(.35, sp * sp / 9000) * (info.cockpit ? .6 : 1), t, .1);
      this.turbo.frequency.setTargetAtTime(1800 + car.rpm * .6, t, .05);
      this.tg.gain.setTargetAtTime(car.spec.era === 'modern' || car.spec.id === 's1' || car.spec.id === 't16' ? thr * car.rpm / P.rpmMax * .018 : 0, t, .1);
    },
    burst(freq, dur, vol, type) {
      if (!this.on) return;
      const c = this.ctx, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noiseBuf;
      const fl = c.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = freq; fl.Q.value = 1;
      const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + dur + .05);
    },
    pop() { this.burst(160 + Math.random() * 120, .09, .9, 'lowpass'); },
    hit(k) { this.burst(120, .3, Math.min(1, k / 12), 'lowpass'); this.burst(900, .12, Math.min(.6, k / 20)); },
    shift() { this.burst(260, .06, .25, 'lowpass'); },
    beep(f, d) {
      if (!this.on) return;
      const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + .02);
    }
  };
})();
