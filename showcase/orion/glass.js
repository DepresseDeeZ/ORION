// The card look shared by the Sidekick's own UI (bubbles, the thinking tag, task tags, the step list): smooth Apple
// Liquid Glass rounded cards, frosted obsidian fill, specular white top rim, warm amber accents, and Geist Mono.
(() => {
  const R = window.Orion;
  if (!R || typeof document === 'undefined') return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ACC = '#FF9F2E', HOT = '#F5F7FA', MID = '#9AA3B5', DEEP = '#191C26', EDGE = 'rgba(255,255,255,0.16)';
  const GLASS = 'rgba(15,17,24,0.86)', TEXT = '#F5F7FA', DIM = '#9AA3B5', CORAL = '#FF5C5C', NOTE = '#FF8A5C';
  const MONO = '"Geist Mono", "Orion Arabic", ui-monospace, monospace';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgba = (h, a) => (String(h).startsWith('#') ? `rgba(${hex(h).join(',')},${a})` : h);

  // Tail geometry helper along one side of a rounded rectangle.
  function tailGeom(x, y, w, h, r, tail) {
    if (!tail) return null;
    const SIDE = {
      top: [[x, y], [1, 0], [0, -1]],
      right: [[x + w, y], [0, 1], [1, 0]],
      bottom: [[x + w, y + h], [-1, 0], [0, 1]],
      left: [[x, y + h], [0, -1], [-1, 0]],
    }[tail.side];
    if (!SIDE) return null;
    const [o, e, n] = SIDE, len = Math.abs(e[0]) ? w : h;
    const w0 = clamp(tail.w ?? 14, 8, 22);
    if (len <= r * 2 + w0 + 4) return null;
    const along = clamp(Math.abs(e[0]) ? (tail.at - o[0]) * e[0] : (tail.at - o[1]) * e[1], r + w0 / 2 + 2, len - r - w0 / 2 - 2);
    const base = [o[0] + e[0] * along, o[1] + e[1] * along];
    const to = tail.to ?? [base[0] + n[0] * 12, base[1] + n[1] * 12];
    const depth = clamp((to[0] - base[0]) * n[0] + (to[1] - base[1]) * n[1], 6, tail.max ?? 14);
    const shift = clamp((to[0] - base[0]) * e[0] + (to[1] - base[1]) * e[1], -12, 12);
    const P = (a, d) => [base[0] + e[0] * a + n[0] * d, base[1] + e[1] * a + n[1] * d];
    return { side: tail.side, t0: P(-w0 / 2, 0), c0: P(-w0 * 0.18, 0), tip: P(shift, depth), c1: P(w0 * 0.18, 0), t1: P(w0 / 2, 0) };
  }

  // Smooth Apple rounded-rectangle outline (with optional subtle curved pointer tail).
  // Kept under the legacy export names stepped / steppedPath for existing callers.
  function stepped(x, y, w, h, c = 14, tail = null) {
    const r = clamp(c, 0, Math.min(w, h) / 2);
    const tg = tailGeom(x, y, w, h, r, tail);
    const quad = (p0, cp, p1, n = 6) => Array.from({ length: n }, (_, i) => {
      const t = (i + 1) / n, u = 1 - t;
      return [u * u * p0[0] + 2 * u * t * cp[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * cp[1] + t * t * p1[1]];
    });
    const arc = (cx, cy, a0, a1, n = 6) => Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + ((a1 - a0) * i) / n;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
    const addTail = (pts, side) => {
      if (tg && tg.side === side) pts.push(tg.t0, ...quad(tg.t0, tg.c0, tg.tip), ...quad(tg.tip, tg.c1, tg.t1));
    };
    const pts = [...arc(x + r, y + r, Math.PI, Math.PI * 1.5)];
    addTail(pts, 'top');
    pts.push(...arc(x + w - r, y + r, -Math.PI / 2, 0));
    addTail(pts, 'right');
    pts.push(...arc(x + w - r, y + h - r, 0, Math.PI / 2));
    addTail(pts, 'bottom');
    pts.push(...arc(x + r, y + h - r, Math.PI / 2, Math.PI));
    addTail(pts, 'left');
    return pts;
  }

  function steppedPath(x, y, w, h, c = 14, tail = null) {
    const r = clamp(c, 0, Math.min(w, h) / 2);
    const tg = tailGeom(x, y, w, h, r, tail);
    const p = new Path2D();
    p.moveTo(x + r, y);
    if (tg?.side === 'top') { p.lineTo(tg.t0[0], tg.t0[1]); p.quadraticCurveTo(tg.c0[0], tg.c0[1], tg.tip[0], tg.tip[1]); p.quadraticCurveTo(tg.c1[0], tg.c1[1], tg.t1[0], tg.t1[1]); }
    p.lineTo(x + w - r, y);
    p.arcTo(x + w, y, x + w, y + r, r);
    if (tg?.side === 'right') { p.lineTo(tg.t0[0], tg.t0[1]); p.quadraticCurveTo(tg.c0[0], tg.c0[1], tg.tip[0], tg.tip[1]); p.quadraticCurveTo(tg.c1[0], tg.c1[1], tg.t1[0], tg.t1[1]); }
    p.lineTo(x + w, y + h - r);
    p.arcTo(x + w, y + h, x + w - r, y + h, r);
    if (tg?.side === 'bottom') { p.lineTo(tg.t0[0], tg.t0[1]); p.quadraticCurveTo(tg.c0[0], tg.c0[1], tg.tip[0], tg.tip[1]); p.quadraticCurveTo(tg.c1[0], tg.c1[1], tg.t1[0], tg.t1[1]); }
    p.lineTo(x + r, y + h);
    p.arcTo(x, y + h, x, y + h - r, r);
    if (tg?.side === 'left') { p.lineTo(tg.t0[0], tg.t0[1]); p.quadraticCurveTo(tg.c0[0], tg.c0[1], tg.tip[0], tg.tip[1]); p.quadraticCurveTo(tg.c1[0], tg.c1[1], tg.t1[0], tg.t1[1]); }
    p.lineTo(x, y + r);
    p.arcTo(x, y, x + r, y, r);
    p.closePath();
    return p;
  }

  // Frosted obsidian Liquid Glass with deep ambient shadow, subtle rim stroke, and specular white top highlight.
  function chrome(c, x, y, w, h, o = {}) {
    const isDot = o.glint === false && w <= 12 && h <= 12;
    const r = isDot ? Math.min(w, h) / 2 : (o.corner ?? 14);
    const path = o.path || steppedPath(x, y, w, h, r, o.tail);
    const rim = o.edge ? rgba(o.edge, 0.52) : 'rgba(255,255,255,0.22)';
    c.save();
    c.fillStyle = o.fill || GLASS;
    c.shadowColor = 'rgba(0,0,0,0.48)';
    c.shadowBlur = isDot ? 10 : 24;
    c.shadowOffsetY = isDot ? 2 : 10;
    c.fill(path);
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = rim;
    c.lineWidth = 1;
    c.stroke(path);
    if (o.glint !== false && w > 28) {
      const rr = clamp(r, 4, Math.min(w, h) / 2);
      const gx0 = x + rr, gx1 = x + Math.min(w - rr, Math.max(rr + 12, w * 0.72));
      if (gx1 > gx0) {
        c.strokeStyle = 'rgba(255,255,255,0.22)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(gx0, y + 1);
        c.lineTo(gx1, y + 1);
        c.stroke();
      }
    }
    c.restore();
  }

  const meas = document.createElement('canvas').getContext('2d');
  const textW = (s, font) => { meas.font = font; return meas.measureText(String(s ?? '')).width; };
  // Words typing themselves in; the last couple land bright white. Returns the full width.
  function typed(c, str, x, y, font, color, u = 1, o = {}) {
    str = String(str ?? '');
    c.save(); c.font = R.rtlFont ? R.rtlFont(str, font) : font; c.textBaseline = o.baseline || 'middle'; c.textAlign = 'left';
    const full = c.measureText(str).width, x0 = o.anchor === 'middle' ? x - full / 2 : o.anchor === 'end' ? x - full : x;
    const n = Math.floor(str.length * clamp(u, 0, 1));
    if (n >= str.length) { c.fillStyle = color; c.fillText(str, x0, y); }
    else if (n > 0) { const head = str.slice(0, Math.max(0, n - 2)); c.fillStyle = color; c.fillText(head, x0, y); c.fillStyle = '#FFFFFF'; c.fillText(str.slice(head.length, n), x0 + c.measureText(head).width, y); }
    c.restore();
    return full;
  }
  // Lines of at most w px (a word wider than a line is broken); past max rows the last one ends in an ellipsis.
  function wrapRows(str, w, font, max = Infinity) {
    meas.font = font;
    const fits = (t) => meas.measureText(t).width <= w, rows = [];
    for (const para of String(str ?? '').split('\n')) {
      let row = '';
      for (let wd of para.split(/\s+/).filter(Boolean)) {
        const tr = row ? `${row} ${wd}` : wd;
        if (fits(tr)) { row = tr; continue; }
        if (row) { rows.push(row); row = ''; }
        while (!fits(wd)) { let k = wd.length - 1; while (k > 1 && !fits(wd.slice(0, k))) k--; rows.push(wd.slice(0, k)); wd = wd.slice(k); }
        row = wd;
      }
      rows.push(row);
    }
    if (rows.length > max) {
      const rest = rows.splice(max), full = `${rows[max - 1]} ${rest.join(' ')}`;
      let last = full;
      while (last && !fits(`${last}…`)) last = last.slice(0, -1);
      const sp = last.lastIndexOf(' ');
      if (full[last.length] !== ' ' && sp > last.length * 0.6) last = last.slice(0, sp);
      rows[max - 1] = `${last.trimEnd()}…`;
    }
    return rows;
  }
  // Precision ring points for subtle targeting callouts.
  const ringPts = (cx, cy, r, seed = 0) => Array.from({ length: 36 }, (_, i) => {
    const a = -2.2 + (i / 32) * Math.PI * 2, k = 1 + 0.025 * Math.sin(i * 1.4 + seed);
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k];
  });
  // Precision stroke (soft dark backing so it reads on white, then warm amber or accent colour with subtle glow).
  function pen(c, pts, color, w = 2.0, u = 1) {
    const n = Math.max(2, Math.ceil(pts.length * clamp(u, 0, 1)));
    if (u <= 0) return;
    const path = new Path2D(); pts.slice(0, n).forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])));
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(11,13,20,0.45)'; c.lineWidth = w + 2; c.stroke(path);
    c.shadowColor = rgba(color, 0.55); c.shadowBlur = 6; c.strokeStyle = color; c.lineWidth = w; c.stroke(path);
    c.restore();
  }

  // Smooth Apple pill button: filled is warm amber with dark ink, otherwise frosted glass with specular rim.
  const CHIP_F = `600 11px ${MONO}`, INK_DARK = '#140B02';
  const mix = (a, b, k) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k)).join(',')})`;
  const chipW = (label) => Math.round(textW(label, CHIP_F) + 24);
  function chip(c, x, y, w, h, label, o = {}) {
    const r = h / 2;
    c.save();
    if (o.focus) { c.strokeStyle = HOT; c.lineWidth = 1.5; c.stroke(steppedPath(x - 3, y - 3, w + 6, h + 6, r + 3)); }
    if (o.down) c.translate(0, 1);
    const face = steppedPath(x, y, w, h, r);
    c.shadowColor = 'rgba(0,0,0,0.34)'; c.shadowBlur = 10; c.shadowOffsetY = o.down ? 1 : 3;
    if (o.filled) {
      c.fillStyle = o.hover ? mix(ACC, '#FFFFFF', 0.22) : ACC; c.fill(face);
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.stroke(face);
    } else {
      c.fillStyle = GLASS; c.fill(face);
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      if (o.hover) { c.fillStyle = 'rgba(255,255,255,0.10)'; c.fill(face); }
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1; c.stroke(face);
    }
    c.font = CHIP_F; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.filled ? INK_DARK : TEXT;
    c.fillText(String(label ?? ''), x + w / 2, y + h / 2 + 0.5);
    c.restore();
  }

  R.glass = { ACC, HOT, MID, DEEP, EDGE, GLASS, TEXT, DIM, CORAL, NOTE, MONO, rgba, stepped, steppedPath, chrome, textW, typed, wrapRows, ringPts, pen, chip, chipW, CHIP_H: 24 };
})();
