import { mkdirSync } from 'node:fs';
import { durableLogExists, readDurableMatch } from '../lib/durableEventLog';
import { runAndPersistLocalLiarsDice } from '../lib/localMatchJourney';

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

const command = process.argv[2];
const data = arg('--data');
if (!data) fail('usage: local-match-journey.ts <write|read> --data <dir> [--match-id <id>]');
if (command !== 'write' && command !== 'read') fail(`unknown command: ${command ?? ''}`);

if (command === 'write') {
  if (durableLogExists(data)) fail(`event log already exists: ${data}`);
  mkdirSync(data, { recursive: true });
  const matchId = arg('--match-id') ?? 'local-liars-dice-s0';
  const stored = await runAndPersistLocalLiarsDice(data, matchId);
  process.stdout.write(`${JSON.stringify({
    op: 'write',
    match_id: stored.manifest.match_id,
    game: stored.manifest.game,
    event_count: stored.manifest.event_count,
    winner_seat: stored.manifest.winner_seat,
    status: stored.manifest.status,
    events_sha256: stored.events_sha256,
  })}\n`);
} else {
  const stored = readDurableMatch(data);
  process.stdout.write(`${JSON.stringify({
    op: 'read',
    match_id: stored.manifest.match_id,
    game: stored.manifest.game,
    event_count: stored.manifest.event_count,
    winner_seat: stored.manifest.winner_seat,
    status: stored.manifest.status,
    events_sha256: stored.events_sha256,
  })}\n`);
}
