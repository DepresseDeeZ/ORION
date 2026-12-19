// Obsidian Graph Second Brain sync: mirrors ORION conversations, learned facts, and installed/GitHub skills
// into the user's Obsidian vault (default ~/Desktop/UMANG OS) as a clean wikilinked graph-node structure.
// Strict safety: never writes inside _raw/, prevents path traversal, and redacts API keys/secrets before writing.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { redactKeys } from './diagnostics.mjs';

const slugify = (s, max = 56) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '') || 'note';

const dateStamp = (ts = Date.now()) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const safeWrite = (vaultRoot, relPath, content) => {
  const root = path.resolve(vaultRoot);
  const full = path.resolve(root, relPath);
  if (!full.startsWith(root + path.sep)) return false;
  // Honor vault AGENTS.md rule: never modify _raw/
  const relNorm = path.relative(root, full).replace(/\\/g, '/').toLowerCase();
  if (relNorm === '_raw' || relNorm.startsWith('_raw/')) return false;
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, redactKeys(String(content ?? '')), 'utf8');
  return true;
};

const readText = (file) => {
  try { return readFileSync(file, 'utf8'); } catch { return ''; }
};

const appendUniqueLine = (vaultRoot, relPath, header, line) => {
  const root = path.resolve(vaultRoot);
  const full = path.resolve(root, relPath);
  if (!full.startsWith(root + path.sep)) return false;
  const cur = readText(full) || header;
  if (cur.includes(line)) return true;
  return safeWrite(vaultRoot, relPath, `${cur.trimEnd()}\n${line}\n`);
};

const linkPersonas = (persona) => {
  const p = String(persona || 'ORION').toUpperCase();
  return `[[00-MOC/Personas#${p}|${p}]]`;
};

const extractWikilinksFromText = (text, knownSkills = []) => {
  const s = String(text ?? '').toLowerCase();
  const links = [];
  for (const sk of knownSkills) {
    const slug = slugify(sk.slug || sk.name);
    if (!slug || slug.length < 3) continue;
    if (s.includes(slug.replace(/-/g, ' ')) || s.includes(String(sk.name ?? '').toLowerCase())) {
      links.push(`[[_context/skills/${slug}|${sk.name || slug}]]`);
    }
  }
  return [...new Set(links)].slice(0, 8);
};

/** Ensure the Obsidian vault has graph config, MOC hubs, and persona nodes. Safe to run repeatedly. */
export function ensureObsidianVault(vaultRoot) {
  if (!vaultRoot) return false;
  const root = path.resolve(vaultRoot);
  try { mkdirSync(root, { recursive: true }); } catch { return false; }

  // .obsidian/graph.json — color-coded graph clusters for ORION Second Brain
  const graphPath = path.join(root, '.obsidian', 'graph.json');
  if (!existsSync(graphPath)) {
    const graph = {
      'collapse-filter': false,
      search: '',
      showTags: true,
      showAttachments: false,
      hideUnresolved: false,
      showOrphans: true,
      'collapse-color-groups': false,
      colorGroups: [
        { query: 'path:00-MOC', color: { a: 1, rgb: 16752430 } },          // amber (#FF9F2E)
        { query: 'path:_context/skills', color: { a: 1, rgb: 9137663 } }, // violet (#8B6EFF)
        { query: 'path:conversations', color: { a: 1, rgb: 3462041 } },   // emerald (#34D399)
        { query: 'path:_context/facts', color: { a: 1, rgb: 6399487 } },  // blue (#61A5FF)
        { query: 'path:projects', color: { a: 1, rgb: 16744118 } },       // rose (#FF7EB6)
      ],
      'collapse-display': false,
      showArrow: true,
      textFadeMultiplier: 0,
      nodeSizeMultiplier: 1.1,
      lineSizeMultiplier: 1.0,
      'collapse-forces': true,
      centerStrength: 0.45,
      repelStrength: 12,
      linkStrength: 0.9,
      linkDistance: 210,
      scale: 0.85,
      close: false,
    };
    safeWrite(root, '.obsidian/graph.json', JSON.stringify(graph, null, 2));
  }

  const hubs = {
    '00-MOC/Home.md': `---\ntags: [moc, orion, home]\n---\n\n# ORION Second Brain\n\nCentral graph hub for everything ORION learns, builds, and remembers.\n\n## Core Hubs\n- [[00-MOC/Conversations|Conversations]] — Every ORION chat session\n- [[00-MOC/Skills|Skills]] — Learned & GitHub-installed capabilities\n- [[00-MOC/Memory|Memory]] — Distilled facts & preferences\n- [[00-MOC/Personas|Personas]] — ORION, JARVIS, NOVA, VEX, LUMA, KAI, MIRA\n- [[00-MOC/Learning-Log|Learning Log]] — Recursive growth timeline\n- [[projects/index|Projects]] — Active project workspaces\n- [[_context/index|Context]] — Wiki & architecture notes\n- [[AGENTS|Rules]] — Second brain rules (\`_raw/\` is read-only)\n`,
    '00-MOC/Conversations.md': `---\ntags: [moc, conversations]\n---\n\n# Conversations\n\nBack to [[00-MOC/Home|Home]].\n\n## Sessions\n`,
    '00-MOC/Skills.md': `---\ntags: [moc, skills]\n---\n\n# Skills\n\nEvery learned and GitHub-installed skill connected to the ORION graph. Back to [[00-MOC/Home|Home]].\n\n## Index\n`,
    '00-MOC/Memory.md': `---\ntags: [moc, memory]\n---\n\n# Memory\n\nLasting facts, preferences, and habits learned by ORION. Back to [[00-MOC/Home|Home]].\n\n## Facts\n`,
    '00-MOC/Learning-Log.md': `---\ntags: [moc, learning-log]\n---\n\n# Recursive Learning Log\n\nEvery new fact, improved skill, and GitHub skill ingested into ORION. Back to [[00-MOC/Home|Home]].\n\n## Timeline\n`,
    '00-MOC/Personas.md': `---\ntags: [moc, personas]\n---\n\n# Personas\n\nBack to [[00-MOC/Home|Home]].\n\n## ORION\nAmber-gold 4-point glass star prism. Wake: \`Hey Orion\`.\n\n## JARVIS\nHollow golden-amber MCU holographic neural matrix. Wake: \`Hey Jarvis\`.\n\n## NOVA\nPlatinum visor robot head with LED face. Wake: \`Hey Nova\`.\n\n## VEX\nAngular obsidian stealth armor mask with crimson eyes. Wake: \`Hey Vex\`.\n\n## LUMA\nRose-peach cloud pillow with blush. Wake: \`Hey Luma\`.\n\n## KAI\nUltraviolet cosmic alien with bobbing antennae. Wake: \`Hey Kai\`.\n\n## MIRA\nFrosted emerald pebble pill with orbiting voice dots. Wake: \`Hey Mira\`.\n`,
  };
  for (const [rel, body] of Object.entries(hubs)) {
    if (!existsSync(path.join(root, rel))) safeWrite(root, rel, body);
  }
  return true;
}

