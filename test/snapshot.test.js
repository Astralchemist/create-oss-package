import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  rmSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const REPO_ROOT = join(__dirname, '..');
const CLI = join(REPO_ROOT, 'dist', 'index.js');
const SNAPSHOTS_DIR = join(__dirname, '__snapshots__');
const UPDATE = process.env.UPDATE_SNAPSHOTS === '1';

function walkTree(root) {
  const out = {};
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else {
        const rel = relative(root, fullPath).split(/[\\/]/).join('/');
        out[rel] = readFileSync(fullPath, 'utf-8');
      }
    }
  }
  walk(root);
  return out;
}

function scaffold(tmpdir, name, template) {
  const result = spawnSync(
    'node',
    [
      CLI,
      name,
      '--description',
      `Snapshot test for ${template} template`,
      '--gh-user',
      'snapshot-user',
      '--template',
      template,
      '--license',
      'MIT',
      '--keywords',
      'snapshot,test',
      '--author',
      'Snapshot Tester',
      '--no-install',
      '--no-git',
      '--yes',
    ],
    {
      cwd: tmpdir,
      env: {
        ...process.env,
        OSSP_YEAR: '2026',
        OSSP_AUTHOR_NAME: 'Snapshot Tester',
        OSSP_AUTHOR_EMAIL: 'snapshot@example.com',
      },
      encoding: 'utf-8',
    },
  );
  if (result.status !== 0) {
    throw new Error(
      `Scaffold failed for ${template}:\nSTDOUT: ${result.stdout}\nSTDERR: ${result.stderr}`,
    );
  }
}

function sortedJson(obj) {
  const sorted = Object.fromEntries(
    Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)),
  );
  return JSON.stringify(sorted, null, 2) + '\n';
}

for (const template of ['library', 'web-fetch', 'cli']) {
  test(`snapshot: ${template} template`, () => {
    const tmp = mkdtempSync(join(tmpdir(), `ossp-snap-${template}-`));
    try {
      scaffold(tmp, `snapshot-${template}`, template);
      const projectRoot = join(tmp, `snapshot-${template}`);
      const tree = walkTree(projectRoot);
      const snapshotPath = join(SNAPSHOTS_DIR, `${template}.json`);
      const actual = sortedJson(tree);

      if (UPDATE) {
        writeFileSync(snapshotPath, actual);
        return;
      }

      let expected;
      try {
        expected = readFileSync(snapshotPath, 'utf-8');
      } catch {
        throw new Error(
          `Snapshot file missing: ${snapshotPath}\nRun "UPDATE_SNAPSHOTS=1 npm test" to create it.`,
        );
      }

      if (actual !== expected) {
        // Find the first diverging key for a helpful message
        const actualObj = JSON.parse(actual);
        const expectedObj = JSON.parse(expected);
        const drifted = [];
        const allKeys = new Set([...Object.keys(actualObj), ...Object.keys(expectedObj)]);
        for (const key of allKeys) {
          if (actualObj[key] !== expectedObj[key]) drifted.push(key);
        }
        assert.equal(
          actual,
          expected,
          `${template} snapshot drifted. Changed files: ${drifted.join(', ')}\n` +
            `Run "UPDATE_SNAPSHOTS=1 npm test" to accept the new output.`,
        );
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
}
