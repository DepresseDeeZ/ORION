// ORION Constellation renderer: Orion's Belt (Alnitak, Alnilam, Mintaka) in crisp vector geometry,
// with a subtle 7-star Orion figure when thinking, Skydive-calm backing plate, and prefers-reduced-motion support.
// Preserves the Orion.orion interface (level, body, cursor, readout, drawVector) called by 10-dither.js.
(() => {
  const R = window.Orion;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  // cubic-bezier(0.2, 0.8, 0.2, 1) approximation for smooth, non-bouncy settle
  const easeOut = (u) => {
    const t = clamp(u, 0, 1);
    return 1 - Math.pow(1 - t, 3);
  };

  // Orion's Belt: three stars along a slight diagonal (normalized to [-1, 1])
  const BELT = [
    { x: -0.34, y: 0.14, r: 1.0 },   // Alnitak
    { x: 0.0,   y: 0.0,  r: 1.12 },  // Alnilam (center, slightly brighter)
    { x: 0.34,  y: -0.14, r: 0.96 }, // Mintaka
  ];

  // Extended Orion figure for 'think' mode (shoulders, belt, knees/feet)
  const FIGURE = [
    { x: -0.44, y: -0.58, r: 0.95 }, // Betelgeuse
    { x: 0.42,  y: -0.52, r: 0.85 }, // Bellatrix
    ...BELT,
    { x: -0.38, y: 0.62,  r: 0.8 },  // Saiph
    { x: 0.44,  y: 0.56,  r: 1.05 }, // Rigel
  ];
  const FIGURE_EDGES = [
    [0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6],
  ];

  const PAL = {
    voidBg: 'rgba(7, 8, 11, 0.62)',
    hairline: 'rgba(255, 255, 255, 0.08)',
    starlight: '#EDEFF5',
    mist: '#8A90A0',
    rigel: '#9DB8FF',
    betelgeuse: '#FF8A5C',
  };

  R.orion = {
    level(st) {
      const t = st.t || 0;
      if (st.mode === 'talk' && st.voice != null) return clamp(0.28 + st.voice * 0.85, 0, 1);
      if (st.mode === 'talk') return clamp(0.42 + 0.32 * Math.abs(Math.sin(t * 9.5)) + 0.14 * Math.sin(t * 17), 0, 1);
      if (st.mode === 'listen') return clamp(st.heard ?? (0.28 + 0.22 * Math.abs(Math.sin(t * 3.6))), 0, 1);
      if (st.mode === 'think') return 0.35;
      return 0.12 + 0.04 * Math.sin(t * 1.2);
    },

    // Mark bounding box corners in the dither grid so 10-dither.js's prepare() computes the exact dirty/hit rect.
    body(k, cx, cy, rad) {
      const e = Math.ceil(rad * 1.35);
      k.put(cx - e, cy - e, 1);
      k.put(cx + e, cy + e, 1);
    },

    cursor(k, cx, cy) {
      const e = 9;
      k.put(cx - e, cy - e, 1);
      k.put(cx + e, cy + e, 1);
    },

    readout() {},

    drawVector(ctx, bx, by, rad, st, env = {}) {
      const t = st.t || 0;
      const dt = st.dt ?? 0.016;
      const reduced = !!env.reduced;
      const mode = st.mode; // null (idle), 'listen', 'think', 'talk'
      const active = mode === 'listen' || mode === 'think' || mode === 'talk';
      const isUpset = st.act === 'upset' || st.feel === 'angry' || st.feel === 'shout';
      const v = this.level(st);

      // Smooth 280ms wake transition (cubic-bezier(0.2, 0.8, 0.2, 1))
      const wakeTarget = active ? 1 : 0;
      if (reduced) {
        st._wake = wakeTarget;
      } else {
        const rate = dt / 0.28;
        st._wake = st._wake == null ? wakeTarget : clamp(st._wake + (wakeTarget > st._wake ? rate : -rate), 0, 1);
      }
      const wake = easeOut(st._wake);

      ctx.save();
      ctx.imageSmoothingEnabled = true;

      if (env.mx) {
        ctx.translate(bx, by - env.mx.lift);
        ctx.rotate(env.mx.rot);
        ctx.scale(Math.max(env.mx.sx, 0.0001), Math.max(env.mx.sy, 0.0001));
        ctx.translate(-bx, -by);
      }

      if (env.form === 'cursor') {
        this._drawCursor(ctx, bx, by, rad, st, env, wake, v, isUpset, reduced);
        ctx.restore();
        return;
      }

      // Calm Void backing plate with 1px hairline
      const plateR = rad * 1.12;
      ctx.beginPath();
      ctx.arc(bx, by, plateR, 0, TAU);
      ctx.fillStyle = PAL.voidBg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = isUpset ? 'rgba(255, 138, 92, 0.35)' : PAL.hairline;
      ctx.stroke();

      // Listening: faint expanding Rigel ring responding to mic level
      if (mode === 'listen' && !reduced) {
        const phase = (t * 0.85) % 1;
        const ringR = plateR + phase * rad * (0.45 + v * 0.45);
        ctx.beginPath();
        ctx.arc(bx, by, ringR, 0, TAU);
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(157, 184, 255, ${(1 - phase) * (0.28 + v * 0.35)})`;
        ctx.stroke();
      }

      // Thinking: subtle 7-star Orion figure drifting slowly
      if (mode === 'think') {
        const driftX = reduced ? 0 : Math.sin(t * 0.7) * rad * 0.03;
        const driftY = reduced ? 0 : Math.cos(t * 0.55) * rad * 0.03;
        const figPts = FIGURE.map((s) => ({
          x: bx + s.x * rad * 0.74 + driftX,
          y: by + s.y * rad * 0.74 + driftY,
          r: s.r,
        }));
        ctx.beginPath();
        for (const [a, b] of FIGURE_EDGES) {
          ctx.moveTo(figPts[a].x, figPts[a].y);
          ctx.lineTo(figPts[b].x, figPts[b].y);
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(237, 239, 245, 0.18)';
        ctx.stroke();

        for (let i = 0; i < figPts.length; i++) {
          if (i >= 2 && i <= 4) continue; // belt drawn below
          const p = figPts[i];
          const sr = Math.max(1.3, rad * 0.042 * p.r);
          ctx.beginPath();
          ctx.arc(p.x, p.y, sr, 0, TAU);
          ctx.fillStyle = i === 6 ? 'rgba(157, 184, 255, 0.75)' : 'rgba(237, 239, 245, 0.55)';
          ctx.fill();
        }
      }

      // Orion's Belt: three stars in a slight diagonal
      const scale = rad * 0.72;
      const breath = reduced ? 0 : Math.sin(t * 1.6) * rad * 0.015;
      const beltPts = BELT.map((s, idx) => {
        const pulse = mode === 'talk' && !reduced ? Math.sin(t * 8 + idx * 0.9) * v * 0.12 : 0;
        return {
          x: bx + s.x * scale + (st.look?.[0] ?? 0) * rad * 0.05,
          y: by + s.y * scale + breath + (st.look?.[1] ?? 0) * rad * 0.04,
          r: Math.max(1.8, rad * 0.072 * s.r * (1 + (mode === 'listen' || mode === 'talk' ? v * 0.42 : 0) + pulse)),
        };
      });

      // Connecting 1px constellation line appears over 280ms on wake
      if (wake > 0.02) {
        ctx.beginPath();
        ctx.moveTo(beltPts[0].x, beltPts[0].y);
        ctx.lineTo(beltPts[1].x, beltPts[1].y);
        ctx.lineTo(beltPts[2].x, beltPts[2].y);
        ctx.lineWidth = 1;
        ctx.strokeStyle = isUpset
          ? `rgba(255, 138, 92, ${0.55 * wake})`
          : `rgba(157, 184, 255, ${0.58 * wake})`;
        ctx.stroke();
      }

      // Star halos & crisp Starlight cores
      const alpha = lerp(0.5, 1.0, wake);
      for (const p of beltPts) {
        const haloR = p.r * (2.6 + (active ? v * 1.1 : 0));
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
        grad.addColorStop(0, isUpset ? `rgba(255, 138, 92, ${0.38 * alpha})` : `rgba(157, 184, 255, ${0.32 * alpha})`);
        grad.addColorStop(1, 'rgba(157, 184, 255, 0)');
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloR, 0, TAU);
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fillStyle = isUpset ? PAL.betelgeuse : `rgba(237, 239, 245, ${alpha})`;
        ctx.fill();
      }

      ctx.restore();
    },

    _drawCursor(ctx, bx, by, rad, st, env, wake, v, isUpset, reduced) {
      const r = Math.max(12, rad * 0.65);
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, TAU);
      ctx.fillStyle = PAL.voidBg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = isUpset ? 'rgba(255, 138, 92, 0.45)' : `rgba(157, 184, 255, ${0.22 + wake * 0.35})`;
      ctx.stroke();

      // 3-star mini belt inside cursor reticle
      const sc = r * 0.52;
      for (let i = 0; i < BELT.length; i++) {
        const s = BELT[i];
        const px = bx + s.x * sc;
        const py = by + s.y * sc;
        const sr = 1.6 + (st.mode === 'talk' && !reduced ? v * 0.8 : 0);
        ctx.beginPath();
        ctx.arc(px, py, sr, 0, TAU);
        ctx.fillStyle = isUpset ? PAL.betelgeuse : PAL.starlight;
        ctx.fill();
      }

      // Crisp hairline tick toward hotspot (hx, hy)
      if (env.hx != null && env.hy != null) {
        const dx = bx - env.hx, dy = by - env.hy, d = Math.hypot(dx, dy) || 1;
        ctx.beginPath();
        ctx.moveTo(env.hx, env.hy);
        ctx.lineTo(env.hx + (dx / d) * 6, env.hy + (dy / d) * 6);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = PAL.rigel;
        ctx.stroke();
      }
    },
  };
})();
