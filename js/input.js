'use strict';
/* Управление: клавиатура, геймпад, сенсорный экран */
(function () {
  const R = window.R;
  R.Input = function () {
    const k = this.keys = {};
    this.steer = 0; this.throttle = 0; this.brake = 0; this.hb = false;
    this.events = []; this.touch = { left: false, right: false, gas: false, brake: false, hb: false, swipe: null, swipeX: 0 };
    this.touchMode = 'buttons';
    addEventListener('keydown', e => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (!k[e.code]) this.events.push(e.code);
      k[e.code] = true;
      if (/Arrow|Space/.test(e.code) && R.game && R.game.state !== 'menu') e.preventDefault();
    });
    addEventListener('keyup', e => { k[e.code] = false; });
    addEventListener('blur', () => { for (const c in k) k[c] = false; });
  };
  R.Input.prototype = {
    bindTouch(root) {
      const T = this.touch;
      const hold = (id, key) => {
        const el = document.getElementById(id); if (!el) return;
        const on = e => { e.preventDefault(); T[key] = true; el.classList.add('on'); };
        const off = e => { e.preventDefault(); T[key] = false; el.classList.remove('on'); };
        el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
      };
      hold('t-left', 'left'); hold('t-right', 'right'); hold('t-gas', 'gas'); hold('t-brake', 'brake'); hold('t-hb', 'hb');
      ['t-gu', 't-gd'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('pointerdown', e => { e.preventDefault(); this.events.push(id === 't-gu' ? 'KeyE' : 'KeyQ'); }); });
      const sw = document.getElementById('t-swipe');
      if (sw) {
        const knob = sw.querySelector('i');
        sw.addEventListener('pointerdown', e => { e.preventDefault(); sw.setPointerCapture(e.pointerId); T.swipe = e.clientX; T.swipeX = 0; });
        sw.addEventListener('pointermove', e => { if (T.swipe == null) return; const w = sw.clientWidth * .38; T.swipeX = R.clamp((e.clientX - T.swipe) / w, -1, 1); knob.style.transform = 'translateX(' + (T.swipeX * w) + 'px)'; });
        const end = () => { T.swipe = null; T.swipeX = 0; knob.style.transform = ''; };
        sw.addEventListener('pointerup', end); sw.addEventListener('pointercancel', end);
      }
      root.addEventListener('contextmenu', e => e.preventDefault());
    },
    poll(dt, speed) {
      const k = this.keys, T = this.touch;
      let sx = 0, thr = 0, brk = 0, hb = false, analog = false;
      if (k.ArrowLeft || k.KeyA) sx -= 1; if (k.ArrowRight || k.KeyD) sx += 1;
      if (k.ArrowUp || k.KeyW) thr = 1; if (k.ArrowDown || k.KeyS) brk = 1;
      if (k.Space) hb = true;
      if (T.left) sx -= 1; if (T.right) sx += 1; if (T.gas) thr = 1; if (T.brake) brk = 1; if (T.hb) hb = true;
      let as = null;
      if (T.swipe != null) as = T.swipeX;
      // геймпад
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) {
        if (!p) continue;
        const ax = p.axes[0] || 0; if (Math.abs(ax) > .08) as = Math.sign(ax) * Math.pow((Math.abs(ax) - .08) / .92, 1.4);
        const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
        if (rt > .05) thr = Math.max(thr, rt); if (lt > .05) brk = Math.max(brk, lt);
        if (p.buttons[0] && p.buttons[0].pressed || p.buttons[2] && p.buttons[2].pressed) hb = true;
        const edge = (i, code) => { const b = p.buttons[i] && p.buttons[i].pressed; const key = 'gp' + i; if (b && !this[key]) this.events.push(code); this[key] = b; };
        edge(5, 'KeyE'); edge(4, 'KeyQ'); edge(3, 'KeyC'); edge(9, 'Escape'); edge(1, 'KeyR');
        break;
      }
      if (this.forceSteer != null) as = this.forceSteer;
      if (as != null) { this.steer = as; analog = true; }
      else {
        // плавный руль с клавиатуры: медленнее на скорости, быстрее возврат
        const rate = (sx !== 0 && Math.sign(sx) === Math.sign(this.steer) ? 2.6 : 5.5) / (1 + speed / 45);
        const tgt = sx;
        if (this.steer < tgt) this.steer = Math.min(tgt, this.steer + rate * dt); else if (this.steer > tgt) this.steer = Math.max(tgt, this.steer - rate * dt);
      }
      this.throttle = R.damp(this.throttle, thr, thr > this.throttle ? 9 : 14, dt);
      this.brake = R.damp(this.brake, brk, 12, dt);
      this.hb = hb; this.analog = analog;
      const ev = this.events; this.events = [];
      return ev;
    }
  };
})();
