import assert from 'node:assert/strict';
import { EXIT_PHRASES, isExitPhrase } from '../session.mjs';

assert.ok(EXIT_PHRASES.length >= 10, 'has exit phrases');

for (const yes of [
  "that's all",
  "That's all.",
  'thats all',
  'goodbye Orion',
  'Goodbye, Orion!',
  'Hey Orion, stop listening',
  'ok orion go to sleep',
  'never mind',
  'stand by',
  'nothing else',
  'bye',
  'done',
]) {
  assert.equal(isExitPhrase(yes), true, `should exit on: ${yes}`);
}

for (const no of [
  '',
  '   ',
  'Orion',
  'Hey Orion',
  'goodbye Orion, actually open Chrome',
  "I'm done with this file, can you commit it?",
  'what time is it',
  'stop listening to music and open notes',
]) {
  assert.equal(isExitPhrase(no), false, `should NOT exit on: ${no}`);
}

console.log('session tests: passed');