/** Sync one ORION conversation session into conversations/<date>-<id>.md and link it into the graph. */
export function syncConversationToVault(vaultRoot, session, { persona = 'ORION', model = '', skills = [] } = {}) {
  if (!vaultRoot || !session?.id || !Array.isArray(session.messages) || !session.messages.length) return null;
  ensureObsidianVault(vaultRoot);
  const id = slugify(session.id, 48);
  const day = dateStamp(session.updatedAt || session.createdAt || Date.now());
  const rel = `conversations/${day}-${id}.md`;

  const lines = [];
  let firstUser = '';
  for (const m of session.messages) {
    const role = m.role === 'user' ? 'User' : m.role === 'assistant' ? String(persona).toUpperCase() : m.role;
    const raw = typeof m.content === 'string'
      ? m.content
      : Array.isArray(m.content)
        ? m.content.filter((b) => b?.type === 'text' && b.text).map((b) => b.text).join('\n')
        : '';
    const text = redactKeys(raw).replace(/^\[Getting to know you[^\]]*\][\s\S]*?said:\s*/i, '').trim();
    if (!text) continue;
    if (m.role === 'user' && !firstUser) firstUser = text.replace(/\s+/g, ' ').slice(0, 72);
    lines.push(`### ${role}\n${text.slice(0, 4000)}\n`);
  }
  if (!lines.length) return null;

  const autoLinks = extractWikilinksFromText(lines.join('\n'), skills);
  const title = firstUser || `Session ${id}`;
  const md = [
    '---',
    `id: "${id}"`,
    `date: "${day}"`,
    `persona: "${String(persona).toUpperCase()}"`,
    `model: "${String(model || '').replace(/"/g, '')}"`,
    `turns: ${session.messages.length}`,
    'tags: [conversation, orion]',
    '---',
    '',
    `# ${title}`,
    '',
    `Hub: [[00-MOC/Conversations|Conversations]] · Persona: ${linkPersonas(persona)}${autoLinks.length ? ` · Skills: ${autoLinks.join(', ')}` : ''}`,
    '',
    ...lines,
  ].join('\n');

  if (!safeWrite(vaultRoot, rel, md)) return null;
  appendUniqueLine(
    vaultRoot,
    '00-MOC/Conversations.md',
    '---\ntags: [moc, conversations]\n---\n\n# Conversations\n\n## Sessions\n',
    `- ${day} — [[${rel.replace(/\.md$/, '')}|${title}]] (${String(persona).toUpperCase()})`,
  );
  return rel;
}

