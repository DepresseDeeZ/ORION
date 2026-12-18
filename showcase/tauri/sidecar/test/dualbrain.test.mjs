import assert from 'node:assert/strict';
import { DUAL_BRAIN_KINDS, dualBrainHeavy, jobKinds, pickHeavy } from '../route.mjs';

const empty = { code: '', computer: '', web: '', draw: '', agents: '' };
const claudeId = 'claude-sonnet-4-6';

// 1. With Claude connected, heavy engineering/research/agent tasks route to Claude; computer/draw stay on default (Gemini).
{
  const canRun = (p, m) => p === 'anthropic' && m === claudeId;
  const eff = dualBrainHeavy(empty, canRun, claudeId);
  for (const k of DUAL_BRAIN_KINDS) assert.equal(eff[k], `anthropic:${claudeId}`, `${k} routes to Claude`);
  assert.equal(eff.computer, '', 'computer stays on default Gemini');
  assert.equal(eff.draw, '', 'draw stays on default Gemini');

  const codePick = pickHeavy(jobKinds('fix the bug in app.js'), eff, canRun);
  assert.equal(codePick?.provider, 'anthropic');
  assert.equal(codePick?.model, claudeId);

  const clickPick = pickHeavy(jobKinds('click the Save button on screen'), eff, canRun);
  assert.equal(clickPick, null, 'computer use stays on default Gemini');
}

// 2. Without Claude connected, all tasks stay on default (Gemini).
{
  const canRun = (p) => p === 'gemini';
  const eff = dualBrainHeavy(empty, canRun, claudeId);
  assert.deepEqual(eff, empty);
  assert.equal(pickHeavy(jobKinds('fix the bug in app.js'), eff, canRun), null);
}

// 3. Explicit user overrides always win.
{
  const canRun = () => true;
  const custom = { ...empty, code: 'openai:gpt-5.4' };
  const eff = dualBrainHeavy(custom, canRun, claudeId);
  assert.equal(eff.code, 'openai:gpt-5.4', 'explicit override wins');
  assert.equal(eff.agents, `anthropic:${claudeId}`, 'unset dual-brain kind still uses Claude');
}

console.log('dualbrain tests: passed');
