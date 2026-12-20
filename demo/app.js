// ORION Interactive Web Demo — Skydive Paper / Obsidian UI
// Zero-build showcase: floating window, gliding Bezier cursor, persona orbs,
// Obsidian wikilink memory graph, simultaneous streaming text + speech,
// optional visitor Gemini/Ollama BYOK, and built-in per-session rate limits.

const PERSONAS = [
  { id: 'jarvis', name: 'JARVIS', wake: 'Hey Jarvis', color: '#E89B2D', ring: '#FFD07B' },
  { id: 'orion',  name: 'ORION',  wake: 'Hey Orion',  color: '#D98A1A', ring: '#F4C675' },
  { id: 'nova',   name: 'NOVA',   wake: 'Hey Nova',   color: '#64748B', ring: '#CBD5E1' },
  { id: 'vex',    name: 'VEX',    wake: 'Hey Vex',    color: '#DC2626', ring: '#FCA5A5' },
  { id: 'luma',   name: 'LUMA',   wake: 'Hey Luma',   color: '#E17A8C', ring: '#FBCFE8' },
  { id: 'kai',    name: 'KAI',    wake: 'Hey Kai',    color: '#7C3AED', ring: '#C4B5FD' },
  { id: 'mira',   name: 'MIRA',   wake: 'Hey Mira',   color: '#0D9488', ring: '#99F6E4' },
];

const MAX_TURNS = 12;
const SESSION_MS = 5 * 60 * 1000;

let state = {
  persona: PERSONAS[0],
  mood: 'idle',
  turnsLeft: MAX_TURNS,
  expiresAt: Date.now() + SESSION_MS,
  mode: sessionStorage.getItem('orion_demo_mode') || 'demo',
  ollamaUrl: sessionStorage.getItem('orion_demo_ollama_url') || 'http://127.0.0.1:11434',
  ollamaModel: sessionStorage.getItem('orion_demo_ollama_model') || 'qwen2.5:3b',
  speaking: false,
  micActive: false,
};

const $ = (id) => document.getElementById(id);

// ---------- Theme ----------
const themeBtn = $('themeBtn');
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  themeBtn.textContent = next === 'dark' ? 'Light' : 'Dark';
});

// ---------- Quota Timer ----------
function updateQuota() {
  const rem = Math.max(0, state.expiresAt - Date.now());
  const mm = String(Math.floor(rem / 60000)).padStart(2, '0');
  const ss = String(Math.floor((rem % 60000) / 1000)).padStart(2, '0');
  if (rem === 0) {
    state.turnsLeft = MAX_TURNS;
    state.expiresAt = Date.now() + SESSION_MS;
  }
  $('quotaText').textContent = `${state.turnsLeft} turns · ${mm}:${ss}`;
}
setInterval(updateQuota, 1000);
updateQuota();

function consumeTurn() {
  if (state.turnsLeft <= 0) {
    showReply('Session demo limit reached (12 turns / 5 min). It resets automatically when the timer ends.', 'Limit');
    return false;
  }
  state.turnsLeft--;
  updateQuota();
  return true;
}

