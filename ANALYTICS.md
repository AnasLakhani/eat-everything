# Optional game counts

The default build makes no analytics requests. Its content security policy sets `connect-src 'none'`. You can play and run the tests without a PostHog account.

## Set up your own receiver

1. Run `npm ci --prefix receiver` and `node --test receiver/tests/*.test.mjs`.
2. Deploy only `receiver/` as a separate Vercel project. Set `POSTHOG_HOST` and `POSTHOG_PROJECT_TOKEN` in that project's server environment. Refer to `receiver/.env.example` for the names.
3. Review the data flow and update the public disclosures in `src/legal.js` for your service, providers and audience before enabling sharing.
4. Supply your own HTTPS address when building, for example `COUNTS_URL=https://your-domain.example/api/counts npm run build`. The same environment variable works with `npm run dev`. The build sets both the destination and the connection policy. The URL is public and must never contain credentials.
5. Rebuild the iPhone app to change its bundled copy. Do not commit a bundle that points at a live receiver. Run `npm run build` without the variable to restore the offline copy.

## How to interpret the numbers

Each event has the prefix `eat_everything_` followed by one category below. Sum `action_count` and break down by `action`, `level` or `source` (web, ios or test). Level means the current island when an action happened. For example, tapping a locked island records that island as the action while the current island remains the level. Screen totals count openings, including returns to menus. Repeated actions can share one event. Counting event rows understates activity. No stable player or session IDs are available, so unique users, retention and individual funnels are unsuitable. Filter the game out of unrelated project-wide user reports.

| Category | What the counters measure |
|---|---|
| button | Static buttons, level and hero tiles, dialog actions, mute, resume and the native startup retry if the game reloads |
| screen | Home, play, pauses, menus, help, locked previews and results |
| selected, locked | Successful choices and attempts to open locked content |
| round | Opened, started on movement or dash, won, timed out, left during play, cancelled before moving and first clear |
| hero | Character used when a round starts |
| control | Steering gestures and key actions, dash attempts on cooldown, shortcuts, pause and resume, audio changes |
| gameplay | Bites, completed chew animations, dashes, combo milestones, growth, rank increases, chase starts, special terrain and power-ups |
| item | Individual objects grabbed by kind. One bite can increment both gameplay and item counters |
| xp | XP earned through play and separate badge bonuses |
| unlocked, badge | Newly unlocked characters, islands and achievements |
| system | Startup, foreground, background and fixed categories of errors |

## Privacy and reliability

Sharing is off for new and existing saves. Adults can enable it in **How to play → Privacy**. The arithmetic answer stays local. Stop sharing immediately clears pending counts. Actions before opt-in and the opt-out itself are excluded. The setting belongs to this save. In-flight requests and previously sent totals cannot be recalled.

The app batches counts in memory for up to 20 seconds, with earlier sends on round completion and when leaving the app. Abrupt exits, offline play and rejected requests can lose counts. A gesture counts once regardless of frame rate. The app sends no raw coordinates, typed input, exact keys, account identifiers, recordings, progress files, stack traces or error strings.

Vercel handles network requests, including normal IP and browser metadata. The handler does not forward request headers to PostHog or log the body. Each allowed row gets a new random server-generated event identity. Person profile processing and GeoIP enrichment are disabled. The endpoint is public. Payload validation and per-instance limits reduce abuse but cannot authenticate player activity. Monitor Vercel and PostHog usage. Review provider logging and retention, [Apple’s Kids Category guidance](https://developer.apple.com/app-store/review/guidelines/#kids-category), [App Privacy details](https://developer.apple.com/app-store/app-privacy-details/) and relevant consent requirements before release.

## Development

With your receiver configured, use `PORT=4187 npm run dev -- --test-counts` for an isolated origin. Events use the source `test` when sharing is enabled. Filter those out of production reports. The client and server use `receiver/catalog.js`. Deploy any new labels on the server before shipping the matching client.

## Voluntary feedback

An adult can send a single preset choice for the selected island. This is separate from passive counting. No free text, arithmetic answer, player identifier or progress is included. The offline build has no receiver. The hosted version accepts one response per submission and shows success only on HTTP 204. Count responses by summing action_count on eat_everything_feedback grouped by level and action. Treat them as unverified opinions. The endpoint has no user identity or voting history.

For plays by island, sum action_count on eat_everything_round where action is started. Include web and ios sources and exclude test. Multiple rounds by the same player contribute multiple plays. Only opted-in devices report these rounds.
