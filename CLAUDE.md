# Garmin Connect MCP

MCP server for the Garmin Connect Personal API in TypeScript. Seventeen task-level tools that return trimmed, human-readable data. Fourteen are read-only; `create_run_workout`, `create_strength_workout` and `delete_workout` write workouts.

## Layout

```
src/
  cli.ts            Entry point: serve | setup | login | status | logout | config
  cli/              hidden prompts, key setup and optional email login commands
  server.ts         MCP wiring: registers every tool, formats results and errors
  garmin/           auth.ts (API key to bearer token), legacy-auth.ts (optional SSO + OAuth for the Coach plan), client.ts (endpoint methods), endpoints.ts
  tools/            one file per tool, plus define.ts, dates.ts, format.ts, summaries.ts
```

## Design rules

- Tools answer questions, not endpoints. Combine calls inside a tool (`gather`) and return only useful fields in friendly units (km, min/km, minutes, hh:mm).
- Never return raw Garmin payloads from a tool. Put the mapping in `summaries.ts` or the tool file and drop nulls with `compact`. The `garmin_api` tool is the only raw escape hatch.
- A section that fails must not fail the whole tool: use `gather` and report it in `unavailable`.
- Dates: accept `YYYY-MM-DD`, `today`, `yesterday` through `resolveDate`/`resolveRange`. All date math is local-calendar or UTC-string based, never `toISOString()` on a local time.
- The Personal API is read-only. The only write tools are `create_run_workout`, `create_strength_workout` and `delete_workout`, which go through the optional email login (workout-service) and set `writes: true` in `defineTool`. Do not add other write tools. Range endpoints cap at 28 days (steps, stress, sleep, Body Battery); go through `chunked` in the client.
- Errors shown to the user come from `describeError` and must say what to do next.
- Never log to stdout (it is the MCP transport). Use `console.error`.

## Conventions

- Tool input types come from the zod shape in `defineTool`; there is no separate DTO type.
- Local imports have no extension. Library imports keep their full path (`@modelcontextprotocol/sdk/server/mcp.js`).
- Files are kebab-case or single lowercase words; functions start with a verb; constants are UPPER_SNAKE_CASE.
- Code carries no comments; names and small functions explain themselves.
- Add a unit test for every summarizer and date helper. Tests never call the network.

## Auth

The key lives in `~/.config/garmin/connect-personal-api-key` (override with `GARMIN_PERSONAL_API_KEY_FILE`). `auth.ts` POSTs it to `/personalapitoken-service/personal-api/personal-api-key/token` for a 24-hour JWT, cached in `~/.garmin-mcp/personal-api-token.json`, and retries once with a fresh token on 401. There is no refresh token. The server never prompts; without a key every tool returns the `AuthRequiredError` message. Never print or log the key or token.

Optional: `login` runs the old SSO + OAuth flow in `legacy-auth.ts` (email, password, MFA) and saves OAuth tokens in `~/.garmin-mcp/`. Only the workout tools, the Coach plan, training readiness, strength sets, gear, activity recorded laps / details fallback, training status, VO2 max, race prediction, endurance/hill score and threshold client methods use it (`coach_plan`, `training`, `strength_sets`, `gear`, `activity` recordedLaps/gear/details fallback, readiness in `recovery`, `daily_briefing` and `trends`); nothing else may depend on it. Gate every use on `client.hasLegacyLogin` or throw `LegacyLoginRequiredError`, so a missing login never fails a tool that works without it. The server never prompts for it.

## Commands

`npm run typecheck`, `npm test`, `npm run build`, `node build/cli.js <command>`.
