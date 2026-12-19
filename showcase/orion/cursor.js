// Skydive-style gliding AI cursor & click-ripple overlay.
// Attached to window.Orion.aiCursor; host.js calls move(x, y, { bounds, label }) on every real OS step
// and hide() when the action finishes. Pure pointer-events:none SVG/DOM — never steals clicks.
(() => {
  'use strict';
  const Orion = (window.Orion = window.Orion || {});
  const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const STYLE = `
    .orion-ai-layer {
      position: fixed; inset: 0; pointer-events: none; z-index: 9999; overflow: hidden;
    }
    .orion-ai-cursor {
      position: fixed; left: 0; top: 0; width: 0; height: 0;
      opacity: 0; transform: translate3d(0, 0, 0);
      transition: opacity 220ms cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform, opacity;
    }
    .orion-ai-cursor.on { opacity: 1; }
    .orion-ai-arrow {
      position: absolute; left: -2px; top: -2px;
      width: 22px; height: 22px;
      filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.35));
      transform-origin: 2px 2px;
    }
    .orion-ai-cursor.press .orion-ai-arrow {
      animation: orion-cursor-press 180ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    @keyframes orion-cursor-press {
      0% { transform: scale(1); }
      45% { transform: scale(0.84); }
      100% { transform: scale(1); }
    }
    .orion-ai-label {
      position: absolute; left: 16px; top: 15px;
      padding: 2px 8px; border-radius: 999px;
      background: #111110; color: #FFFFFF;
      border: 1px solid rgba(255, 255, 255, 0.22);
      font: 600 10px/1.3 "Geist Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
      letter-spacing: 0.04em; white-space: nowrap;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .orion-ai-target {
      position: fixed; border-radius: 8px;
      border: 1.5px solid rgba(17, 17, 16, 0.55);
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.65), inset 0 0 0 999px rgba(255, 160, 50, 0.08);
      opacity: 0; pointer-events: none;
      transition: opacity 200ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    }
    .orion-ai-target.on { opacity: 1; }
    .orion-ai-ripple {
      position: fixed; width: 12px; height: 12px; margin: -6px 0 0 -6px;
      border-radius: 50%; border: 2px solid #111110;
      box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.78);
      pointer-events: none; opacity: 0;
      animation: orion-ripple 560ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .orion-ai-ripple.outer {
      border-color: rgba(255, 159, 46, 0.9);
      animation-delay: 80ms;
      animation-duration: 640ms;
    }
    @keyframes orion-ripple {
      0% { opacity: 0.9; transform: scale(0.8); }
      100% { opacity: 0; transform: scale(4.6); }
    }
  `;

  let layer = null, cur = null, lbl = null, tgt = null;
  let pos = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
  let raf = 0, idleTimer = 0, pressTimer = 0;

  function ensure() {
    if (layer) return;
    const style = document.createElement('style');
    style.textContent = STYLE;
    document.head.appendChild(style);

    layer = document.createElement('div');
    layer.className = 'orion-ai-layer';
    layer.setAttribute('aria-hidden', 'true');

    tgt = document.createElement('div');
    tgt.className = 'orion-ai-target';

    cur = document.createElement('div');
    cur.className = 'orion-ai-cursor';
    cur.innerHTML = `<svg class="orion-ai-arrow" viewBox="0 0 24 24" fill="none">
      <path d="M4.5 3.5L19.5 11.2L12.6 13.1L9.7 19.8L4.5 3.5Z" fill="#111110" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>
    </svg>`;
    lbl = document.createElement('span');
    lbl.className = 'orion-ai-label';
    lbl.textContent = 'ORION';
    cur.appendChild(lbl);

    layer.append(tgt, cur);
    document.body.appendChild(layer);
  }

  function ripple(x, y) {
    if (!layer || reduced()) return;
    for (const cls of ['orion-ai-ripple', 'orion-ai-ripple outer']) {
      const r = document.createElement('div');
      r.className = cls;
      r.style.left = `${x}px`;
      r.style.top = `${y}px`;
      layer.appendChild(r);
      setTimeout(() => r.remove(), 760);
    }
    cur.classList.remove('press');
    void cur.offsetWidth;
    cur.classList.add('press');
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => cur.classList.remove('press'), 220);
  }

  function showTarget(bounds) {
    if (!tgt || !Array.isArray(bounds) || bounds.length !== 4) { tgt?.classList.remove('on'); return; }
    const [x, y, w, h] = bounds;
    const pad = 4;
    tgt.style.left = `${Math.max(0, x - pad)}px`;
    tgt.style.top = `${Math.max(0, y - pad)}px`;
    tgt.style.width = `${Math.max(16, w + pad * 2)}px`;
    tgt.style.height = `${Math.max(16, h + pad * 2)}px`;
    tgt.classList.add('on');
  }

  function move(tx, ty, { bounds = null, label = '' } = {}) {
    ensure();
    if (label) lbl.textContent = String(label).slice(0, 18);
    clearTimeout(idleTimer);
    cur.classList.add('on');
    showTarget(bounds);
    cancelAnimationFrame(raf);

    const sx = pos.x, sy = pos.y;
    const dx = tx - sx, dy = ty - sy;
    const dist = Math.hypot(dx, dy);

    if (reduced() || dist < 4) {
      pos = { x: tx, y: ty };
      cur.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      ripple(tx, ty);
      idleTimer = setTimeout(hide, 1800);
      return;
    }

    // Subtle quadratic Bezier arc so movement reads like a natural human hand glide
    const arc = Math.min(48, dist * 0.14) * (dx >= 0 ? -1 : 1);
    const len = Math.max(1, dist);
    const cx = (sx + tx) / 2 - (dy / len) * arc;
    const cy = (sy + ty) / 2 + (dx / len) * arc;
    const dur = Math.min(440, Math.max(200, dist * 0.55));
    const t0 = performance.now();

    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      // Ease-out quintic
      const e = 1 - Math.pow(1 - p, 4.2);
      const u = 1 - e;
      const x = u * u * sx + 2 * u * e * cx + e * e * tx;
      const y = u * u * sy + 2 * u * e * cy + e * e * ty;
      pos = { x, y };
      cur.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (p < 1) {
        raf = requestAnimationFrame(step);
      } else {
        ripple(tx, ty);
        idleTimer = setTimeout(hide, 1800);
      }
    };
    raf = requestAnimationFrame(step);
  }

  function hide() {
    clearTimeout(idleTimer);
    cancelAnimationFrame(raf);
    cur?.classList.remove('on', 'press');
    tgt?.classList.remove('on');
  }

  Orion.aiCursor = { move, ripple, hide };
})();
