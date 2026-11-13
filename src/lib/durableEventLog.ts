import { createHash } from 'node:crypto';
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs';
import { join } from 'node:path';
import type { GameKind, MatchEvent, SeatDef } from './types';

export const EVENTS_FILE = 'events.jsonl';
export const MANIFEST_FILE = 'manifest.json';

export interface DurableMatchManifest {
  match_id: string;
  game: GameKind;
  seats: SeatDef[];
  winner_seat: number | null;
  status: 'complete';
  event_count: number;
}

export interface DurableMatchLog {
  manifest: DurableMatchManifest;
  events: MatchEvent[];
  events_sha256: string;
}

function eventsPath(logDir: string): string {
  return join(logDir, EVENTS_FILE);
}

function manifestPath(logDir: string): string {
  return join(logDir, MANIFEST_FILE);
}

/** Append one match event and flush it before returning. */
export function appendMatchEvent(logDir: string, event: MatchEvent): void {
  mkdirSync(logDir, { recursive: true });
  const line = `${JSON.stringify(event)}\n`;
  const fd = openSync(eventsPath(logDir), 'a');
  try {
    writeSync(fd, line);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

/** Write the match manifest after the event log is complete. */
export function writeMatchManifest(logDir: string, manifest: DurableMatchManifest): void {
  mkdirSync(logDir, { recursive: true });
  const finalPath = manifestPath(logDir);
  const tempPath = `${finalPath}.tmp`;
  const body = `${JSON.stringify(manifest)}\n`;
  const fd = openSync(tempPath, 'w');
  try {
    writeSync(fd, body);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(tempPath, finalPath);
}

/** Read a match log written by appendMatchEvent and writeMatchManifest. */
export function readDurableMatch(logDir: string): DurableMatchLog {
  const eventsText = readFileSync(eventsPath(logDir), 'utf8');
  if (!eventsText.trim()) {
    throw new Error(`empty event log: ${eventsPath(logDir)}`);
  }
  const events = eventsText.trimEnd().split('\n').map((line) => JSON.parse(line) as MatchEvent);
  const manifest = JSON.parse(readFileSync(manifestPath(logDir), 'utf8')) as DurableMatchManifest;
  if (manifest.event_count !== events.length) {
    throw new Error(`event count ${events.length} does not match manifest ${manifest.event_count}`);
  }
  if (!manifest.match_id || manifest.status !== 'complete') {
    throw new Error('match manifest is incomplete');
  }
  return {
    manifest,
    events,
    events_sha256: createHash('sha256').update(eventsText).digest('hex'),
  };
}

export function durableLogExists(logDir: string): boolean {
  try {
    return readFileSync(eventsPath(logDir), 'utf8').length > 0;
  } catch {
    return false;
  }
}
