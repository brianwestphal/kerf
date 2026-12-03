import { access, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { makeTestTempRoot } from '../helpers/test-temp-root.js';

describe('test fixture cleanup', () => {
  const roots: string[] = [];

  async function createFixture() {
    const root = await makeTestTempRoot('kerf-test-temp-root-');
    roots.push(root);
    await mkdir(join(root, 'nested'));
  }

  it('cleans up a passing test', createFixture);

  it.fails('cleans up after a failed test', async () => {
    await createFixture();
    throw new Error('Intentional failure after creating the fixture');
  });

  afterAll(async () => {
    expect(roots).toHaveLength(2);
    for (const root of roots)
      await expect(access(root)).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
