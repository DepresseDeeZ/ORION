import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ensureObsidianVault, syncAllToVault, syncConversationToVault, syncFactToVault, syncSkillToVault } from '../obsidian-sync.mjs';

const tmp = mkdtempSync(path.join(os.tmpdir(), 'orion-obsidian-'));
try {
  // Creates .obsidian/graph.json + MOC hubs
  assert.equal(ensureObsidianVault(tmp), true);
  assert.ok(existsSync(path.join(tmp, '.obsidian', 'graph.json')));
  const graph = JSON.parse(readFileSync(path.join(tmp, '.obsidian', 'graph.json'), 'utf8'));
  assert.equal(graph.colorGroups.length, 5);
  for (const f of ['Home.md', 'Conversations.md', 'Skills.md', 'Memory.md', 'Learning-Log.md', 'Personas.md']) {
    assert.ok(existsSync(path.join(tmp, '00-MOC', f)), `MOC ${f}`);
  }

  // Secret redaction + wikilinked fact node
  const fRel = syncFactToVault(tmp, { id: 'f1', text: 'Prefers concise answers and key sk-1234567890abcdefghijklmnop' }, { sourceSession: '20261219-abc' });
  assert.ok(fRel.startsWith('_context/facts/'));
  const fBody = readFileSync(path.join(tmp, fRel), 'utf8');
  assert.ok(!fBody.includes('sk-1234567890abcdefghijklmnop'), 'redacts secret');
  assert.match(fBody, /\[\[00-MOC\/Memory\|Memory\]\]/);
  assert.match(readFileSync(path.join(tmp, '00-MOC', 'Learning-Log.md'), 'utf8'), /\*\*fact\*\*/);

  // Skill sync (GitHub source)
  const sRel = syncSkillToVault(tmp, { slug: 'react-audit', name: 'React Audit', description: 'Audit React components for perf', steps: '1. Inspect renders' }, { source: 'github' });
  assert.equal(sRel, '_context/skills/react-audit.md');
  assert.match(readFileSync(path.join(tmp, sRel), 'utf8'), /github/);
  assert.match(readFileSync(path.join(tmp, '00-MOC', 'Skills.md'), 'utf8'), /React Audit/);

  // Conversation sync auto-links matching skill & persona
  const cRel = syncConversationToVault(tmp, {
    id: '20261219-abc',
    messages: [
      { role: 'user', content: 'Please run react audit on my app' },
      { role: 'assistant', content: [{ type: 'text', text: 'Done, found 2 slow renders.' }] },
    ],
  }, { persona: 'jarvis', model: 'qwen2.5:3b', skills: [{ slug: 'react-audit', name: 'React Audit' }] });
  assert.ok(cRel.startsWith('conversations/'));
  const cBody = readFileSync(path.join(tmp, cRel), 'utf8');
  assert.match(cBody, /\[\[00-MOC\/Personas#JARVIS\|JARVIS\]\]/);
  assert.match(cBody, /\[\[_context\/skills\/react-audit\|React Audit\]\]/);

  // Never touches _raw/
  mkdirSync(path.join(tmp, '_raw'), { recursive: true });
  writeFileSync(path.join(tmp, '_raw', 'keep.md'), 'original');
  assert.equal(syncConversationToVault(tmp, { id: '../_raw/hack', messages: [{ role: 'user', content: 'hi' }] })?.startsWith('_raw'), false);
  assert.equal(readFileSync(path.join(tmp, '_raw', 'keep.md'), 'utf8'), 'original');

  // Backfill count
  const res = syncAllToVault(tmp, {
    sessions: [{ id: 's2', messages: [{ role: 'user', content: 'hello' }] }],
    facts: [{ id: 'f2', text: 'Lives in Berlin' }],
    skills: [{ slug: 'git-ship', name: 'Git Ship', description: 'Ship clean PRs', readonly: true }],
  });
  assert.deepEqual(res, { conversations: 1, facts: 1, skills: 1 });
  console.log('obsidian-sync tests: passed');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
