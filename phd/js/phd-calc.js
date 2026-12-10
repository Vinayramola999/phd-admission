(function () {
  'use strict';
  var box = document.querySelector('[data-phd-calc]');
  if (!box) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEYS = ['tot', 'stp', 'tui', 'ext'];
  function inp(key) { return box.querySelector('[data-in="' + key + '"]'); }
  function out(key) { return box.querySelector('[data-out="' + key + '"]'); }
  function bar(key) { return box.querySelector('[data-bar="' + key + '"]'); }
  function num(key) { var el = inp(key); var v = el ? parseFloat(el.value) : 0; return isFinite(v) && v > 0 ? v : 0; }
  function inr(v) { return v >= 1e7 ? '₹' + (v / 1e7).toFixed(2) + ' Cr' : '₹' + (v / 1e5).toFixed(1) + ' lakh'; }
  function set(el, text) { if (el && el.textContent !== text) el.textContent = text; }
  function targets() {
    var y = num('yrs'), fx = num('fx');
    var t = { stp: y * num('stp') * fx, tui: y * num('tui') * fx, ext: y * num('ext') * fx };
    t.tot = t.stp + t.tui + t.ext;
    return t;
  }
  var shown = targets(), raf = 0;
  function paint(v) { KEYS.forEach(function (k) { set(out(k), inr(v[k])); }); }
  function tween(from, to, ms) {
    cancelAnimationFrame(raf);
    if (reduce) { shown = to; paint(to); return; }
    var start = performance.now();
    (function step(now) {
      var p = Math.max(0, Math.min(1, (now - start) / ms)); // rAF time can be slightly before start
      var e = 1 - Math.pow(1 - p, 3), v = {};
      KEYS.forEach(function (k) { v[k] = from[k] + (to[k] - from[k]) * e; });
      shown = v; paint(v);
      if (p < 1) raf = requestAnimationFrame(step);
    })(start);
  }
  function bars(t) {
    ['stp', 'tui', 'ext'].forEach(function (k) { var b = bar(k); if (b) b.style.width = (t.tot > 0 ? (t[k] / t.tot) * 100 : 0) + '%'; });
  }
  var sayTimer = 0;
  function say(t) { clearTimeout(sayTimer); sayTimer = setTimeout(function () { set(out('say'), 'Estimated total value ' + inr(t.tot)); }, 700); }
  var totalEl = out('tot');
  function bump() { if (reduce || !totalEl) return; totalEl.classList.remove('is-bump'); void totalEl.offsetWidth; totalEl.classList.add('is-bump'); }
  function update() {
    var t = targets(), changed = Math.abs(t.tot - shown.tot) > 0.5;
    tween(shown, t, 450); bars(t); set(out('yrs'), String(num('yrs')));
    if (changed) { bump(); say(t); }
  }
  function intro() {
    var t = targets();
    if (reduce) { paint(t); bars(t); return; }
    bars({ tot: 0, stp: 0, tui: 0, ext: 0 }); void box.offsetWidth;
    tween({ tot: 0, stp: 0, tui: 0, ext: 0 }, t, 1100);
    setTimeout(function () { bars(t); }, 150);
  }
  var cap = box.closest ? box.closest('.phd-cap') : null;
  if (cap && 'MutationObserver' in window) {
    var wasOn = cap.classList.contains('is-on');
    new MutationObserver(function () {
      var on = cap.classList.contains('is-on');
      if (on && !wasOn) intro();
      wasOn = on;
    }).observe(cap, { attributes: true, attributeFilter: ['class'] });
  }
  var yrs = inp('yrs');
  box.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-step]') : null;
    if (!b || !yrs) return;
    var s = parseFloat(yrs.step) || 0.5, min = parseFloat(yrs.min) || 0, max = parseFloat(yrs.max) || 10;
    var v = (parseFloat(yrs.value) || 0) + s * parseFloat(b.getAttribute('data-step'));
    yrs.value = Math.min(max, Math.max(min, Math.round(v / s) * s));
    update();
  });
  box.addEventListener('input', function (e) { if (e.target && e.target.hasAttribute('data-in')) update(); });
  box.addEventListener('wheel', function () { var a = document.activeElement; if (a && a.type === 'number' && box.contains(a)) a.blur(); }, { passive: true });
  paint(shown); bars(shown);
})();
