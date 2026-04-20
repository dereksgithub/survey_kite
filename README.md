# SurveyKite

SurveyKite is a demo-first public Next.js app for the Kite AI hackathon. It talks to the separate `surveykite-core` FastAPI service over HTTP and focuses on the creator-side flow: health, pricing, validation, survey creation, and reporting.

## What is in this repo

- A `Next.js` app-router frontend with a landing page, creator console, and report dashboard.
- Server-side proxy routes under `app/api/*` so `SURVEYKITE_API_KEY` never reaches the browser.
- A typed internal core client in [`lib/core/client.ts`](/home/mengyuwsl/survey_kite/survey_kite/lib/core/client.ts) and payload builders in [`lib/app/form.ts`](/home/mengyuwsl/survey_kite/survey_kite/lib/app/form.ts).
- Env-driven demo defaults and fail-fast config validation in [`lib/core/config.ts`](/home/mengyuwsl/survey_kite/survey_kite/lib/core/config.ts).
- A live-core smoke script at [`scripts/smoke-core.mjs`](/home/mengyuwsl/survey_kite/survey_kite/scripts/smoke-core.mjs).
- Test scaffolding for units, route handlers, components, and Playwright flows.

## Local setup

1. Run `surveykite-core` separately and make sure `GET http://localhost:8000/v1/health` succeeds.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy envs and tune as needed:

   ```bash
   cp .env.example .env.local
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

## Environment variables

See [`.env.example`](/home/mengyuwsl/survey_kite/survey_kite/.env.example) for the full list. The app validates these at first core request and surfaces a 500 with `Configuration error: ...` if something is wrong.

| Variable | Purpose | Default |
| --- | --- | --- |
| `SURVEYKITE_CORE_URL` | Base URL for the core. Must be http/https. | `http://localhost:8000` |
| `SURVEYKITE_API_KEY` | Bearer token sent to the core. Leave blank for auth-off local dev. | unset |
| `SURVEYKITE_REQUEST_TIMEOUT_MS` | Per-request timeout for upstream calls. | `10000` |
| `SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID` | Starting creator id in the console form. Must match `prf_[A-Za-z0-9_-]+`. | `prf_creator_01` |
| `SURVEYKITE_DEFAULT_CURRENCY` | Starting currency in the console form. | `USDC` |
| `SURVEYKITE_DEFAULT_RAIL` | Starting rail value. | `kite` |
| `SURVEYKITE_DEFAULT_LANGUAGE` | Starting language. | `en` |
| `SURVEYKITE_DEFAULT_DEADLINE_DAYS_AHEAD` | How far out the auto-generated deadline lands. | `14` |
| `NEXT_PUBLIC_CORE_DOCS_URL` | Optional docs link shown on the landing page. Hidden when unset so nothing leaks a localhost-only URL. | unset |

## Demo modes

### Auth-off local dev

Use this while iterating against a dev core.

1. In `surveykite-core/.env` set `SURVEYKITE_AUTH_REQUIRED=false`.
2. In `.env.local` leave `SURVEYKITE_API_KEY` blank.
3. Run `npm run smoke` to confirm `/v1/health`, `/v1/pricing/quote`, and `/v1/surveys/validate` all succeed without auth.
4. Run `npm run dev` and walk through `/create`.

### Auth-on demo

Use this for judging or anything public-facing.

1. In `surveykite-core/.env`:

   ```bash
   SURVEYKITE_AUTH_REQUIRED=true
   SURVEYKITE_API_KEYS='[{"key_id":"kite-public","api_key":"sk_kite_demo_replace_me","profile_id":"prf_creator_01"}]'
   ```

2. In `.env.local`:

   ```bash
   SURVEYKITE_API_KEY=sk_kite_demo_replace_me
   SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID=prf_creator_01
   ```

   Keep the profile id aligned with the scoped key — the core rejects creates under any other profile.

3. Verify against the real core:

   ```bash
   SURVEYKITE_SMOKE_CREATE=true npm run smoke
   ```

4. Boot the app with `npm run dev` (or `npm run build && npm run start` for a realistic demo build) and run the flow end-to-end.

## Internal API surface

- `GET /api/health`
- `POST /api/pricing/quote`
- `POST /api/surveys/validate`
- `POST /api/surveys`
- `GET /api/surveys/[surveyId]`
- `GET /api/reports/surveys/[surveyId]`

All route handlers translate upstream failures:

- `502` when the core is unreachable (connection refused, DNS failure).
- `504` when the core does not respond within `SURVEYKITE_REQUEST_TIMEOUT_MS`.
- Other upstream statuses are passed through verbatim so the creator console can render field-level issues.

## Testing

```bash
npm run lint
npm test
npm run build
npm run test:e2e
```

The automated tests mock the core responses. Use `npm run smoke` for a live check against a real running core.
