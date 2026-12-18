// ORION: lightweight pseudo-3D 4-point glass star prism (Gemini/Siri-inspired) with human-like emotions.
// Pure Canvas2D gradients + bezier silhouette (no heavy 3D meshes), running smoothly at 60fps.
// Preserves the Orion.orion interface (level, body, cursor, readout, drawVector) called by 10-dither.js.
(() => {
  const R = window.Orion;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  // Trace a smooth sculpted 4-point star/diamond (Gemini-spark inspired, rounded organic waist).
  const sparkPath = (ctx, cx, cy, rx, ry, pinch = 0.42) => {
    const px = rx * pinch, py = ry * pinch;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.bezierCurveTo(cx + px * 0.45, cy - py * 0.55, cx + px * 0.55, cy - py * 0.45, cx + rx, cy);
    ctx.bezierCurveTo(cx + px * 0.55, cy + py * 0.45, cx + px * 0.45, cy + py * 0.55, cx, cy + ry);
    ctx.bezierCurveTo(cx - px * 0.45, cy + py * 0.55, cx - px * 0.55, cy + py * 0.45, cx - rx, cy);
    ctx.bezierCurveTo(cx - px * 0.55, cy - py * 0.45, cx - px * 0.45, cy - py * 0.55, cx, cy - ry);
    ctx.closePath();
  };

  // Detect active emotion from Orion's state bag.
  const moodOf = (st) => {
    if (st.dizzy > 0.5) return 'dizzy';
    if (st.sleepy > 0.5) return 'sleepy';
    if (st.act === 'upset' || st.feel === 'angry' || st.feel === 'shout') return 'angry';
    if (st.act === 'hype' || st.happy > 0.5) return 'happy';
    if (st.wide > 0.5) return 'surprised';
    if (st.mode === 'think') return 'think';
    if (st.mode === 'listen') return 'listen';
    if (st.mode === 'talk') return 'talk';
    return 'idle';
  };

  // Draw crisp human-like eyes, eyebrows, blush, and mouth inside the crystal face.
  const drawFace = (ctx, fx, fy, s, mood, st, t, v, ink, glow) => {
    const eyeX = s * 0.27;
    const eyeY = -s * 0.04;
    const open = st.open != null ? clamp(st.open, 0, 1) : 1;
    const blink = open < 0.25 || mood === 'sleepy';

    // Subtle rosy/amber cheek glow on happy/warm/talk
    if (mood === 'happy' || mood === 'talk' || mood === 'listen') {
      ctx.save();
      ctx.fillStyle = mood === 'angry' ? 'rgba(255,70,70,0.3)' : 'rgba(255,214,138,0.28)';
      ctx.beginPath(); ctx.ellipse(fx - eyeX * 1.15, fy + s * 0.16, s * 0.13, s * 0.065, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(fx + eyeX * 1.15, fy + s * 0.16, s * 0.13, s * 0.065, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Eyes
    const drawEye = (side) => {
      const ex = fx + side * eyeX;
      const ey = fy + eyeY;
      if (mood === 'dizzy') {
        const d = s * 0.085;
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, s * 0.055);
        ctx.beginPath(); ctx.moveTo(ex - d, ey - d); ctx.lineTo(ex + d, ey + d);
        ctx.moveTo(ex + d, ey - d); ctx.lineTo(ex - d, ey + d); ctx.stroke();
        return;
      }
      if (mood === 'happy') {
        // Joyful ^ ^ curved eyes
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.8, s * 0.068);
        ctx.beginPath();
        ctx.arc(ex, ey + s * 0.05, s * 0.105, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        return;
      }
      if (blink) {
        ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.6, s * 0.055);
        ctx.beginPath(); ctx.moveTo(ex - s * 0.095, ey + s * 0.02);
        ctx.quadraticCurveTo(ex, ey + s * 0.065, ex + s * 0.095, ey + s * 0.02); ctx.stroke();
        return;
      }
      const rx = s * (mood === 'surprised' ? 0.095 : 0.082);
      const ry = s * (mood === 'angry' ? 0.07 : mood === 'think' ? 0.082 : mood === 'surprised' ? 0.125 : 0.108) * Math.max(0.25, open);
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, mood === 'angry' ? side * 0.16 : 0, 0, TAU); ctx.fill();
      // Glossy catchlight spark for human warmth
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath(); ctx.arc(ex - rx * 0.3, ey - ry * 0.32, Math.max(1, rx * 0.36), 0, TAU); ctx.fill();
    };
    drawEye(-1);
    drawEye(1);

    // Expressive eyebrows
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.3, s * 0.048);
    if (mood === 'angry') {
      ctx.beginPath(); ctx.moveTo(fx - eyeX - s * 0.09, fy - s * 0.22); ctx.lineTo(fx - eyeX + s * 0.08, fy - s * 0.12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + eyeX + s * 0.09, fy - s * 0.22); ctx.lineTo(fx + eyeX - s * 0.08, fy - s * 0.12); ctx.stroke();
    } else if (mood === 'think') {
      // One raised brow, one flat strict brow
      ctx.beginPath(); ctx.moveTo(fx - eyeX - s * 0.09, fy - s * 0.18); ctx.lineTo(fx - eyeX + s * 0.08, fy - s * 0.18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + eyeX - s * 0.08, fy - s * 0.22); ctx.quadraticCurveTo(fx + eyeX, fy - s * 0.28, fx + eyeX + s * 0.09, fy - s * 0.20); ctx.stroke();
    } else if (mood === 'surprised' || mood === 'listen') {
      ctx.beginPath(); ctx.arc(fx - eyeX, fy - s * 0.17, s * 0.095, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(fx + eyeX, fy - s * 0.17, s * 0.095, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.arc(fx - eyeX, fy - s * 0.14, s * 0.085, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(fx + eyeX, fy - s * 0.14, s * 0.085, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
    }

    // Mouth / voice-reactive expression
    const my = fy + s * 0.22;
    ctx.strokeStyle = ink; ctx.fillStyle = ink;
    ctx.lineWidth = Math.max(1.4, s * 0.048);
    if (mood === 'talk') {
      const mh = Math.max(s * 0.045, s * (0.06 + v * 0.12));
      ctx.beginPath(); ctx.ellipse(fx, my, s * 0.115, mh, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(fx, my + mh * 0.28, s * 0.07, mh * 0.45, 0, 0, TAU); ctx.fill();
    } else if (mood === 'happy') {
      ctx.beginPath(); ctx.arc(fx, my - s * 0.04, s * 0.125, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    } else if (mood === 'angry') {
      ctx.beginPath(); ctx.arc(fx, my + s * 0.12, s * 0.11, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
    } else if (mood === 'surprised') {
      ctx.beginPath(); ctx.ellipse(fx, my + s * 0.01, s * 0.06, s * 0.08, 0, 0, TAU); ctx.stroke();
    } else if (mood === 'think') {
      ctx.beginPath(); ctx.moveTo(fx - s * 0.075, my + s * 0.01); ctx.lineTo(fx + s * 0.085, my - s * 0.02); ctx.stroke();
    } else if (mood === 'sleepy') {
      ctx.beginPath(); ctx.arc(fx, my, s * 0.045, 0, TAU); ctx.stroke();
    } else {
      // Calm confident smirk/smile
      ctx.beginPath(); ctx.moveTo(fx - s * 0.10, my - s * 0.01);
      ctx.quadraticCurveTo(fx + s * 0.01, my + s * 0.085, fx + s * 0.11, my - s * 0.02); ctx.stroke();
    }
    ctx.restore();
  };

  R.orion = {
    level(st) {
      const t = st.t || 0;
      if (st.mode === 'talk' && st.voice != null) return clamp(st.voice * 1.45, 0, 1);
      if (st.mode === 'talk') return clamp(0.45 + 0.45 * Math.abs(Math.sin(t * 11)) * (0.55 + 0.45 * Math.abs(Math.sin(t * 3.1 + 1))), 0, 1);
      if (st.mode === 'listen') return clamp(st.heard ?? (0.3 + 0.2 * Math.abs(Math.sin(t * 3.5))), 0, 1);
      if (st.mode === 'think') return 0.4;
      return 0.08 + 0.03 * Math.sin(t * 1.8);
    },

    body(k, cx, cy, rad) {
      const e = Math.ceil(rad * 1.55);
      k.put(cx - e, cy - e, 1);
      k.put(cx + e, cy + e, 1);
    },

    cursor(k, cx, cy) {
      const e = 11;
      k.put(cx - e, cy - e, 1);
      k.put(cx + e, cy + e, 1);
    },

    readout() {},

    drawVector(ctx, bx, by, rad, st, env = {}) {
      const t = st.t || 0;
      const reduced = !!env.reduced;
      const isCursor = env.form === 'cursor';
      const mood = moodOf(st);
      const v = this.level(st);
      const lx = clamp(st.look?.[0] ?? 0, -1, 1);
      const ly = clamp(st.look?.[1] ?? 0, -1, 1);
      const angry = mood === 'angry';
      const sleepy = mood === 'sleepy';
      const breath = reduced ? 0 : Math.sin(t * (mood === 'talk' ? 5.2 : mood === 'happy' ? 4.4 : 2.1)) * (rad * 0.045);
      const shake = !reduced && angry ? Math.sin(t * 38) * rad * 0.03 : 0;
      const tilt = reduced ? 0 : lx * 0.14 + (mood === 'think' ? -0.10 : mood === 'listen' ? 0.07 : mood === 'happy' ? Math.sin(t * 5) * 0.06 : 0);
      const cy = by + breath - (mood === 'happy' && !reduced ? Math.abs(Math.sin(t * 5.2)) * rad * 0.08 : 0);
      const cx = bx + shake;
      const r = isCursor ? Math.max(9.5, rad * 0.92) : rad * 1.12;
      const dim = sleepy ? 0.72 : 1;

      ctx.save();
      if (env.mx) {
        ctx.translate(bx, by - env.mx.lift);
        ctx.rotate(env.mx.rot);
        ctx.scale(Math.max(env.mx.sx, 0.0001), Math.max(env.mx.sy, 0.0001));
        ctx.translate(-bx, -by);
      }

      // Soft ambient liquid-gold aura (crimson-amber when angry)
      const auraR = r * (1.42 + v * 0.22);
      const aura = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, auraR);
      if (angry) {
        aura.addColorStop(0, `rgba(255,95,55,${0.48 * dim})`);
        aura.addColorStop(0.55, `rgba(215,45,35,${0.18 * dim})`);
        aura.addColorStop(1, 'rgba(215,45,35,0)');
      } else {
        aura.addColorStop(0, `rgba(255,186,68,${0.42 * dim})`);
        aura.addColorStop(0.55, `rgba(255,132,28,${0.16 * dim})`);
        aura.addColorStop(1, 'rgba(255,132,28,0)');
      }
      ctx.beginPath(); ctx.arc(cx, cy, auraR, 0, TAU); ctx.fillStyle = aura; ctx.fill();

      // Siri-style voice ribbon wave beneath the star when listening/talking
      if (!isCursor && (mood === 'talk' || mood === 'listen')) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          const rw = r * 1.15;
          const amp = r * (0.06 + v * 0.18) * (k ? 0.6 : 1);
          const ph = t * (mood === 'talk' ? 10 : 5) + k * 1.8;
          for (let i = 0; i <= 20; i++) {
            const u = i / 20;
            const envW = Math.sin(u * Math.PI);
            const wx = cx - rw + u * rw * 2;
            const wy = cy + r * 0.92 + Math.sin(u * Math.PI * 3 + ph) * amp * envW;
            if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.strokeStyle = k ? 'rgba(255,232,175,0.55)' : 'rgba(255,159,46,0.82)';
          ctx.lineWidth = Math.max(1.2, (k ? 1.4 : 2.2) * (r / 24));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Sculpted pseudo-3D 4-point glass star body
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      // Grounded pseudo-3D bevel shadow layer
      sparkPath(ctx, lx * r * 0.06, r * 0.07, r * 1.04, r * 1.08, 0.56);
      ctx.fillStyle = angry ? 'rgba(70,12,10,0.48)' : 'rgba(42,22,4,0.48)';
      ctx.fill();

      // Main glass prism gradient
      const rx = r * (1.02 + v * 0.05);
      const ry = r * (1.08 - v * 0.03);
      sparkPath(ctx, 0, 0, rx, ry, 0.58);
      const bg = ctx.createLinearGradient(-rx * 0.65, -ry * 0.85, rx * 0.7, ry * 0.85);
      if (angry) {
        bg.addColorStop(0, '#FFD4C2');
        bg.addColorStop(0.28, '#FF683B');
        bg.addColorStop(0.68, '#A91F24');
        bg.addColorStop(1, '#2D0A10');
      } else {
        bg.addColorStop(0, '#FFF6DA');
        bg.addColorStop(0.28, '#FFB845');
        bg.addColorStop(0.68, '#CF6A08');
        bg.addColorStop(1, '#2B1605');
      }
      ctx.fillStyle = bg;
      ctx.fill();

      // Inner dark obsidian-amber glass face plate for high-contrast expressive eyes
      sparkPath(ctx, lx * r * 0.05, ly * r * 0.04, rx * 0.72, ry * 0.70, 0.68);
      const fg = ctx.createRadialGradient(-r * 0.12, -r * 0.22, r * 0.05, 0, 0, r * 0.78);
      fg.addColorStop(0, angry ? 'rgba(54,14,16,0.88)' : 'rgba(40,26,12,0.86)');
      fg.addColorStop(1, 'rgba(12,10,14,0.94)');
      ctx.fillStyle = fg;
      ctx.fill();

      // Crisp specular glass sheen along top-left curve
      ctx.save();
      sparkPath(ctx, 0, 0, rx * 0.96, ry * 0.96, 0.58);
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(-rx * 0.24, -ry * 0.42, rx * 0.52, ry * 0.22, -0.45, 0, TAU);
      const sg = ctx.createLinearGradient(0, -ry * 0.7, 0, -ry * 0.12);
      sg.addColorStop(0, 'rgba(255,255,255,0.68)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.restore();

      // Crisp outer bevel rim
      sparkPath(ctx, 0, 0, rx, ry, 0.58);
      ctx.lineWidth = Math.max(1.2, r * 0.045);
      ctx.strokeStyle = angry ? 'rgba(255,190,170,0.85)' : 'rgba(255,232,175,0.85)';
      ctx.stroke();

      // Human-feeling expressive face shifted slightly by gaze for pseudo-3D depth
      drawFace(ctx, lx * r * 0.13, ly * r * 0.10, r * 0.78, mood, st, t, v, angry ? '#FF8B70' : '#FFE3A0', angry ? '#FF3B4E' : '#FF9F2E');

      // Tiny sleepy Z
      if (sleepy && !isCursor && !reduced) {
        const zx = rx * 0.75, zy = -ry * 0.58 - ((t * 14) % 10);
        ctx.font = `600 ${Math.max(9, Math.round(r * 0.34))}px "Geist Sans", sans-serif`;
        ctx.fillStyle = 'rgba(255,227,160,0.82)';
        ctx.fillText('z', zx, zy);
      }
      // Subtle thinking orbit dot
      if (mood === 'think' && !isCursor && !reduced) {
        for (let i = 0; i < 3; i++) {
          const dy = Math.sin(t * 7 + i * 0.9) * r * 0.05;
          ctx.beginPath(); ctx.arc(rx * 0.68 + i * r * 0.16, -ry * 0.62 + dy, Math.max(1.5, r * 0.055), 0, TAU);
          ctx.fillStyle = '#FFE3A0'; ctx.fill();
        }
      }
      ctx.restore();

      // Pointer tip for cursor mode
      if (isCursor && env.hx != null && env.hy != null) {
        const dx = env.hx - cx, dy = env.hy - cy, d = Math.hypot(dx, dy) || 1;
        const ux = dx / d, uy = dy / d, px = -uy, py = ux;
        ctx.beginPath();
        ctx.moveTo(env.hx, env.hy);
        ctx.lineTo(env.hx - ux * 8.5 + px * 2.8, env.hy - uy * 8.5 + py * 2.8);
        ctx.lineTo(env.hx - ux * 8.5 - px * 2.8, env.hy - uy * 8.5 - py * 2.8);
        ctx.closePath();
        ctx.fillStyle = '#FFE3A0'; ctx.fill();
      }
      ctx.restore();
    },
  };
})();
