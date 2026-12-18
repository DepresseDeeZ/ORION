// Subtle synthesized WebAudio sound kit for ORION. Warm sine/triangle harmonic tones through a 2.4 kHz low-pass
// filter — no harsh chiptune square waves. Silent until the first user interaction. Preserves Orion.sfx API.
(() => {
  const R = window.Orion;
  const KEY = 'orion-sound';
  const GAP = { hop: 0.12, stomp: 0.2, bonk: 0.14, pip: 0.08, snore: 1, blip: 0.05, tick: 0.2, key: 0.03, scribble: 0.06, ping: 0.08 };
  let live = null, enabled = true, unlocked = false;
  try { enabled = (localStorage.getItem(KEY) ?? localStorage.getItem('roamie-sound')) !== 'off'; } catch {}
  const last = {};

  const rig = (ac, dest) => {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5;
    const out = ac.createGain();
    out.gain.value = 0.16;
    out.connect(lp); lp.connect(dest);
    return { ac, out };
  };

  const tone = (X, t, { wave = 'sine', f0, f1, dur, vol = 0.35, attack = 0.008 }) => {
    const { ac, out } = X;
    const o = ac.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + dur + 0.04);
  };

  const ctx = () => {
    if (live) { if (live.ac.state === 'suspended') live.ac.resume().catch(() => {}); return live; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { live = rig(new AC(), undefined); } catch { return null; }
    return live;
  };
  const rigWithDest = (ac) => rig(ac, ac.destination);
  const ensureCtx = () => {
    if (live) { if (live.ac.state === 'suspended') live.ac.resume().catch(() => {}); return live; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { const ac = new AC(); live = rigWithDest(ac); } catch { return null; }
    return live;
  };

  const unlock = () => { unlocked = true; ensureCtx(); };
  if (typeof window !== 'undefined') {
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlock, { once: true, passive: true });
  }

  // Soft Constellation cues (same event names expected by core.js, ink.js, ask-bar.js, etc.)
  const RECIPES = {
    hop:      (X, t) => tone(X, t, { f0: 440, f1: 587.33, dur: 0.09, vol: 0.2 }),
    stomp:    (X, t) => tone(X, t, { wave: 'triangle', f0: 140, f1: 82, dur: 0.11, vol: 0.22 }),
    bonk:     (X, t) => tone(X, t, { wave: 'triangle', f0: 196, f1: 110, dur: 0.12, vol: 0.25 }),
    pip:      (X, t) => tone(X, t, { f0: 659.25, f1: 783.99, dur: 0.08, vol: 0.18 }),
    blip:     (X, t) => { tone(X, t, { f0: 523.25, dur: 0.12, vol: 0.2 }); tone(X, t + 0.06, { f0: 659.25, dur: 0.16, vol: 0.22 }); },
    poof:     (X, t) => tone(X, t, { f0: 440, f1: 293.66, dur: 0.14, vol: 0.16 }),
    tick:     (X, t) => tone(X, t, { f0: 880, dur: 0.035, vol: 0.14, attack: 0.003 }),
    key:      (X, t) => tone(X, t, { f0: 740, dur: 0.025, vol: 0.1, attack: 0.002 }),
    scribble: (X, t) => tone(X, t, { f0: 587.33, dur: 0.04, vol: 0.08 }),
    ping:     (X, t) => { tone(X, t, { f0: 587.33, dur: 0.14, vol: 0.22 }); tone(X, t + 0.07, { f0: 880, dur: 0.2, vol: 0.2 }); },
    snore:    (X, t) => tone(X, t, { f0: 164.81, f1: 146.83, dur: 0.28, vol: 0.08, attack: 0.04 }),
  };

  R.sfx = {
    play(name) {
      if (!enabled || !unlocked) return;
      const fn = RECIPES[name]; if (!fn) return;
      const X = ensureCtx(); if (!X || X.ac.state !== 'running') return;
      const t = X.ac.currentTime, g = GAP[name] ?? 0.05;
      if (last[name] != null && t - last[name] < g) return;
      last[name] = t;
      try { fn(X, t); } catch {}
    },
    setEnabled(on) { enabled = !!on; try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch {} },
    isEnabled() { return enabled; },
    unlock,
  };
  // Keep unused helper reference clean
  void ctx;
})();
