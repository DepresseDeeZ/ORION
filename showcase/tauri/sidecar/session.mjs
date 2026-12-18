// Voice session helpers: detects when the user wants to end a continuous hands-free voice session.
export const EXIT_PHRASES = [
  "that's all",
  'thats all',
  'goodbye',
  'bye',
  'stop listening',
  'go to sleep',
  'never mind',
  'nevermind',
  'stand by',
  'standby',
  'done',
  'nothing else',
  'all done',
];

const EXIT_SET = new Set(EXIT_PHRASES);

/** True when a voice transcript is solely an exit phrase (ignoring greetings, "Orion", and punctuation). */
export function isExitPhrase(raw) {
  let s = String(raw ?? '')
    .toLowerCase()
    .replace(/[\u2019']/g, "'")
    .replace(/[^\p{L}\p{N}'\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return false;
  // Strip optional leading greeting + optional "orion", or trailing "orion".
  s = s.replace(/^(?:hey|hi|ok|okay)\s+(?:orion\s+)?/, '').trim();
  s = s.replace(/^orion\s+/, '').trim();
  s = s.replace(/\s+orion$/, '').trim();
  if (!s) return false;
  return EXIT_SET.has(s);
}