/** Sync a learned fact into _context/facts/<slug>.md, Memory MOC, and Learning Log. */
export function syncFactToVault(vaultRoot, fact, { sourceSession = '' } = {}) {
  if (!vaultRoot || !fact?.text) return null;
  ensureObsidianVault(vaultRoot);
  const clean = redactKeys(String(fact.text).replace(/\s+/g, ' ').trim());
  if (!clean) return null;
  const slug = slugify(`${fact.id || ''}-${clean}`, 52);
  const rel = `_context/facts/${slug}.md`;
  const day = dateStamp();
  const srcLink = sourceSession ? ` · Source: [[conversations/${slugify(sourceSession, 64)}|session]]` : '';
  const md = [
    '---',
    `id: "${slugify(fact.id || slug, 32)}"`,
    `learned: "${day}"`,
    'tags: [fact, memory, orion]',
    '---',
    '',
    `# ${clean.slice(0, 80)}`,
    '',
    `${clean}`,
    '',
    `Hub: [[00-MOC/Memory|Memory]] · [[00-MOC/Learning-Log|Learning Log]]${srcLink}`,
    '',
  ].join('\n');
  if (!safeWrite(vaultRoot, rel, md)) return null;
  appendUniqueLine(
    vaultRoot,
    '00-MOC/Memory.md',
    '---\ntags: [moc, memory]\n---\n\n# Memory\n\n## Facts\n',
    `- [[${rel.replace(/\.md$/, '')}|${clean.slice(0, 100)}]]`,
  );
  appendUniqueLine(
    vaultRoot,
    '00-MOC/Learning-Log.md',
    '---\ntags: [moc, learning-log]\n---\n\n# Recursive Learning Log\n\n## Timeline\n',
    `- ${day} · **fact** · [[${rel.replace(/\.md$/, '')}|${clean.slice(0, 90)}]]`,
  );
  return rel;
}

/** Sync an installed/learned/GitHub skill into _context/skills/<slug>.md, Skills MOC, and Learning Log. */
export function syncSkillToVault(vaultRoot, skill, { source = 'learned' } = {}) {
  if (!vaultRoot || (!skill?.slug && !skill?.name)) return null;
  ensureObsidianVault(vaultRoot);
  const slug = slugify(skill.slug || skill.name);
  const name = String(skill.name || slug).trim();
  const desc = redactKeys(String(skill.description || '').replace(/\s+/g, ' ').trim());
  const rel = `_context/skills/${slug}.md`;
  const day = dateStamp();
  const tags = source === 'github' ? '[skill, github, orion]' : '[skill, learned, orion]';
  const md = [
    '---',
    `slug: "${slug}"`,
    `source: "${source}"`,
    `updated: "${day}"`,
    `tags: ${tags}`,
    '---',
    '',
    `# ${name}`,
    '',
    desc || 'Reusable how-to skill available to ORION.',
    '',
    skill.steps ? `## Steps\n\n${redactKeys(String(skill.steps).trim().slice(0, 6000))}\n` : '',
    `Hub: [[00-MOC/Skills|Skills]] · [[00-MOC/Learning-Log|Learning Log]] · [[00-MOC/Home|Home]]`,
    '',
  ].join('\n');
  if (!safeWrite(vaultRoot, rel, md)) return null;
  appendUniqueLine(
    vaultRoot,
    '00-MOC/Skills.md',
    '---\ntags: [moc, skills]\n---\n\n# Skills\n\n## Index\n',
    `- [[${rel.replace(/\.md$/, '')}|${name}]] (${source}) — ${desc.slice(0, 90)}`,
  );
  appendUniqueLine(
    vaultRoot,
    '00-MOC/Learning-Log.md',
    '---\ntags: [moc, learning-log]\n---\n\n# Recursive Learning Log\n\n## Timeline\n',
    `- ${day} · **skill (${source})** · [[${rel.replace(/\.md$/, '')}|${name}]]`,
  );
  return rel;
}

/** One-shot backfill of existing sessions, facts, and skills into the Obsidian graph vault. */
export function syncAllToVault(vaultRoot, { sessions = [], facts = [], skills = [], persona = 'ORION', model = '' } = {}) {
  if (!vaultRoot) return { conversations: 0, facts: 0, skills: 0 };
  ensureObsidianVault(vaultRoot);
  let c = 0, f = 0, s = 0;
  for (const sk of skills) if (syncSkillToVault(vaultRoot, sk, { source: sk.readonly ? 'vault' : 'learned' })) s++;
  for (const fa of facts) if (syncFactToVault(vaultRoot, fa)) f++;
  for (const se of sessions) if (syncConversationToVault(vaultRoot, se, { persona, model, skills })) c++;
  return { conversations: c, facts: f, skills: s };
}
