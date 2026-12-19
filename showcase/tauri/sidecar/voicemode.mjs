// Voice mode: how Orion talks. 'classic' is on-device speech-to-text, the text brain, then text-to-speech; 'live' is
// either a Gemini Live call (speech to speech) or Local Live (continuous hands-free Parakeet → local model → TTS).
// Stored in config as voiceMode / liveEngine; read at startup, flipped from Settings.
export const VOICE_MODES = ['classic', 'live'];
export const DEFAULT_VOICE_MODE = 'classic';
export const DEFAULT_LIVE_MODEL = 'gemini-3.8-live';
export const LIVE_ENGINES = ['auto', 'local', 'gemini'];

// The active mode: anything but 'live' (a missing field, a hand-edit gone wrong) is Classic.
export const voiceModeOf = (config) => (config?.voiceMode === 'live' ? 'live' : DEFAULT_VOICE_MODE);

// Sets the mode; false (nothing changed) for a value that is not a mode.
export function setVoiceMode(config, mode) {
  if (!VOICE_MODES.includes(mode)) return false;
  config.voiceMode = mode;
  return true;
}

// Which engine powers Live mode: 'auto' follows config.provider ('local' → Local Live, else Gemini Live).
export const liveEngineOf = (config) => (LIVE_ENGINES.includes(config?.liveEngine) ? config.liveEngine : 'auto');
export function setLiveEngine(config, engine) {
  if (!LIVE_ENGINES.includes(engine)) return false;
  config.liveEngine = engine;
  return true;
}
export const localLive = (config) => {
  if (voiceModeOf(config) !== 'live') return false;
  const eng = liveEngineOf(config);
  return eng === 'local' || (eng === 'auto' && config?.provider === 'local');
};

// The Gemini Live voice: the one in config, else the Gemini voice the current look speaks in (closest to Orion today).
export const liveVoiceOf = (config, lookVoice) => config?.liveVoice || lookVoice;

// Picks the Live voice (setup's reply step in Live); false (nothing changed) for a name not in the prebuilt list.
export function setLiveVoice(config, voice, voices) {
  if (!voices.some((v) => v.id === voice)) return false;
  config.liveVoice = voice;
  return true;
}
