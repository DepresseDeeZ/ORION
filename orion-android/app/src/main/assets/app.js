(() => {
  'use strict';

  const native = window.OrionNative || null;
  const PERSONAS = [
    { id: 'jarvis', name: 'JARVIS', style: 'sharp, composed, loyal like Iron Man JARVIS' },
    { id: 'orion', name: 'ORION', style: 'warm, capable, calm and direct' },
    { id: 'nova', name: 'NOVA', style: 'crisp, playful, bright robotic wit' },
    { id: 'vex', name: 'VEX', style: 'blunt, tactical, focused stealth AI' },
    { id: 'luma', name: 'LUMA', style: 'gentle, kind, encouraging companion' },
    { id: 'kai', name: 'KAI', style: 'curious, upbeat, energetic sidekick' },
    { id: 'mira', name: 'MIRA', style: 'concise, serene, thoughtful advisor' },
  ];

  const getStore = (k, d = '') => {
    try { return native ? native.getSetting(k, d) : (localStorage.getItem('orion_' + k) ?? d); }
    catch { return d; }
  };
  const setStore = (k, v) => {
    try { if (native) native.setSetting(k, String(v)); else localStorage.setItem('orion_' + k, String(v)); }
    catch { /* ignore */ }
  };

  const state = {
    persona: getStore('persona', 'jarvis'),
    provider: getStore('provider', 'gemini'),
    key: getStore('key', ''),
    model: getStore('model', 'gemini-3.1-flash-lite'),
    baseUrl: getStore('baseUrl', 'http://192.168.1.10:11434/v1'),
    voice: getStore('voice', 'android'),
    vsUrl: getStore('vsUrl', 'http://192.168.1.10:3900'),
    autoListen: getStore('autoListen', 'true') !== 'false',
    live: false,
    mood: 'idle',
    micLevel: 0,
    busy: false,
    speaking: false,
    history: [],
    facts: JSON.parse(getStore('facts', '[]') || '[]'),
  };

  const $ = (id) => document.getElementById(id);
  const canvas = $('orb');
  const ctx = canvas.getContext('2d');
  const feed = $('feed');
  const input = $('input');
  const statusLine = $('status-line');
  const statusDot = $('status-dot');
  const personaTitle = $('persona-title');
  const providerBadge = $('provider-badge');
  const micBtn = $('btn-mic');
  const liveBtn = $('btn-live');
  const themeBtn = $('btn-theme');

  const applyTheme = (mode) => {
    const dark = mode === 'dark';
    if (dark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    if (themeBtn) themeBtn.textContent = dark ? 'Dark' : 'Light';
    if (native && typeof native.setSystemTheme === 'function') native.setSystemTheme(dark);
    setStore('theme', dark ? 'dark' : 'light');
  };
  applyTheme(getStore('theme', 'light'));
  themeBtn?.addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  const currentPersona = () => PERSONAS.find((p) => p.id === state.persona) || PERSONAS[0];

  // ---------- 60 FPS Canvas2D Persona Renderer (reuses desktop people.js) ----------
  function drawOrionPrism(c, bx, by, rad, st) {
    const t = st.t || 0, lvl = st.voice || 0;
    const pulse = 1 + Math.sin(t * 2.8) * 0.04 + lvl * 0.1;
    const r = rad * 1.05 * pulse;
    c.save();
    c.translate(bx, by + Math.sin(t * 2.1) * 5);
    const halo = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.35);
    halo.addColorStop(0, 'rgba(255, 224, 145, 0.55)');
    halo.addColorStop(0.4, 'rgba(255, 148, 28, 0.25)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = halo;
    c.beginPath(); c.arc(0, 0, r * 1.35, 0, Math.PI * 2); c.fill();

    // 4-point Liquid Glass star prism
    c.rotate(Math.sin(t * 0.7) * 0.08 + (st.mood === 'think' ? t * 0.6 : 0));
    const grad = c.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#FFF5D6');
    grad.addColorStop(0.45, '#FFB340');
    grad.addColorStop(1, '#D45A08');
    c.fillStyle = grad;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rr = i % 2 === 0 ? r * 0.96 : r * 0.32;
      const x = Math.cos(ang) * rr, y = Math.sin(ang) * rr;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255, 250, 230, 0.75)';
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }

  let animStart = performance.now();
  function renderLoop(now) {
    const t = (now - animStart) / 1000;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const voiceVal = state.speaking
      ? 0.28 + Math.abs(Math.sin(t * 14)) * 0.45
      : (state.mood === 'listen' ? Math.max(0.08, state.micLevel) : 0);
    const st = {
      t,
      mood: state.mood,
      voice: voiceVal,
      look: [Math.sin(t * 0.5) * 0.25, Math.cos(t * 0.35) * 0.12],
      blink: (t % 4.6) < 0.12 ? 1 : 0,
    };
    const env = { reduced: false, form: 'full', hx: w / 2, hy: h / 2, sx: 1, sy: 1 };
    const p = window.Orion?.people?.[state.persona];
    if (p && typeof p.drawVector === 'function') {
      try { p.drawVector(ctx, w / 2, h / 2, 148, st, env); }
      catch { drawOrionPrism(ctx, w / 2, h / 2, 140, st); }
    } else {
      drawOrionPrism(ctx, w / 2, h / 2, 140, st);
    }
    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);

  // ---------- UI helpers ----------
  function setStatus(text, mood = 'idle') {
    state.mood = mood;
    statusLine.textContent = text;
    statusDot.className = 'dot' + (mood === 'listen' ? ' listening' : mood === 'think' ? ' thinking' : mood === 'talk' ? ' talking' : '');
    micBtn.classList.toggle('listening', mood === 'listen');
  }

  function addMsg(kind, text) {
    const div = document.createElement('div');
    div.className = `msg ${kind}`;
    div.textContent = text;
    feed.appendChild(div);
    feed.scrollTop = feed.scrollHeight;
    return div;
  }

  function refreshHeader() {
    const p = currentPersona();
    personaTitle.textContent = p.name;
    input.placeholder = `Ask ${p.name} anything…`;
    providerBadge.textContent = state.provider === 'gemini' ? 'Gemini' : state.provider === 'anthropic' ? 'Claude' : 'Ollama/API';
    liveBtn.classList.toggle('active', state.live);
    document.querySelectorAll('.persona-pill').forEach((el) => {
      el.classList.toggle('active', el.dataset.id === state.persona);
    });
  }

  function buildPersonaStrip() {
    const strip = $('persona-strip');
    strip.innerHTML = '';
    for (const p of PERSONAS) {
      const btn = document.createElement('button');
      btn.className = 'persona-pill' + (p.id === state.persona ? ' active' : '');
      btn.textContent = p.name;
      btn.dataset.id = p.id;
      btn.onclick = () => {
        state.persona = p.id;
        setStore('persona', p.id);
        refreshHeader();
        setStatus(`${p.name} ready`, 'happy');
      };
      strip.appendChild(btn);
    }
  }

  // ---------- Native Actions ----------
  function runNativeAction(action, args) {
    if (!native) return { ok: false, message: `Preview mode: would run ${action}` };
    try { return JSON.parse(native.runAction(action, JSON.stringify(args || {}))); }
    catch (e) { return { ok: false, message: String(e?.message || e) }; }
  }

  function saveFact(text) {
    const clean = String(text || '').trim();
    if (!clean) return false;
    if (!state.facts.includes(clean)) {
      state.facts.push(clean);
      setStore('facts', JSON.stringify(state.facts));
      renderMemory();
    }
    return true;
  }

  // Instant zero-latency local action shortcuts (works even offline / without API key!)
  function tryInstantAction(text) {
    const t = text.trim();
    if (/^(stop|stand by|quiet|cancel|never mind|bye|goodbye)[.!?]*$/i.test(t)) {
      stopAllVoice();
      state.live = false;
      refreshHeader();
      setStatus('Standing by', 'idle');
      return { handled: true, reply: 'Standing by.' };
    }
    let m = t.match(/^remember(?:\s+that)?\s+(.+)/i);
    if (m) {
      saveFact(m[1]);
      return { handled: true, reply: `Got it. I saved: "${m[1]}"`, action: 'Saved to Second Brain' };
    }
    m = t.match(/^(?:play|put on)\s+(.+?)(?:\s+on\s+(youtube|spotify))?[.!?]*$/i);
    if (m) {
      const app = (m[2] || 'youtube').toLowerCase();
      const res = runNativeAction('play_media', { query: m[1], app });
      return { handled: true, reply: res.ok ? `Playing ${m[1]} on ${app === 'spotify' ? 'Spotify' : 'YouTube'}.` : res.message, action: res.message };
    }
    m = t.match(/^(?:open|launch)\s+(.+?)[.!?]*$/i);
    if (m && !/\band\b/i.test(m[1])) {
      const target = m[1].trim();
      const res = /^https?:\/\/|\.[a-z]{2,}$/i.test(target)
        ? runNativeAction('open_url', { url: target })
        : runNativeAction('open_app', { name: target });
      return { handled: true, reply: res.ok ? res.message : res.message, action: res.message };
    }
    m = t.match(/^set (?:a )?timer for (\d+)\s*(second|sec|seconds|minute|min|minutes|hour|hr|hours)/i);
    if (m) {
      const n = Number(m[1]), u = m[2].toLowerCase();
      const secs = u.startsWith('h') ? n * 3600 : u.startsWith('m') ? n * 60 : n;
      const res = runNativeAction('set_timer', { seconds: secs, label: currentPersona().name });
      return { handled: true, reply: res.message, action: res.message };
    }
    m = t.match(/^(?:search|google)\s+(?:for\s+)?(.+)/i);
    if (m) {
      const res = runNativeAction('web_search', { query: m[1] });
      return { handled: true, reply: res.message, action: res.message };
    }
    return { handled: false };
  }

  // ---------- Voice Output (Android TTS or PC VoiceStudio) ----------
  let vsAudio = null;
  function stopAllVoice() {
    state.speaking = false;
    if (native) native.stopSpeaking();
    if (vsAudio) { try { vsAudio.pause(); } catch {} vsAudio = null; }
  }

  async function speakText(text) {
    if (!text || state.voice === 'off') {
      afterSpeaking();
      return;
    }
    state.speaking = true;
    setStatus('Speaking…', 'talk');
    if (state.voice === 'voicestudio' && state.vsUrl) {
      try {
        const res = await fetch(`${state.vsUrl.replace(/\/+$/, '')}/v1/audio/speech`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'omnivoice', input: text, voice: 'default' }),
          signal: AbortSignal.timeout(25000),
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          vsAudio = new Audio(url);
          vsAudio.onended = () => { URL.revokeObjectURL(url); vsAudio = null; afterSpeaking(); };
          vsAudio.onerror = () => { URL.revokeObjectURL(url); vsAudio = null; fallbackSpeak(text); };
          await vsAudio.play();
          return;
        }
      } catch { /* fallback cleanly to Android TTS */ }
    }
    fallbackSpeak(text);
  }

  function fallbackSpeak(text) {
    if (native) {
      native.speak(text);
    } else if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.onend = () => afterSpeaking();
      speechSynthesis.speak(u);
    } else {
      afterSpeaking();
    }
  }

  function afterSpeaking() {
    state.speaking = false;
    if (state.live && state.autoListen && !state.busy) {
      setTimeout(() => { if (state.live && !state.busy && !state.speaking) startListening(); }, 350);
    } else {
      setStatus(`${currentPersona().name} ready`, 'idle');
    }
  }

  window.__orionTtsStart = () => { state.speaking = true; setStatus('Speaking…', 'talk'); };
  window.__orionTtsDone = () => afterSpeaking();

  // ---------- Voice Input (Native Android SpeechRecognizer) ----------
  let partialDiv = null;
  function startListening() {
    stopAllVoice();
    if (native) {
      setStatus('Listening…', 'listen');
      native.startListening();
    } else {
      setStatus('Mic requires the Android app', 'concerned');
    }
  }
  window.__orionSpeechState = (s) => {
    if (s === 'listening') setStatus('Listening…', 'listen');
    else if (s === 'processing') setStatus('Thinking…', 'think');
  };
  window.__orionMicLevel = (lvl) => { state.micLevel = Number(lvl) || 0; };
  window.__orionSpeechResult = (text, isFinal) => {
    if (!text) return;
    if (!isFinal) {
      if (!partialDiv) partialDiv = addMsg('user', text);
      else partialDiv.textContent = text;
      return;
    }
    if (partialDiv) { partialDiv.textContent = text; partialDiv = null; }
    else addMsg('user', text);
    sendToBrain(text, true);
  };
  window.__orionSpeechError = (code) => {
    if (partialDiv) { partialDiv.remove(); partialDiv = null; }
    if (code === 'permission') setStatus('Allow Microphone permission in Android Settings', 'concerned');
    else if (code === 'timeout' && state.live && !state.busy) setStatus('Live paused — tap mic to resume', 'idle');
    else if (code === 'timeout') setStatus(`${currentPersona().name} ready`, 'idle');
    else setStatus(`Mic: ${code}`, 'concerned');
  };

  // ---------- AI Brain (Gemini w/ real Android tools, Ollama/OpenAI, Claude) ----------
  function systemPrompt() {
    const p = currentPersona();
    const mem = state.facts.length ? `\n\nSaved user facts:\n- ${state.facts.join('\n- ')}` : '';
    return `You are ${p.name}, a mobile AI assistant inside ORION for Android. Personality: ${p.style}. Reply clearly and concisely (1–3 short sentences when answering out loud, no markdown clutter). When the user wants an action on their phone (open an app, play a song, search, set an alarm/timer, save a memory, maps, text, dial, share, copy), call the matching tool immediately.${mem}`;
  }

  const GEMINI_TOOLS = [{
    functionDeclarations: [
      { name: 'open_app', description: 'Open an installed Android app by name (e.g. Chrome, YouTube, Spotify, WhatsApp, Camera, Settings).', parameters: { type: 'OBJECT', properties: { name: { type: 'STRING' } }, required: ['name'] } },
      { name: 'open_url', description: 'Open a web URL in the browser.', parameters: { type: 'OBJECT', properties: { url: { type: 'STRING' } }, required: ['url'] } },
      { name: 'play_media', description: 'Search and play a song or video on YouTube or Spotify.', parameters: { type: 'OBJECT', properties: { query: { type: 'STRING' }, app: { type: 'STRING' } }, required: ['query'] } },
      { name: 'web_search', description: 'Search Google in the browser.', parameters: { type: 'OBJECT', properties: { query: { type: 'STRING' } }, required: ['query'] } },
      { name: 'set_alarm', description: 'Set an alarm on Android (24h hour and minute).', parameters: { type: 'OBJECT', properties: { hour: { type: 'INTEGER' }, minute: { type: 'INTEGER' }, label: { type: 'STRING' } }, required: ['hour', 'minute'] } },
      { name: 'set_timer', description: 'Start a countdown timer in seconds.', parameters: { type: 'OBJECT', properties: { seconds: { type: 'INTEGER' }, label: { type: 'STRING' } }, required: ['seconds'] } },
      { name: 'open_maps', description: 'Search a place or address in Google Maps.', parameters: { type: 'OBJECT', properties: { query: { type: 'STRING' } }, required: ['query'] } },
      { name: 'send_sms', description: 'Open Messages draft to a phone number or contact.', parameters: { type: 'OBJECT', properties: { to: { type: 'STRING' }, body: { type: 'STRING' } }, required: ['to', 'body'] } },
      { name: 'dial_number', description: 'Open the Android phone dialer.', parameters: { type: 'OBJECT', properties: { number: { type: 'STRING' } }, required: ['number'] } },
      { name: 'save_memory', description: 'Save an important personal fact into the user Second Brain memory.', parameters: { type: 'OBJECT', properties: { fact: { type: 'STRING' } }, required: ['fact'] } },
      { name: 'copy_text', description: 'Copy text to the clipboard.', parameters: { type: 'OBJECT', properties: { text: { type: 'STRING' } }, required: ['text'] } },
      { name: 'share_text', description: 'Open the Android share sheet.', parameters: { type: 'OBJECT', properties: { text: { type: 'STRING' }, title: { type: 'STRING' } }, required: ['text'] } },
    ],
  }];

  async function callGemini(userText) {
    if (!state.key) throw new Error('Add your Gemini API key in Settings first.');
    const model = state.model || 'gemini-3.1-flash-lite';
    const contents = [
      ...state.history.slice(-8).map((h) => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ text: userText }] },
    ];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(state.key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt() }] },
        contents,
        tools: GEMINI_TOOLS,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const results = [];
    for (const p of parts) {
      if (p.functionCall) {
        const { name, args } = p.functionCall;
        if (name === 'save_memory') {
          saveFact(args?.fact || '');
          addMsg('action', `Saved memory: ${args?.fact}`);
          results.push(`Saved: ${args?.fact}`);
        } else {
          const out = runNativeAction(name, args);
          addMsg('action', out.message);
          results.push(out.message);
        }
      }
    }
    const textPart = parts.filter((p) => p.text).map((p) => p.text).join('\n').trim();
    return textPart || (results.length ? `Done — ${results.join('. ')}.` : 'Done.');
  }

  async function callOpenAiCompat(userText) {
    const base = (state.baseUrl || 'http://192.168.1.10:11434/v1').replace(/\/+$/, '');
    const model = state.model || 'qwen2.5:3b';
    const headers = { 'Content-Type': 'application/json' };
    if (state.key) headers.Authorization = `Bearer ${state.key}`;
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt() },
          ...state.history.slice(-8).map((h) => ({ role: h.role === 'user' ? 'user' : 'assistant', content: h.text })),
          { role: 'user', content: userText },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `API HTTP ${res.status}`);
    return data?.choices?.[0]?.message?.content?.trim() || 'No reply.';
  }

  async function callClaude(userText) {
    if (!state.key) throw new Error('Add your Anthropic API key in Settings first.');
    const model = state.model || 'claude-3-5-sonnet-latest';
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': state.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: 512,
        system: systemPrompt(),
        messages: [
          ...state.history.slice(-8).map((h) => ({ role: h.role === 'user' ? 'user' : 'assistant', content: h.text })),
          { role: 'user', content: userText },
        ],
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || `Claude HTTP ${res.status}`);
    return (data?.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n').trim() || 'No reply.';
  }

  async function sendToBrain(text, fromVoice = false) {
    const clean = String(text || '').trim();
    if (!clean || state.busy) return;
    if (!fromVoice) addMsg('user', clean);

    const instant = tryInstantAction(clean);
    if (instant.handled) {
      if (instant.action) addMsg('action', instant.action);
      addMsg('bot', instant.reply);
      speakText(instant.reply);
      return;
    }

    state.busy = true;
    setStatus('Thinking…', 'think');
    try {
      const reply = state.provider === 'gemini'
        ? await callGemini(clean)
        : state.provider === 'anthropic'
          ? await callClaude(clean)
          : await callOpenAiCompat(clean);
      state.history.push({ role: 'user', text: clean }, { role: 'assistant', text: reply });
      if (state.history.length > 24) state.history = state.history.slice(-24);
      addMsg('bot', reply);
      state.busy = false;
      speakText(reply);
    } catch (e) {
      state.busy = false;
      const msg = e?.message || 'Request failed';
      addMsg('bot', `Error: ${msg}`);
      setStatus(msg, 'concerned');
    }
  }

  // ---------- Memory Sheet ----------
  function renderMemory() {
    const list = $('mem-list');
    list.innerHTML = '';
    if (!state.facts.length) {
      list.innerHTML = '<p class="hint">No saved facts yet. Say "Remember that..." or add one above.</p>';
      return;
    }
    state.facts.forEach((f, idx) => {
      const row = document.createElement('div');
      row.className = 'mem-item';
      const span = document.createElement('span');
      span.textContent = f;
      const del = document.createElement('button');
      del.textContent = '×';
      del.onclick = () => {
        state.facts.splice(idx, 1);
        setStore('facts', JSON.stringify(state.facts));
        renderMemory();
      };
      row.append(span, del);
      list.appendChild(row);
    });
  }

  // ---------- Event wiring ----------
  buildPersonaStrip();
  refreshHeader();
  renderMemory();
  addMsg('bot', `Hey! I'm ${currentPersona().name} on Android. Tap the mic to talk, or open Settings to connect Gemini, Ollama, or Claude.`);

  $('btn-send').onclick = () => { const v = input.value; input.value = ''; sendToBrain(v, false); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const v = input.value; input.value = ''; sendToBrain(v, false); } });
  micBtn.onclick = () => {
    if (state.mood === 'listen') { native?.stopListening(); setStatus(`${currentPersona().name} ready`, 'idle'); }
    else startListening();
  };
  canvas.onclick = () => micBtn.click();

  liveBtn.onclick = () => {
    state.live = !state.live;
    refreshHeader();
    if (state.live) startListening();
    else { stopAllVoice(); native?.stopListening(); setStatus(`${currentPersona().name} ready`, 'idle'); }
  };

  $('btn-settings').onclick = () => {
    $('set-provider').value = state.provider;
    $('set-key').value = state.key;
    $('set-model').value = state.model;
    $('set-baseurl').value = state.baseUrl;
    $('set-voice').value = state.voice;
    $('set-vsurl').value = state.vsUrl;
    $('set-autolisten').checked = state.autoListen;
    $('sheet-settings').hidden = false;
  };
  $('btn-memory').onclick = () => { renderMemory(); $('sheet-memory').hidden = false; };
  document.querySelectorAll('[data-close]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.close;
      if (id === 'sheet-settings') {
        state.provider = $('set-provider').value;
        state.key = $('set-key').value.trim();
        state.model = $('set-model').value.trim();
        state.baseUrl = $('set-baseurl').value.trim();
        state.voice = $('set-voice').value;
        state.vsUrl = $('set-vsurl').value.trim();
        state.autoListen = $('set-autolisten').checked;
        ['provider', 'key', 'model', 'baseUrl', 'voice', 'vsUrl'].forEach((k) => setStore(k, state[k]));
        setStore('autoListen', state.autoListen ? 'true' : 'false');
        refreshHeader();
      }
      $(id).hidden = true;
    };
  });

  $('btn-mem-add').onclick = () => {
    if (saveFact($('mem-input').value)) $('mem-input').value = '';
  };
  $('btn-mem-export').onclick = () => {
    const md = `# ORION Android Memory\n\n${state.facts.map((f) => `- ${f}`).join('\n')}\n`;
    runNativeAction('share_text', { text: md, title: 'ORION Second Brain Notes.md' });
  };
  $('btn-mem-clear').onclick = () => {
    state.history = [];
    feed.innerHTML = '';
    addMsg('bot', 'Fresh chat started.');
    $('sheet-memory').hidden = true;
  };
})();
