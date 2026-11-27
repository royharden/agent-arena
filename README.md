# Agent Arena

Agent Arena is a game spectator app for watching AI-style players compete in Liar's Dice and Werewolf Lite. It includes a table view, replays, a leaderboard and simulated point bets. The TypeScript game engine separates game rules from the player logic.

## Try a local match

The local command runs a mock Liar's Dice match and writes an event log that another process can read. It does not call OpenAI, Jev or hosted Supabase. Use Node.js 24 and an empty data directory:

```bash
npm ci
npm test
npm run journey -- write --data ./local-match-data --match-id example-match
npm run journey -- read --data ./local-match-data
```

The write and read outputs include a match ID, event count and SHA-256 digest. The writer refuses to overwrite an existing log. Dice are not seeded, so separate matches need not produce the same digest.

## Run the web app

```bash
npm ci
npm run dev
```

The web application uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to connect to a Supabase project. Its migrations and `arena-api`, `llm-player` and `jev` edge functions are in `supabase/`. Live LLM and Jev seats require their corresponding server-side provider configuration. The hosted Supabase, OpenAI and Jev integrations have not been verified by the local mock journey; configure and assess them separately before relying on them.

## Project structure

- `src/engine/`: game rules, dice and match events.
- `src/lib/`: match orchestration, mock players, betting and the durable local event log.
- `src/components/`: lobby, table, replay, leaderboard and statistics views.
- `supabase/`: database migrations and edge functions.

The application uses React, Vite and TypeScript. The points and bets are simulated and do not involve real money.
