/*
 * SismoApp — zoom & pan for an image inside a fixed box.
 * Mouse wheel / +,− buttons / keyboard (+ − 0) zoom; drag pans; double-click zooms in;
 * two-finger pinch on touch screens.
 */
(function (root) {
  'use strict';

  function makeZoomable(box, opts) {
    if (!box) return null;
    var img = box.querySelector('img');
    var level = box.querySelector('.mz-level');
    var MIN = 1, MAX = (opts && opts.max) || 8, STEP = 1.35;
    var s = 1, tx = 0, ty = 0;
    var pointers = {}, drag = null, pinch = null;

    function clamp() {
      var w = box.clientWidth, h = box.clientHeight;
      tx = Math.min(0, Math.max(w - w * s, tx));
      ty = Math.min(0, Math.max(h - h * s, ty));
    }
    function apply() {
      clamp();
      img.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
      box.classList.toggle('zoomed', s > 1.001);
      if (level) level.textContent = Math.round(s * 100) + ' %';
    }
    /** Zoom to scale ns keeping the point (cx, cy) of the box fixed. */
    function zoomAt(ns, cx, cy) {
      ns = Math.min(MAX, Math.max(MIN, ns));
      tx = cx - (cx - tx) * (ns / s);
      ty = cy - (cy - ty) * (ns / s);
      s = ns;
      apply();
    }
    function center() { return [box.clientWidth / 2, box.clientHeight / 2]; }
    function local(e) { var r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function reset() { s = 1; tx = 0; ty = 0; apply(); }
    function toggleFull(force) {
      var on = typeof force === 'boolean' ? force : !box.classList.contains('mz-full');
      box.classList.toggle('mz-full', on);
      reset();
      if (on) box.focus();
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && box.classList.contains('mz-full')) toggleFull(false);
    });

    box.addEventListener('wheel', function (e) {
      e.preventDefault();
      var p = local(e);
      zoomAt(s * (e.deltaY < 0 ? STEP : 1 / STEP), p[0], p[1]);
    }, { passive: false });

    box.addEventListener('dblclick', function (e) {
      if (e.target.closest('.mz-tools')) return;
      var p = local(e);
      zoomAt(s * 2, p[0], p[1]);
    });

    box.querySelectorAll('[data-z]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var c = center();
        if (b.dataset.z === 'in') zoomAt(s * STEP, c[0], c[1]);
        else if (b.dataset.z === 'out') zoomAt(s / STEP, c[0], c[1]);
        else if (b.dataset.z === 'full') toggleFull();
        else reset();
      });
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    });

    box.addEventListener('keydown', function (e) {
      var c = center();
      if (e.key === '+' || e.key === '=') { zoomAt(s * STEP, c[0], c[1]); e.preventDefault(); }
      else if (e.key === '-' || e.key === '_') { zoomAt(s / STEP, c[0], c[1]); e.preventDefault(); }
      else if (e.key === '0') { reset(); e.preventDefault(); }
      else if (s > 1 && /^Arrow/.test(e.key)) {
        var d = 40;
        if (e.key === 'ArrowLeft') tx += d; if (e.key === 'ArrowRight') tx -= d;
        if (e.key === 'ArrowUp') ty += d; if (e.key === 'ArrowDown') ty -= d;
        apply(); e.preventDefault();
      }
    });

    box.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.mz-tools')) return;
      box.setPointerCapture(e.pointerId);
      pointers[e.pointerId] = local(e);
      var ids = Object.keys(pointers);
      if (ids.length === 1) {
        drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
        if (s > 1) box.classList.add('dragging');
      } else if (ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: s };
        drag = null;
      }
    });
    box.addEventListener('pointermove', function (e) {
      if (!(e.pointerId in pointers)) return;
      pointers[e.pointerId] = local(e);
      var ids = Object.keys(pointers);
      if (pinch && ids.length === 2) {
        var a = pointers[ids[0]], b = pointers[ids[1]];
        var d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt(pinch.s * d / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      } else if (drag && s > 1) {
        tx = drag.tx + (e.clientX - drag.x);
        ty = drag.ty + (e.clientY - drag.y);
        apply();
      }
    });
    function end(e) {
      delete pointers[e.pointerId];
      if (Object.keys(pointers).length < 2) pinch = null;
      if (!Object.keys(pointers).length) { drag = null; box.classList.remove('dragging'); }
    }
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
    window.addEventListener('resize', apply);

    apply();
    return { reset: reset, zoomAt: zoomAt, get scale() { return s; } };
  }

  root.makeZoomable = makeZoomable;
})(window);
