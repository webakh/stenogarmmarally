'use strict';
/* Управление: клавиатура, геймпад, сенсорный экран */
(function () {
  const R = window.R;
  R.Input = function () {
    const k = this.keys = {};
    this.steer = 0; this.throttle = 0; this.brake = 0; this.hb = false;
    this.sens = 1; // чувствительность руля (настройка), 0.5 … 2
    this.events = []; this.touch = { left: false, right: false, gas: false, brake: false, hb: false, swipe: null, swipeX: 0 };
    this.touchMode = 'buttons';
    addEventListener('keydown', e => {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (!k[e.code]) this.events.push(e.code);
      k[e.code] = true;
      if (/Arrow|Space/.test(e.code) && R.game && R.game.state !== 'menu') e.preventDefault();
    });
    addEventListener('keyup', e => { k[e.code] = false; });
    const clearAll = () => { for (const c in k) k[c] = false; if (this.ptrs) { this.ptrs.clear(); this.syncTouch(); } };
    addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearAll(); });
  };
  R.Input.prototype = {
    /* Сенсорные кнопки. Раньше каждая кнопка слушала свои pointerdown/pointerleave:
       на телефонах касание у края экрана (там стоит кнопка «влево») часто приходило
       с мгновенным pointerleave/pointercancel, и кнопка не срабатывала. Теперь каждый
       палец отслеживается по координатам: зона руля — весь левый нижний угол, палец
       можно вести с «влево» на «вправо» и обратно, отпускание — только по pointerup. */
    bindTouch(root) {
      const T = this.touch, ptrs = this.ptrs = new Map();
      const el = {}; ['left', 'right', 'gas', 'brake', 'hb'].forEach(n => { el[n] = document.getElementById('t-' + n); });
      const steerBox = document.querySelector('.steer-btns');
      const active = () => document.body.classList.contains('touchdev') && document.body.dataset.screen === 's-hud' && !document.querySelector('.ovl.on');
      const inside = (r, x, y, pad) => r.width > 0 && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
      const hit = (x, y) => {
        // руль (режим кнопок): весь угол от края экрана до правой кнопки, с запасом сверху
        if (!document.body.classList.contains('swipe') && steerBox) {
          const a = el.left.getBoundingClientRect(), b = el.right.getBoundingClientRect();
          if (a.width && x <= b.right + 28 && y >= Math.min(a.top, b.top) - 48) return x < (a.right + b.left) / 2 ? 'left' : 'right';
        }
        for (const n of ['hb', 'brake', 'gas']) if (el[n] && inside(el[n].getBoundingClientRect(), x, y, 8)) return n;
        return null;
      };
      const down = e => {
        if (!active()) return;
        if (e.target.closest && e.target.closest('#t-gu,#t-gd,#t-swipe,.topbtns')) return;
        const c = hit(e.clientX, e.clientY); if (!c) return;
        e.preventDefault();
        ptrs.set(e.pointerId, c); this.syncTouch();
      };
      const move = e => {
        if (!ptrs.has(e.pointerId)) return;
        const c = hit(e.clientX, e.clientY);
        // палец съехал с педали — педаль не отпускаем, пока палец на экране (как в реальных играх)
        if (c && c !== ptrs.get(e.pointerId)) { ptrs.set(e.pointerId, c); this.syncTouch(); }
      };
      const up = e => { if (ptrs.delete(e.pointerId)) this.syncTouch(); };
      addEventListener('pointerdown', down, { passive: false, capture: true });
      addEventListener('pointermove', move, { passive: true, capture: true });
      addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
      // запасной путь для браузеров, где pointer-события от касаний теряются
      addEventListener('touchend', e => { if (!e.touches.length && ptrs.size) { ptrs.clear(); this.syncTouch(); } }, true);
      this.syncTouch = () => {
        const on = { left: false, right: false, gas: false, brake: false, hb: false };
        ptrs.forEach(c => { on[c] = true; });
        for (const n in on) { T[n] = on[n]; if (el[n]) el[n].classList.toggle('on', on[n]); }
      };
      ['t-gu', 't-gd'].forEach(id => { const b = document.getElementById(id); if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); this.events.push(id === 't-gu' ? 'KeyE' : 'KeyQ'); }); });
      const sw = document.getElementById('t-swipe');
      if (sw) {
        const knob = sw.querySelector('i');
        // руль-свайп: отклонение считается от центра зоны, поэтому влево можно вести так же далеко, как вправо
        const val = x => { const r = sw.getBoundingClientRect(), w = r.width * .32; return R.clamp((x - (r.left + r.width / 2)) / w, -1, 1); };
        sw.addEventListener('pointerdown', e => { e.preventDefault(); try { sw.setPointerCapture(e.pointerId); } catch (er) { } T.swipe = e.pointerId; T.swipeX = val(e.clientX); });
        sw.addEventListener('pointermove', e => { if (T.swipe !== e.pointerId) return; T.swipeX = val(e.clientX); knob.style.transform = 'translateX(' + (T.swipeX * sw.clientWidth * .32) + 'px)'; });
        const end = e => { if (T.swipe !== e.pointerId) return; T.swipe = null; T.swipeX = 0; knob.style.transform = ''; };
        sw.addEventListener('pointerup', end); sw.addEventListener('pointercancel', end); sw.addEventListener('lostpointercapture', end);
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
      sx = R.clamp(sx, -1, 1);
      let as = null;
      if (T.swipe != null) as = T.swipeX;
      // геймпад
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) {
        if (!p) continue;
        const ax = p.axes[0] || 0; if (Math.abs(ax) > .08) as = Math.sign(ax) * Math.pow((Math.abs(ax) - .08) / .92, 1.25);
        const rt = p.buttons[7] ? p.buttons[7].value : 0, lt = p.buttons[6] ? p.buttons[6].value : 0;
        if (rt > .05) thr = Math.max(thr, rt); if (lt > .05) brk = Math.max(brk, lt);
        if (p.buttons[0] && p.buttons[0].pressed || p.buttons[2] && p.buttons[2].pressed) hb = true;
        if (p.buttons[14] && p.buttons[14].pressed) sx = -1; if (p.buttons[15] && p.buttons[15].pressed) sx = 1;
        const edge = (i, code) => { const b = p.buttons[i] && p.buttons[i].pressed; const key = 'gp' + i; if (b && !this[key]) this.events.push(code); this[key] = b; };
        edge(5, 'KeyE'); edge(4, 'KeyQ'); edge(3, 'KeyC'); edge(9, 'Escape'); edge(1, 'KeyR');
        break;
      }
      if (sx !== 0) as = null; // кнопки/клавиши важнее дрейфующего стика
      if (this.forceSteer != null) as = this.forceSteer;
      const sens = this.sens || 1;
      if (as != null) {
        // аналог: чувствительность меняет кривую отклика (больше — резче в центре)
        this.steer = Math.sign(as) * Math.pow(Math.abs(as), 1 / Math.max(.5, sens)); analog = true;
      } else {
        // клавиши/кнопки: быстрый, но плавный набор руля; на скорости чуть медленнее, возврат быстрее
        const toward = sx !== 0 && (Math.sign(sx) === Math.sign(this.steer) || this.steer === 0);
        const rate = toward ? 5.2 * sens / (1 + speed / 85) : 9;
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
