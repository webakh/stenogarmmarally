'use strict';
/* Физика автомобиля: твёрдое тело, подвеска на лучах, шины (Пачейка + круг трения), трансмиссия */
(function () {
  const R = window.R;
  const G = 9.81;
  const V = () => new THREE.Vector3();
  /* угол увода, при котором шина на данном покрытии даёт максимум боковой силы (по формуле ниже) */
  function peakSlip(S) {
    if (S._apk) return S._apk;
    const goal = Math.tan(Math.PI / (2 * S.C));
    let lo = 0, hi = 10;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, f = m - .4 * (m - Math.atan(m)); if (f < goal) lo = m; else hi = m; }
    return (S._apk = R.clamp(lo / S.B, .08, .3));
  }

  R.Vehicle = function (spec, model) {
    const P = spec.phys, d = spec.dims, geo = model.geo;
    this.spec = spec; this.P = P;
    const m = this.m = P.mass;
    const L = d.L, W = d.W, H = d.H;
    this.I = new THREE.Vector3(m * (H * H * .5 + L * L) / 12, m * (W * W + L * L) / 12 * 1.05, m * (W * W + H * H * .5) / 12);
    this.Iinv = new THREE.Vector3(1 / this.I.x, 1 / this.I.y, 1 / this.I.z);
    this.R = d.R;
    this.cg = new THREE.Vector3(0, P.cgH, -geo.xf + d.wb * (1 - P.fw));
    const truck = spec.shape === 'truck';
    this.rest = truck ? .42 : .27;
    const wf = 2 * Math.PI * P.freq;
    this.wheels = model.wheels.map((w, i) => {
      const share = (w.front ? P.fw : 1 - P.fw) * m / 2;
      const k = share * wf * wf, c = 2 * .42 * Math.sqrt(k * share), c0 = share * G / k;
      const mountY = d.R + this.rest - c0;
      return {
        front: w.front, left: w.x < 0, k, c, share,
        mount: new THREE.Vector3(w.x, mountY - P.cgH, w.z - this.cg.z),
        modelMountY: mountY, comp: c0, len: this.rest - c0, ground: false, Fz: share * G,
        driven: P.drive === 'AWD' || (P.drive === 'RWD' ? !w.front : w.front),
        vl: 0, vlat: 0, slip: 0, spin: 0, lock: false, rot: 0, surf: null, contact: V(), n: V()
      };
    });
    this.kArbF = this.wheels[0].k * .55; this.kArbR = this.wheels[2].k * .4;
    // корпус для контакта с землёй
    const hb = .25 - P.cgH, ht = H - P.cgH - .05, hx = W / 2 * .92, zf = -L / 2 * .95 - this.cg.z, zr = L / 2 * .95 - this.cg.z;
    this.corners = [];
    [hb, ht].forEach(y => [-hx, hx].forEach(x => [zf, zr].forEach(z => this.corners.push(new THREE.Vector3(x, y, z)))));
    this.corners.push(new THREE.Vector3(0, ht + .05, 0 - this.cg.z));
    // трансмиссия
    const Rw = d.R, wmax = P.rpmMax * Math.PI / 30;
    const n = P.gears, g1 = truck ? 7 : 3.25, gl = truck ? .78 : .95;
    this.ratios = []; for (let i = 0; i < n; i++) this.ratios.push(g1 * Math.pow(gl / g1, i / (n - 1)));
    this.final = wmax * Rw / (P.vmax * this.ratios[n - 1]);
    const Pw = P.hp * 745.7;
    this.Tpeak = Pw / (.956 * .9 * wmax);
    this.idle = truck ? 700 : 1000;
    this.state();
  };

  R.Vehicle.prototype = {
    state() {
      this.pos = V(); this.vel = V(); this.q = new THREE.Quaternion(); this.w = V();
      this.gear = 1; this.rpm = this.idle; this.shiftT = 0; this.revStop = 0; this.steerA = 0;
      this.damage = 0; this.air = 0; this.impact = 0; this.lastShift = 0; this.limiter = 0;
      this.wheels.forEach(w => { w.comp = w.share * G / w.k; w.rot = 0; });
    },
    place(x, y, z, hd) {
      this.state();
      this.pos.set(x, y + this.P.cgH + .15, z);
      this.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -hd - Math.PI / 2);
    },
    torqueCurve(rpm) { const u = rpm / this.P.rpmMax; return this.Tpeak * Math.max(.35, (.65 + .7 * u - .55 * u * u) / .873); },
    ratio(g) { return g > 0 ? this.ratios[g - 1] * this.final : g < 0 ? -3.4 * this.final * (this.spec.shape === 'truck' ? 2 : 1) : 0; },
    get kmh() { return this.vel.length() * 3.6; },
    get gearTxt() { return this.gear < 0 ? 'R' : this.gear === 0 ? 'N' : String(this.gear); },

    step(dt, inp, world, assist, auto) {
      const P = this.P, m = this.m;
      const up = V().set(0, 1, 0).applyQuaternion(this.q), fwd = V().set(0, 0, -1).applyQuaternion(this.q), right = V().set(1, 0, 0).applyQuaternion(this.q);
      const vf = this.vel.dot(fwd), speed = this.vel.length();
      this.vf = vf;

      // ---- рулевое ----
      // Как в реальной машине: угол колёс = руль × передаточное число. Помощник не «зажимает»
      // руль по скорости, а держит передние шины в окне сцепления: полный ход руля даёт
      // максимальную боковую силу на любой скорости, а при заносе окно смещается — получается
      // естественное контрруление.
      const sens = inp.sens || 1;
      let target = inp.steer * P.steer;
      if (assist && vf > 2.5 && !inp.hb) {
        const a = -this.wheels[0].mount.z;
        const vlatF = this.vel.dot(right) - this.w.dot(up) * a;
        const betaF = Math.atan2(vlatF, vf);
        const S = this.wheels[0].surf || R.SURF.gravel;
        const win = peakSlip(S) * (1 + .12 * sens) + Math.max(0, 9 - vf) * .07;
        target = R.clamp(target, betaF - win, betaF + win);
      } else if (!assist) {
        let sf = 1 / (1 + vf * vf / (2600 * sens)); if (inp.analog) sf = Math.sqrt(sf);
        target *= sf;
      }
      target = R.clamp(target, -P.steer, P.steer);
      // скорость рейки ограничена (≈ 2.4 рад/с на колёсах), плюс небольшое сглаживание
      const maxRate = (P.steerRate || 2.4) * dt;
      this.steerA += R.clamp(R.damp(this.steerA, target, 22, dt) - this.steerA, -maxRate, maxRate);

      // ---- коробка ----
      let thr = inp.throttle, brk = inp.brake;
      if (assist && vf > 4) { const beta = Math.abs(Math.atan2(this.vel.dot(right), vf)); if (beta > .18) thr *= R.clamp(1 - (beta - .18) * 2.2, .3, 1); }
      if (auto) {
        if (this.gear > 0 && vf < .8 && brk > .4 && thr < .1) { this.revStop += dt; if (this.revStop > .35 && vf < .3) { this.gear = -1; this.revStop = 0; } }
        else if (this.gear < 0 && thr > .1 && vf > -1) { this.gear = 1; }
        else this.revStop = 0;
        if (this.gear < 0) { const t = thr; thr = brk; brk = t; }
      } else {
        if (inp.shiftUp) { if (this.gear < 0) this.gear = 1; else if (this.gear < P.gears) { this.gear++; this.shiftT = .1; } this.lastShift = performance.now(); }
        if (inp.shiftDown) { if (this.gear > 1) { this.gear--; this.shiftT = .1; } else if (this.gear === 1 && Math.abs(vf) < 2) this.gear = -1; this.lastShift = performance.now(); }
      }
      // ---- двигатель ----
      let wsum = 0, wc = 0, spinning = 0;
      this.wheels.forEach(w => { if (w.driven) { wsum += w.vl; wc++; if (w.spin > .3) spinning++; } });
      const vdrive = wc ? wsum / wc : vf, rat = this.ratio(this.gear);
      const rpmW = Math.abs(vdrive / this.R * rat) * 30 / Math.PI;
      if (auto && this.gear > 0 && this.shiftT <= 0) {
        if (this.rpm > P.rpmMax * .94 && this.gear < P.gears && vf > 2 && (spinning < 2 || this.rpm > P.rpmMax * .97)) { this.gear++; this.shiftT = .12; this.lastShift = performance.now(); }
        else if (this.gear > 1 && rpmW * this.ratio(this.gear - 1) / rat < P.rpmMax * (thr > .5 ? .86 : .7) && rpmW < P.rpmMax * .55) { this.gear--; this.shiftT = .1; this.lastShift = performance.now(); }
      }
      this.shiftT -= dt;
      const clutchRpm = this.idle + thr * (P.rpmMax * .55 - this.idle);
      let tgt = this.gear === 0 ? this.idle + thr * (P.rpmMax - this.idle) : Math.max(rpmW, rpmW < clutchRpm ? clutchRpm : 0, this.idle);
      if (spinning && thr > .2) tgt = Math.max(tgt, Math.min(P.rpmMax * .975, rpmW * 1.3 + 1200 * thr));
      this.rpm = R.damp(this.rpm, Math.min(tgt, P.rpmMax * 1.02), this.shiftT > 0 ? 6 : 14, dt);
      let Te = thr * this.torqueCurve(this.rpm);
      if (this.rpm >= P.rpmMax) { this.limiter = (this.limiter + 1) % 4; if (this.limiter) Te = 0; }
      if (this.shiftT > 0) Te = 0;
      if (thr < .05) Te = -this.Tpeak * .14 * (this.rpm / P.rpmMax) * Math.sign(vdrive || 1) * Math.sign(rat || 1);
      const dmgF = 1 - Math.min(.35, this.damage * .004);
      const Fdrive = this.gear === 0 ? 0 : Te * rat * .9 / this.R * dmgF;
      const front = P.drive === 'AWD' ? P.front : P.drive === 'FWD' ? 1 : 0;
      this.wheels.forEach(w => { w.fd = w.driven ? Fdrive * (w.front ? front : 1 - front) / 2 : 0; w.fb = P.brake * m * G * brk * (w.front ? .62 : .38) / 2; });
      this.thr = thr; this.brk = brk;

      // ---- подшаги ----
      const sub = Math.max(4, Math.ceil(dt / (1 / 300))), h = dt / sub;
      for (let i = 0; i < sub; i++) this.substep(h, inp, world, assist);

      // ---- препятствия ----
      this.collide(world, fwd);
      // визуальное вращение колёс
      this.wheels.forEach(w => {
        let om = w.vl / this.R;
        if (w.lock) om = 0; else if (w.driven && w.spin > .3) om += Math.sign(w.fd || 1) * w.spin * 25;
        w.rot -= om * dt;
      });
      this.airborne = this.wheels.every(w => !w.ground);
      this.air = this.airborne ? this.air + dt : 0;
    },

    substep(h, inp, world, assist) {
      const P = this.P, m = this.m, q = this.q;
      const up = V().set(0, 1, 0).applyQuaternion(q);
      const F = V().set(0, -m * G, 0), T = V();
      const gq = {};
      // подвеска: сжатие
      const W = this.wheels;
      for (const w of W) {
        const mw = w.mw || (w.mw = V()); mw.copy(w.mount).applyQuaternion(q).add(this.pos);
        world.ground(mw.x, mw.z, gq);
        const t = (mw.y - gq.h) / Math.max(up.y, .25), len = t - this.R;
        w.prev = w.comp;
        if (len >= this.rest) { w.ground = false; w.comp = 0; w.len = this.rest; continue; }
        w.ground = true; w.comp = Math.min(this.rest + .12, this.rest - len); w.len = this.rest - w.comp;
        w.contact.copy(mw).addScaledVector(up, -t);
        w.n.set(gq.nx, gq.ny, gq.nz); w.surf = gq.surf; w.water = gq.water; w.road = gq.road;
      }
      const arb = (a, b, k) => { if (!a.ground && !b.ground) return [0, 0]; const f = k * (a.comp - b.comp); return [f, -f]; };
      const af = arb(W[0], W[1], this.kArbF), ar = arb(W[2], W[3], this.kArbR), arbF = [af[0], af[1], ar[0], ar[1]];
      const fw = V(), rt = V(), vc = V(), r = V(), f = V(), tmp = V();
      const steer = this.steerA;
      for (let i = 0; i < 4; i++) {
        const w = W[i];
        if (!w.ground) { w.Fz = 0; w.spin = 0; w.slip = 0; w.lock = false; continue; }
        const dc = R.clamp((w.comp - w.prev) / h, -2.5, 2.5);
        let Fs = w.k * w.comp + w.c * dc + arbF[i];
        if (w.comp > this.rest * .9) Fs += w.k * 9 * (w.comp - this.rest * .9) + w.c * 2 * Math.max(0, dc);
        Fs = Math.max(0, Fs); w.Fz = Fs;
        // оси колеса на плоскости грунта
        const st = w.front ? steer : 0;
        fw.set(Math.sin(st), 0, -Math.cos(st)).applyQuaternion(q);
        fw.addScaledVector(w.n, -fw.dot(w.n)).normalize();
        rt.crossVectors(fw, w.n);
        r.subVectors(w.contact, this.pos);
        vc.crossVectors(this.w, r).add(this.vel);
        const vl = vc.dot(fw), vlat = vc.dot(rt);
        w.vl = vl; w.vlat = vlat;
        const S = w.surf || R.SURF.gravel;
        const load = Fs / (w.share * G);
        let mu = S.mu * P.grip * (1 - .07 * (load - 1)) * (w.water ? .5 : 1);
        const latK = w.front ? 1 : 1.1;
        const Fmax = mu * Fs, ms = Fs / G;
        // боковая сила (Пачейка)
        const alpha = Math.atan2(vlat, Math.max(Math.abs(vl), 1.2));
        const aa = Math.abs(alpha), Bx = S.B * aa;
        let Fy = -Math.sign(alpha) * Fmax * latK * Math.sin(S.C * Math.atan(Bx - .4 * (Bx - Math.atan(Bx))));
        const lim = ms * Math.abs(vlat) / h * .5; if (Math.abs(Fy) > lim) Fy = Math.sign(Fy) * lim;
        // продольная
        let Fx = w.fd - Math.sign(vl) * Fs * S.rr * (Math.abs(vl) > .2 ? 1 : Math.abs(vl) / .2);
        let brake = w.fb;
        const hand = inp.hb && !w.front;
        w.lock = false; w.spin = 0;
        if (hand) brake = Math.max(brake, Fmax * 1.6);
        if (brake > 0) {
          if (Math.abs(vl) < .6) { Fx += R.clamp(-vl * ms / h * .5, -brake, brake); }
          else Fx -= Math.sign(vl) * brake;
        }
        const braking = brake > 0 && Math.sign(Fx) !== Math.sign(vl);
        if (assist && !hand) {
          const cap = braking ? .9 : (Math.abs(vl) > 1.5 ? .8 : .95);
          if (Math.abs(Fx) > Fmax * cap) Fx = Math.sign(Fx) * Fmax * cap;
        }
        const rx = Math.abs(Fx) / Math.max(1, Fmax);
        if (rx > 1) {
          if (braking || hand) { Fx = Math.sign(Fx) * Fmax * .86; Fy *= hand ? .38 : .28; w.lock = Math.abs(vl) > .5; }
          else { Fx = Math.sign(Fx) * Fmax * .88; Fy *= .32; w.spin = Math.min(1, rx - 1 + .3); }
        } else Fy *= Math.sqrt(Math.max(0, 1 - rx * rx * .85));
        w.slip = Math.min(1, Math.abs(vlat) / 6 + (w.spin || 0) + (w.lock ? .8 : 0));
        f.copy(up).multiplyScalar(Fs).addScaledVector(fw, Fx).addScaledVector(rt, Fy);
        F.add(f); T.add(tmp.crossVectors(r, f));
      }
      // аэродинамика
      const vv = this.vel.length();
      F.addScaledVector(this.vel, -.6 * P.cd * vv);
      const vf = this.vel.dot(V().set(0, 0, -1).applyQuaternion(q));
      F.addScaledVector(up, -.6 * P.cl * vf * vf);
      // контакт кузова с землёй
      const kb = 160000 * m / 1250, cb = 9000 * m / 1250;
      for (const c of this.corners) {
        const p = tmp.copy(c).applyQuaternion(q).add(this.pos);
        world.ground(p.x, p.z, gq);
        if (p.y >= gq.h) continue;
        const pen = gq.h - p.y; r.subVectors(p, this.pos); vc.crossVectors(this.w, r).add(this.vel);
        const nrm = fw.set(gq.nx, gq.ny, gq.nz), vn = vc.dot(nrm);
        const Fn = Math.max(0, pen * kb - vn * cb);
        if (vn < -5) this.impact = Math.max(this.impact, -vn);
        rt.copy(vc).addScaledVector(nrm, -vn); const vt = rt.length();
        f.copy(nrm).multiplyScalar(Fn);
        if (vt > .01) f.addScaledVector(rt, -Math.min(.55 * Fn, vt * m * 4) / vt);
        F.add(f); T.add(V().crossVectors(r, f));
      }
      // интегрирование
      this.vel.addScaledVector(F, h / m);
      this.pos.addScaledVector(this.vel, h);
      const qi = q.clone().invert();
      const tb = T.applyQuaternion(qi), wb = this.w.clone().applyQuaternion(qi);
      wb.x += tb.x * this.Iinv.x * h; wb.y += tb.y * this.Iinv.y * h; wb.z += tb.z * this.Iinv.z * h;
      // в полёте пилот выравнивает машину газом/тормозом: гасим тангаж, крен и рыскание
      if (!W[0].ground && !W[1].ground && !W[2].ground && !W[3].ground) {
        const lv = V().set(0, 1, 0).applyQuaternion(qi);
        wb.x = wb.x * (1 - 2.2 * h) + lv.z * 2.5 * h; wb.z = wb.z * (1 - 2.2 * h) - lv.x * 2.5 * h; wb.y *= 1 - 1.5 * h;
      }
      this.w.copy(wb.applyQuaternion(q)).multiplyScalar(1 - .2 * h);
      const wq = new THREE.Quaternion(this.w.x * h * .5, this.w.y * h * .5, this.w.z * h * .5, 0).multiply(q);
      q.set(q.x + wq.x, q.y + wq.y, q.z + wq.z, q.w + wq.w).normalize();
      // вода
      if (world.wl > -1e8 && this.pos.y < world.wl + .4) { this.vel.multiplyScalar(1 - 2.2 * h); this.w.multiplyScalar(1 - 2 * h); this.inWater = true; } else this.inWater = false;
      // границы
      const b = world.bounds;
      if (this.pos.x < b.mnx + 15) this.vel.x = Math.abs(this.vel.x); if (this.pos.x > b.mxx - 15) this.vel.x = -Math.abs(this.vel.x);
      if (this.pos.z < b.mnz + 15) this.vel.z = Math.abs(this.vel.z); if (this.pos.z > b.mxz - 15) this.vel.z = -Math.abs(this.vel.z);
    },

    applyImpulse(point, J) {
      const r = V().subVectors(point, this.pos);
      this.vel.addScaledVector(J, 1 / this.m);
      const qi = this.q.clone().invert(), t = V().crossVectors(r, J).applyQuaternion(qi);
      t.x *= this.Iinv.x; t.y *= this.Iinv.y; t.z *= this.Iinv.z;
      this.w.add(t.applyQuaternion(this.q));
    },
    collide(world, fwd) {
      const L = this.spec.dims.L, W = this.spec.dims.W, rc = W / 2 * .95;
      const ctr = V().set(0, 0, -this.cg.z).applyQuaternion(this.q).add(this.pos);
      const half = L / 2 - rc;
      for (let k = -1; k <= 1; k++) {
        const c = V().copy(ctr).addScaledVector(fwd, k * half);
        world.obstacles(c.x, c.z, rc, o => {
          const dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz), mind = rc + o.r;
          if (d >= mind || d < 1e-4) return;
          const nx = dx / d, nz = dz / d, pen = mind - d;
          this.pos.x += nx * pen; this.pos.z += nz * pen; c.x += nx * pen; c.z += nz * pen;
          const cp = V().set(o.x + nx * o.r, c.y, o.z + nz * o.r), r = V().subVectors(cp, this.pos);
          const vp = V().crossVectors(this.w, r).add(this.vel), n = V().set(nx, 0, nz), vn = vp.dot(n);
          if (vn >= 0) return;
          const soft = o.kind === 'hay' ? .5 : 1;
          const rn = V().crossVectors(r, n), qi = this.q.clone().invert(), rb = rn.clone().applyQuaternion(qi);
          rb.x *= this.Iinv.x; rb.y *= this.Iinv.y; rb.z *= this.Iinv.z;
          const ang = rb.applyQuaternion(this.q).cross(r).dot(n);
          const j = -(1 + .2 * soft) * vn / (1 / this.m + ang);
          this.applyImpulse(cp, n.clone().multiplyScalar(j));
          const vt = vp.clone().addScaledVector(n, -vn); vt.y = 0;
          if (vt.length() > .1) this.applyImpulse(cp, vt.multiplyScalar(-this.m * .25 * soft));
          const hit = -vn * soft;
          if (hit > 2.5) { this.damage = Math.min(100, this.damage + hit * (o.kind === 'hay' ? .3 : 1.1)); this.impact = Math.max(this.impact, hit); this.lastHit = o.kind + ' ' + hit.toFixed(1); }
        });
      }
    }
  };
})();
