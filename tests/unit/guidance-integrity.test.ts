import { Buffer } from 'node:buffer';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  changedGuidancePaths,
  snapshotGuidance,
} from '../../scripts/lib/guidance-integrity.mjs';
import { makeTestTempRoot } from '../helpers/test-temp-root.js';

describe('guidance integrity snapshots', () => {
  it('detects changed, created, and deleted files', () => {
    const before = new Map([
      ['changed.md', Buffer.from('before')],
      ['created.md', null],
      ['deleted.md', Buffer.from('present')],
      ['same.md', Buffer.from('same')],
    ]);
    const after = new Map([
      ['changed.md', Buffer.from('after')],
      ['created.md', Buffer.from('created')],
      ['deleted.md', null],
      ['same.md', Buffer.from('same')],
    ]);

    expect(changedGuidancePaths(before, after)).toEqual([
      'changed.md',
      'created.md',
      'deleted.md',
    ]);
  });

  it('snapshots file bytes and represents a missing file explicitly', async () => {
    const root = await makeTestTempRoot('kerf-guidance-unit-');
    await writeFile(join(root, 'present.md'), 'contents');

    const snapshot = await snapshotGuidance(root, ['present.md', 'missing.md']);

    expect(snapshot.get('present.md')?.toString()).toBe('contents');
    expect(snapshot.get('missing.md')).toBeNull();
  });
});

describe('local git gate policy', () => {
  const root = join(import.meta.dirname, '../..');

  it('keeps AGENTS.md as the shared guidance and Claude as an import adapter', async () => {
    const [agents, claude, gemini] = await Promise.all([
      readFile(join(root, 'AGENTS.md'), 'utf8'),
      readFile(join(root, 'CLAUDE.md'), 'utf8'),
      readFile(join(root, 'GEMINI.md'), 'utf8'),
    ]);

    expect(claude.trim()).toBe('@AGENTS.md');
    expect(agents).toContain('5. **Module-level mutable state is restricted');
    expect(agents).not.toContain('@CLAUDE.md');
    expect(gemini).toContain('`AGENTS.md` is the shared source of truth');
  });

  it('keeps commits fast and runs the comprehensive check once per push', async () => {
    const [preCommit, prePush] = await Promise.all([
      readFile(join(root, '.husky/pre-commit'), 'utf8'),
      readFile(join(root, '.husky/pre-push'), 'utf8'),
    ]);

    expect(preCommit.trim()).toBe('git diff --cached --check');
    expect(prePush).toContain(
      'exec /bin/zsh -ic \'node scripts/ticket-timing.mjs pre-push "$@" --skip-if-verified -- npm run check\' kerf-pre-push "$@"',
    );
    expect(prePush.trimEnd()).toMatch(
      /node scripts\/ticket-timing\.mjs pre-push "\$@" --skip-if-verified -- npm run check$/,
    );
  });

  it('excludes multi-source AI guidance from repository-wide Prettier checks', async () => {
    const ignore = await readFile(join(root, '.prettierignore'), 'utf8');

    for (const pattern of [
      '.agents/',
      '**/.claude/',
      '.codex/',
      '.cursor/',
      '.gemini/',
      '**/AGENTS.md',
      '**/CLAUDE.md',
      '**/GEMINI.md',
    ]) {
      expect(ignore.split('\n')).toContain(pattern);
    }
  });
});
