import type { MatchEvent, SeatDef } from './types';
import { MatchRunner } from './matchRunner';
import { appendMatchEvent, readDurableMatch, writeMatchManifest, type DurableMatchLog } from './durableEventLog';

/** Synthetic local seats. They do not call OpenAI, Jev, or Supabase. */
export const LOCAL_LIARS_DICE_SEATS: SeatDef[] = [
  { seat: 0, name: 'Ada', kind: 'llm', persona: 'Analyst' },
  { seat: 1, name: 'Bea', kind: 'llm', persona: 'Cautious' },
];

/**
 * Run one mock Liar's Dice match on MatchRunner and append each event to logDir.
 * A later process reads the same files with readDurableMatch.
 */
export async function runAndPersistLocalLiarsDice(logDir: string, matchId: string): Promise<DurableMatchLog> {
  const events: MatchEvent[] = [];
  let winner: number | null = null;
  let finished = false;
  const runner = new MatchRunner('liars_dice', LOCAL_LIARS_DICE_SEATS, 'mock', 1, {
    onState() {},
    onEvent(event) {
      events.push(event);
      appendMatchEvent(logDir, event);
    },
    onThinking() {},
    onSpeech() {},
    onGameOver(winnerSeat) {
      winner = winnerSeat;
      finished = true;
    },
  }, { paceMs: 0 });
  await runner.run();
  if (!finished || events.length === 0) {
    throw new Error(`local Liar's Dice match did not finish with events (count=${events.length})`);
  }
  writeMatchManifest(logDir, {
    match_id: matchId,
    game: 'liars_dice',
    seats: LOCAL_LIARS_DICE_SEATS,
    winner_seat: winner,
    status: 'complete',
    event_count: events.length,
  });
  const stored = readDurableMatch(logDir);
  if (stored.manifest.match_id !== matchId || stored.events.length !== events.length) {
    throw new Error('durable readback does not match the match that just finished');
  }
  return stored;
}