// ---------- Tabs ----------
document.querySelectorAll('.tab').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
function switchTab(name) {
  document.querySelectorAll('.tab').forEach((b) => {
    const on = b.dataset.tab === name;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${name}`));
  if (name === 'memory') drawGraph();
}

// ---------- Draggable Floating Window ----------
const win = $('orionWin');
const dragBar = $('winDrag');
let drag = null;
dragBar.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button') || window.innerWidth <= 780) return;
  const rect = win.getBoundingClientRect();
  const stageRect = $('stage').getBoundingClientRect();
  win.style.transform = 'none';
  win.style.left = `${rect.left - stageRect.left}px`;
  win.style.top = `${rect.top - stageRect.top}px`;
  drag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
  dragBar.setPointerCapture(e.pointerId);
});
dragBar.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const stageRect = $('stage').getBoundingClientRect();
  const maxX = Math.max(0, stageRect.width - win.offsetWidth);
  const maxY = Math.max(0, stageRect.height - win.offsetHeight);
  const x = Math.min(maxX, Math.max(0, e.clientX - stageRect.left - drag.dx));
  const y = Math.min(maxY, Math.max(0, e.clientY - stageRect.top - drag.dy));
  win.style.left = `${x}px`;
  win.style.top = `${y}px`;
});
dragBar.addEventListener('pointerup', () => { drag = null; });
$('resetWinBtn').addEventListener('click', () => {
  win.style.left = '50%';
  win.style.top = '50%';
  win.style.transform = 'translate(-50%, -50%)';
});

// ---------- Personas & Lightweight Vector Orb ----------
const personaRow = $('personaRow');
PERSONAS.forEach((p) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `persona-btn${p.id === state.persona.id ? ' active' : ''}`;
  b.textContent = p.name;
  b.addEventListener('click', () => {
    state.persona = p;
    document.querySelectorAll('.persona-btn').forEach((el) => el.classList.toggle('active', el === b));
    $('activePersonaLabel').textContent = p.name;
    $('activeWakeLabel').textContent = `Say “${p.wake}”`;
    $('cursorPill').textContent = p.name;
    showReply(`Switched to ${p.name}. Say “${p.wake}” or type a command.`, 'Persona');
  });
  personaRow.appendChild(b);
});

const orbCanvas = $('orbCanvas');
const octx = orbCanvas.getContext('2d');
function renderOrb(ts) {
  const t = ts * 0.001;
  const w = orbCanvas.width, h = orbCanvas.height;
  const cx = w / 2, cy = h / 2;
  const p = state.persona;
  const pulse = state.speaking ? 1 + Math.sin(t * 14) * 0.08 : 1 + Math.sin(t * 2.4) * 0.03;
  octx.clearRect(0, 0, w, h);

  // Subtle ambient halo
  const g = octx.createRadialGradient(cx, cy, 8, cx, cy, 62 * pulse);
  g.addColorStop(0, p.ring + '88');
  g.addColorStop(0.55, p.color + '28');
  g.addColorStop(1, 'transparent');
  octx.fillStyle = g;
  octx.beginPath();
  octx.arc(cx, cy, 62 * pulse, 0, Math.PI * 2);
  octx.fill();

  // Tilted wireframe rings (lightweight pseudo-3D)
  octx.save();
  octx.translate(cx, cy);
  for (let i = 0; i < 3; i++) {
    octx.save();
    octx.rotate(t * (0.45 + i * 0.18) + (i * Math.PI) / 3);
    octx.strokeStyle = i === 0 ? p.color : p.ring;
    octx.lineWidth = i === 0 ? 1.8 : 1.1;
    octx.globalAlpha = i === 0 ? 0.9 : 0.65;
    octx.beginPath();
    octx.ellipse(0, 0, 44 * pulse, (16 + i * 10) * pulse, 0, 0, Math.PI * 2);
    octx.stroke();
    octx.restore();
  }
  // Core
  const cg = octx.createRadialGradient(0, 0, 2, 0, 0, 14 * pulse);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.6, p.ring);
  cg.addColorStop(1, p.color);
  octx.fillStyle = cg;
  octx.globalAlpha = 1;
  octx.beginPath();
  octx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
  octx.fill();
  octx.restore();

  requestAnimationFrame(renderOrb);
}
requestAnimationFrame(renderOrb);

// ---------- Simultaneous Streaming Text + Speech ----------
const browserVoiceSelect = $('browserVoiceSelect');
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => /en/i.test(v.lang));
  browserVoiceSelect.innerHTML = '';
  voices.slice(0, 12).forEach((v, idx) => {
    const opt = document.createElement('option');
    opt.value = v.name;
    opt.textContent = `${v.name} (${v.lang})`;
    if (idx === 0) opt.selected = true;
    browserVoiceSelect.appendChild(opt);
  });
}
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
}

function stopSpeech() {
  state.speaking = false;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !text.trim()) return;
  stopSpeech();
  const u = new SpeechSynthesisUtterance(text);
  const picked = speechSynthesis.getVoices().find((v) => v.name === browserVoiceSelect.value);
  if (picked) u.voice = picked;
  u.rate = 1.04;
  u.onstart = () => { state.speaking = true; };
  u.onend = u.onerror = () => { state.speaking = false; };
  speechSynthesis.speak(u);
}

let streamTimer = null;
function showReply(text, engine = 'Guided Demo', ms = 0, speak = false) {
  clearInterval(streamTimer);
  $('replyEngine').textContent = engine;
  $('replyTiming').textContent = `${ms} ms`;
  const box = $('replyText');
  box.textContent = '';
  if (speak) speakText(text); // Start speaking immediately alongside text stream
  let i = 0;
  streamTimer = setInterval(() => {
    i += 3;
    box.textContent = text.slice(0, i);
    if (i >= text.length) clearInterval(streamTimer);
  }, 16);
}

$('testVoiceBtn').addEventListener('click', () => {
  showReply(
    `Hello! I am ${state.persona.name}. Text streams on screen while audio starts right away — and speaking interrupts me immediately.`,
    'Browser Speech',
    12,
    true
  );
});

// ---------- Gliding Bezier AI Cursor ----------
function glideCursorTo(el, duration = 720) {
  const stageRect = $('stage').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const cursor = $('aiCursor');
  const hl = $('cursorHighlight');
  const ripple = $('cursorRipple');
  cursor.hidden = false;
  hl.hidden = false;
  const start = cursor._pos || { x: 48, y: 48 };
  const end = { x: r.left - stageRect.left + r.width * 0.5, y: r.top - stageRect.top + r.height * 0.5 };
  const cx = (start.x + end.x) / 2;
  const cy = Math.min(start.y, end.y) - 65;

  hl.style.left = `${r.left - stageRect.left - 4}px`;
  hl.style.top = `${r.top - stageRect.top - 4}px`;
  hl.style.width = `${r.width + 8}px`;
  hl.style.height = `${r.height + 8}px`;

  return new Promise((resolve) => {
    const t0 = performance.now();
    function step(now) {
      const u = Math.min(1, (now - t0) / duration);
      const e = 1 - Math.pow(1 - u, 3);
      const x = (1 - e) * (1 - e) * start.x + 2 * (1 - e) * e * cx + e * e * end.x;
      const y = (1 - e) * (1 - e) * start.y + 2 * (1 - e) * e * cy + e * e * end.y;
      cursor.style.transform = `translate(${x}px, ${y}px)`;
      if (u < 1) requestAnimationFrame(step);
      else {
        cursor._pos = end;
        ripple.style.left = `${end.x}px`;
        ripple.style.top = `${end.y}px`;
        ripple.hidden = false;
        ripple.classList.remove('pop');
        void ripple.offsetWidth;
        ripple.classList.add('pop');
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

async function playWalkthrough() {
  if (!consumeTurn()) return;
  const t0 = performance.now();
  switchTab('companion');
  showReply('Gliding to Notepad to write a Fibonacci program, then jumping to Browser.', 'Guided Demo', Math.round(performance.now() - t0), true);
  if (window.innerWidth > 780) {
    await glideCursorTo($('cardNotes'));
    $('codePreview').textContent = `#include <stdio.h>\nint main() {\n  int a = 0, b = 1, n = 8;\n  for (int i = 0; i < n; i++) {\n    printf("%d ", a);\n    int next = a + b; a = b; b = next;\n  }\n}`;
    await glideCursorTo($('cardBrowser'));
    $('browserUrl').textContent = 'https://www.youtube.com/results?search_query=orion+demo';
    $('browserBody').textContent = 'Opened via gliding cursor action. Click Memory Graph to inspect linked Obsidian notes.';
  }
  setTimeout(() => { $('cursorHighlight').hidden = true; $('aiCursor').hidden = true; }, 1600);
}
$('runDemoBtn').addEventListener('click', playWalkthrough);

// ---------- Prompt Handler (Demo / Gemini BYOK / Local Ollama) ----------
async function handlePrompt(raw) {
  const q = raw.trim();
  if (!q || !consumeTurn()) return;
  const t0 = performance.now();
  const lower = q.toLowerCase();

  if (state.mode === 'gemini') {
    const key = sessionStorage.getItem('orion_demo_gemini_key');
    if (key) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: `You are ${state.persona.name}, a concise desktop AI companion inside ORION. Reply in 1-2 short sentences.\nUser: ${q}` }] }] }),
        });
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No reply from Gemini.';
        showReply(text, 'Gemini (BYOK)', Math.round(performance.now() - t0), true);
        return;
      } catch (e) {
        showReply(`Gemini call failed (${e.message}). Falling back to demo mode.`, 'Error', Math.round(performance.now() - t0));
      }
    }
  }

  if (state.mode === 'ollama') {
    try {
      const res = await fetch(`${state.ollamaUrl.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: state.ollamaModel, prompt: `You are ${state.persona.name}. Reply in 1-2 short sentences.\nUser: ${q}`, stream: false }),
      });
      const data = await res.json();
      showReply(data.response || 'No reply from Ollama.', `Ollama (${state.ollamaModel})`, Math.round(performance.now() - t0), true);
      return;
    } catch (e) {
      showReply(`Could not reach Ollama at ${state.ollamaUrl}. Showing guided reply instead.`, 'Ollama offline', Math.round(performance.now() - t0));
    }
  }

  if (lower.includes('notepad') || lower.includes('fibonacci')) {
    await playWalkthrough();
  } else if (lower.includes('memory') || lower.includes('obsidian') || lower.includes('graph')) {
    switchTab('memory');
    showReply('Opened the Obsidian Memory Graph. Click any node to inspect wikilinks and add your own note.', 'Guided Demo', Math.round(performance.now() - t0), true);
  } else if (lower.includes('route') || lower.includes('claude') || lower.includes('ollama')) {
    showReply('Fast front turns stay on Gemini Flash Lite. Heavy coding or multi-step work routes to Claude, with local Ollama ready offline.', 'Guided Demo', Math.round(performance.now() - t0), true);
  } else {
    showReply(`${state.persona.name} heard: “${q}”. Connect a Gemini key or local Ollama in Connect AI for live answers.`, 'Guided Demo', Math.round(performance.now() - t0), true);
  }
}

$('promptForm').addEventListener('submit', (e) => {
  e.preventDefault();
  handlePrompt($('promptInput').value);
  $('promptInput').value = '';
});
document.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => handlePrompt(c.dataset.prompt)));

// ---------- Hands-free "Hey Jarvis" Mic + Instant Barge-In ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
$('micBtn').addEventListener('click', () => {
  if (!SR) {
    $('voiceStatus').textContent = 'Web Speech API unavailable in this browser';
    return;
  }
  if (state.micActive) {
    state.micActive = false;
    rec?.stop();
    $('micBtn').textContent = 'Start “Hey Jarvis” Mic';
    $('voiceStatus').textContent = 'Mic paused';
    return;
  }
  rec = new SR();
  rec.continuous = true;
  rec.interimResults = true;
  rec.lang = 'en-US';
  rec.onresult = (ev) => {
    const last = ev.results[ev.results.length - 1];
    const heard = last[0].transcript.trim();
    if (state.speaking && heard.length > 1) stopSpeech(); // Instant barge-in
    $('voiceStatus').textContent = `Heard: “${heard}”`;
    if (last.isFinal) handlePrompt(heard);
  };
  rec.onend = () => { if (state.micActive) rec.start(); };
  state.micActive = true;
  rec.start();
  $('micBtn').textContent = 'Stop Mic';
  $('voiceStatus').textContent = `Listening for “${state.persona.wake}”…`;
});

// ---------- Obsidian Memory Graph Canvas ----------
const graphCanvas = $('graphCanvas');
const gctx = graphCanvas.getContext('2d');
const nodes = [
  { id: '00-MOC/Home.md', x: 230, y: 122, desc: 'Central vault hub linking memory, skills, logs, and active projects.', links: ['Skills.md', 'Memory.md', 'ORION.md', 'Learning-Log.md'] },
  { id: 'Skills.md', x: 105, y: 66, desc: 'Installed GitHub skills and learned automation playbooks.', links: ['00-MOC/Home.md', 'Barge-in.md'] },
  { id: 'Memory.md', x: 360, y: 68, desc: 'Persistent user facts and commitments indexed for low-token recall.', links: ['00-MOC/Home.md', 'ORION.md'] },
  { id: 'ORION.md', x: 355, y: 185, desc: 'Floating Skydive desktop UI, Android APK, and public Web Demo.', links: ['00-MOC/Home.md', 'Skydive-UI.md', 'Barge-in.md'] },
  { id: 'Learning-Log.md', x: 112, y: 185, desc: 'Timestamped learnings captured after completed tasks.', links: ['00-MOC/Home.md', 'Skydive-UI.md'] },
  { id: 'Barge-in.md', x: 230, y: 40, desc: 'Live mic echo guard and instant stop phrases during speech.', links: ['Skills.md', 'ORION.md'] },
  { id: 'Skydive-UI.md', x: 230, y: 208, desc: 'Calm Paper/Obsidian palette with gliding Bezier cursor.', links: ['ORION.md', 'Learning-Log.md'] },
];
let selectedNode = nodes[0];

function drawGraph() {
  const styles = getComputedStyle(document.documentElement);
  const ink = styles.getPropertyValue('--ink').trim();
  const muted = styles.getPropertyValue('--muted').trim();
  const border = styles.getPropertyValue('--border').trim();
  const accent = styles.getPropertyValue('--accent').trim();
  gctx.clearRect(0, 0, graphCanvas.width, graphCanvas.height);

  // Edges
  gctx.strokeStyle = border;
  gctx.lineWidth = 1.25;
  nodes.forEach((n) => {
    n.links.forEach((targetId) => {
      const t = nodes.find((x) => x.id === targetId);
      if (!t) return;
      gctx.beginPath();
      gctx.moveTo(n.x, n.y);
      gctx.lineTo(t.x, t.y);
      gctx.stroke();
    });
  });

  // Nodes
  nodes.forEach((n) => {
    const active = n === selectedNode;
    gctx.fillStyle = active ? accent : ink;
    gctx.beginPath();
    gctx.arc(n.x, n.y, active ? 7 : 5, 0, Math.PI * 2);
    gctx.fill();
    gctx.font = '11px ui-monospace, monospace';
    gctx.fillStyle = active ? ink : muted;
    gctx.fillText(n.id.replace('.md', ''), n.x + 10, n.y + 4);
  });
}

graphCanvas.addEventListener('click', (e) => {
  const r = graphCanvas.getBoundingClientRect();
  const sx = graphCanvas.width / r.width;
  const sy = graphCanvas.height / r.height;
  const mx = (e.clientX - r.left) * sx;
  const my = (e.clientY - r.top) * sy;
  const hit = nodes.find((n) => Math.hypot(n.x - mx, n.y - my) < 20);
  if (hit) {
    selectedNode = hit;
    $('nodeTitle').textContent = hit.id;
    $('nodeDesc').textContent = hit.desc;
    const backlinks = nodes.filter((o) => o.links.includes(hit.id)).length;
    $('nodeLinks').textContent = `Links: ${hit.links.length} · Backlinks: ${backlinks}`;
    drawGraph();
  }
});

$('noteForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('noteInput').value.trim();
  if (!text) return;
  const id = `${text.split(/\s+/).slice(0, 2).join('-').replace(/[^a-zA-Z0-9-]/g, '') || 'Note'}.md`;
  const links = ['00-MOC/Home.md'];
  if (/orion/i.test(text)) links.push('ORION.md');
  const node = {
    id,
    x: 90 + Math.random() * 280,
    y: 45 + Math.random() * 160,
    desc: text,
    links,
  };
  nodes.push(node);
  nodes[0].links.push(id);
  selectedNode = node;
  $('nodeTitle').textContent = node.id;
  $('nodeDesc').textContent = node.desc;
  $('nodeLinks').textContent = `Links: ${node.links.length} · Backlinks: 1`;
  $('noteInput').value = '';
  drawGraph();
});
drawGraph();

// ---------- Connect AI Settings Dialog ----------
const dlg = $('settingsDialog');
const modeSel = $('backendMode');
function syncModeFields() {
  $('geminiKeyField').hidden = modeSel.value !== 'gemini';
  $('ollamaUrlField').hidden = modeSel.value !== 'ollama';
  $('ollamaModelField').hidden = modeSel.value !== 'ollama';
}
modeSel.value = state.mode;
$('ollamaUrlInput').value = state.ollamaUrl;
$('ollamaModelInput').value = state.ollamaModel;
syncModeFields();
modeSel.addEventListener('change', syncModeFields);
$('settingsBtn').addEventListener('click', () => dlg.showModal());
$('saveSettingsBtn').addEventListener('click', () => {
  state.mode = modeSel.value;
  sessionStorage.setItem('orion_demo_mode', state.mode);
  if (state.mode === 'gemini' && $('geminiKeyInput').value.trim()) {
    sessionStorage.setItem('orion_demo_gemini_key', $('geminiKeyInput').value.trim());
  }
  if (state.mode === 'ollama') {
    state.ollamaUrl = $('ollamaUrlInput').value.trim();
    state.ollamaModel = $('ollamaModelInput').value.trim() || 'qwen2.5:3b';
    sessionStorage.setItem('orion_demo_ollama_url', state.ollamaUrl);
    sessionStorage.setItem('orion_demo_ollama_model', state.ollamaModel);
  }
  $('voiceStatus').textContent = `Backend: ${state.mode}`;
  dlg.close();
});
