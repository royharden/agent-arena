import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readDurableMatch } from './durableEventLog';
import { runAndPersistLocalLiarsDice } from './localMatchJourney';

const require = createRequire(import.meta.url);
const tsxRegister = pathToFileURL(require.resolve('tsx')).href;
const cli = fileURLToPath(new URL('../cli/local-match-journey.ts', import.meta.url));

test('shipped match runner appends a log that a second read returns', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arena-match-'));
  try {
    const written = await runAndPersistLocalLiarsDice(dir, 'journey-fixed');
    const read = readDurableMatch(dir);
    assert.equal(written.manifest.match_id, 'journey-fixed');
    assert.equal(written.manifest.game, 'liars_dice');
    assert.equal(written.manifest.status, 'complete');
    assert.ok(written.events.length > 0);
    assert.equal(read.events_sha256, written.events_sha256);
    assert.deepEqual(read.events, written.events);
    assert.deepEqual(read.manifest, written.manifest);
    assert.equal(read.events[0].type.length > 0, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('two fresh processes write then read the same event log', () => {
  const dir = mkdtempSync(join(tmpdir(), 'arena-proc-'));
  try {
    const write = spawnSync(process.execPath, ['--import', tsxRegister, cli, 'write', '--data', dir, '--match-id', 'proc-liars-dice'], {
      encoding: 'utf8',
    });
    assert.equal(write.status, 0, write.stderr);
    const read = spawnSync(process.execPath, ['--import', tsxRegister, cli, 'read', '--data', dir], {
      encoding: 'utf8',
    });
    assert.equal(read.status, 0, read.stderr);
    const written = JSON.parse(write.stdout) as { match_id: string; events_sha256: string; event_count: number; op: string };
    const loaded = JSON.parse(read.stdout) as { match_id: string; events_sha256: string; event_count: number; op: string };
    assert.equal(written.op, 'write');
    assert.equal(loaded.op, 'read');
    assert.equal(loaded.match_id, written.match_id);
    assert.equal(loaded.match_id, 'proc-liars-dice');
    assert.equal(loaded.events_sha256, written.events_sha256);
    assert.ok(loaded.event_count > 0);
    assert.equal(loaded.event_count, written.event_count);
    const stored = readDurableMatch(dir);
    assert.equal(stored.events_sha256, loaded.events_sha256);
    assert.equal(stored.events.length, loaded.event_count);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
