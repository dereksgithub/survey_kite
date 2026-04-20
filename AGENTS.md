# AGENTS.md

Briefing for coding agents working on the **public** `surveykite` repo for the Kite AI hackathon. Read this before making any change.

This file is the public-repo counterpart to `surveykite-core/AGENTS.md`. It shares the same spirit: short, opinionated, followed. When you need depth on the API, the protocol, or the data model, read `HANDOFF.md` in this same folder — it is the authoritative contract between the two repos.

---

## What this project is

`surveykite` (public) is the demo-facing half of SurveyKite for the Kite AI hackathon. It is a **presentation layer** — wallet onboarding, creator/respondent UX, demo orchestration, and a thin API client that talks to `surveykite-core` over HTTP.

The core service does the work: survey lifecycle, matching, pricing, quality, consent, settlement, reputation, delegation, channels. This repo does not reimplement any of that. If you find yourself about to write business logic, stop — the core already has the endpoint.

**Split by design:**
- **Core repo** — Python/FastAPI. Owns all money, identity, consent, protocol state, and business logic.
- **Public repo (this one)** — frontend + API client + demo scripts. Owns nothing sensitive.

**Why the split matters:** the core's `AGENTS.md` forbids payment decisions outside `rails/`. Mirroring that here: **this repo makes no payment, consent, or protocol-state decisions of its own.** It displays what the core returns.

---

## The golden rule

> **HTTP only. No Python imports from the core. No re-derivation of core logic. No bypassing of consent.**

Every state-changing action routes through a core endpoint. If the core does not expose an endpoint for what you want to do, the answer is not "work around it here" — the answer is to raise it against the core.

---

## Required reading before non-trivial changes

| If you are touching... | Read first |
|---|---|
| Anything that calls the core | `public_repo_interfacing/HANDOFF.md` §4 (endpoint reference) |
| Wallet onboarding / Kite DID | `HANDOFF.md` §3 (auth) + core `INTEGRATION_KITE.md` |
| Survey creation UI | `HANDOFF.md` §4 Surveys + §5 MVP flow |
| A2A demo orchestration | `HANDOFF.md` §4 A2A Protocol + §5 full flow |
| Settlement / attestation UI | `HANDOFF.md` §4 Settlement + §8 stubbed vs operational |
| WhatsApp / A2H demo | `HANDOFF.md` §5 WhatsApp flow + §8 (stubbed) |
| Domain copy (labels, buttons, headings) | `HANDOFF.md` §12 vocabulary |

If you are unsure which endpoint applies, the OpenAPI spec at `http://localhost:8000/openapi.json` is authoritative. The `HANDOFF.md` is curated from it.

---

## Commands

The public repo's concrete tooling is TBD (Next.js + TypeScript is the current default; swap in the actual commands once chosen). The structure below is the shape your toolchain should map to.

**Install and set up:**
```bash
# JS/TS:
pnpm install                         # or npm ci / yarn install
cp .env.example .env.local           # fill in CORE URL and API key
```

**Run the dev server:**
```bash
# Start the core first (separate checkout):
#   cd ../surveykite-core && make run   # http://localhost:8000
pnpm dev                             # http://localhost:3000
```

**Test:**
```bash
pnpm test                            # unit + component tests
pnpm test:e2e                        # end-to-end against a running core
```

**Lint, format, typecheck:**
```bash
pnpm lint
pnpm format
pnpm typecheck
```

**Always run before opening a PR:**
```bash
pnpm format && pnpm lint && pnpm typecheck && pnpm test
```

If any of these fail, fix them. Do not open a PR with red checks.

---

## Recommended repository layout

Keep dependencies flowing downward, same discipline as the core.

```
app/          UI routes and pages (Next.js app router, or equivalent)
components/   Reusable React components, presentation only
features/     Feature modules (survey-create, demo-orchestrator, wallet, ...)
lib/
  core/       HTTP client for surveykite-core (the ONLY place that calls the API)
  kite/       Kite wallet / DID helpers (web3.py-equivalent for JS — viem/ethers)
  types/      TypeScript types generated from the core OpenAPI spec
demo/         Scripted end-to-end demo runners (A2A walkthrough, etc.)
tests/        unit, component, e2e
public/       static assets
```

**Hard rules:**
1. `lib/core/` is the only module that issues `fetch` to the core. UI components never call the core directly — they call typed wrappers from `lib/core/`.
2. `components/` contains no network calls and no business logic. Presentation only.
3. `features/` may compose `lib/core/` calls but never duplicates logic that lives in the core (no re-computing pricing, no re-running matching, no local state machine).

---

## Environment

The public repo talks to the core via two variables. Both are required.

```bash
# .env.local
SURVEYKITE_CORE_URL=http://localhost:8000
SURVEYKITE_API_KEY=sk_kite_demo_replace_me
```

For browser-exposed builds, prefix with `NEXT_PUBLIC_` (or framework equivalent) **only for the URL**, never for the API key. The API key must be server-side. If you need to call the core from the browser, proxy through a server route.

---

## The things this repo must never do

Mirrors `HANDOFF.md` §7 — restated here so it's impossible to miss.

1. **Never import Python modules from the core.** HTTP only. The internal API is not stable.
2. **Never store demographics.** Demographics live with the respondent agent, never centralized. This is a core privacy commitment (`docs/ETHICS.md` §8 in the core repo).
3. **Never bypass consent.** Every response path must create a consent record through `POST /v1/consents` first. No local shortcuts, no skipping to the response endpoint.
4. **Never use floats for money.** All monetary values are string-encoded decimals in API payloads. In UI code, use `Decimal.js` or equivalent — never `Number` for arithmetic on amounts.
5. **Never fake a settlement confirmation.** The core's settlement endpoint is authoritative. Display what it returns (`payment_status`, `attestation_uri`). Don't synthesize success states on the client.
6. **Never hardcode a protocol transition.** Send the right `message_type` to `POST /v1/a2a/messages` and let the core advance the state. If the core 409s, the UI should surface the error, not retry with a different state.
7. **Never commit the API key.** `SURVEYKITE_API_KEY` goes in `.env.local`, which is git-ignored. If you accidentally commit it, rotate it — don't just remove the commit.
8. **Never claim the demo is using real Kite rails when it isn't.** §8 of `HANDOFF.md` lists what is stubbed. Be honest in demo copy: "attestation reference" is fine; "on-chain proof" is not (yet).

---

## Code style

- **TypeScript strict mode.** `"strict": true` plus `"noUncheckedIndexedAccess": true`. No `any` outside generated types.
- **Types for the core:** generate from `http://localhost:8000/openapi.json` (e.g. `openapi-typescript`). Do not hand-maintain core types — they will drift.
- **No business logic in components.** Components render and emit events. Logic sits in `features/` or `lib/core/`.
- **Decimals:** use a Decimal library for any amount math. String round-trips (`amount.toString()`) for payloads going to the core.
- **Timestamps:** always UTC. When sending to the core, ISO-8601 with `Z` suffix. When displaying, convert to user locale at the edge.
- **Errors:** the core returns structured errors (`HANDOFF.md` §6). Surface the `detail` array in the UI; don't swallow it.
- **Logging:** use a single structured logger (e.g. `pino`). No `console.log` in committed code.
- **No Effect-less components:** avoid `useEffect` for data fetching in new code. Prefer a data-fetching library (React Query / SWR / server components).

Concrete example of the API client pattern:

```typescript
// lib/core/client.ts
import { z } from "zod";

const CORE_URL = process.env.SURVEYKITE_CORE_URL!;
const API_KEY = process.env.SURVEYKITE_API_KEY!;

class CoreError extends Error {
  constructor(readonly status: number, readonly detail: unknown) {
    super(`Core API ${status}`);
  }
}

export async function coreRequest<T>(
  method: string,
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${CORE_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new CoreError(res.status, await res.json().catch(() => null));
  return schema.parse(await res.json());
}
```

All UI code goes through `coreRequest`. If you find yourself calling `fetch` directly against the core from a component, you've missed the layer.

---

## Testing expectations

- **Unit tests** for every non-trivial function in `lib/core/` and `features/`. Target 80% coverage.
- **Component tests** for any component that branches on core responses (loading, error, success, empty).
- **End-to-end tests** against a running core. At minimum, cover the MVP flow (`HANDOFF.md` §5): health → quote → validate → create → report.
- **Contract tests:** run your generated types against the live OpenAPI spec in CI. If the core changes its schema, your build should break loudly, not silently.
- **Tests must be deterministic.** Fixed seeds, frozen clocks. No flaky snapshots.
- **Don't mock the core in e2e.** Run a real core against a test database. Mocks in e2e defeat the purpose.

When you fix a bug, write the failing test first, then fix the bug. Same PR.

---

## Git and PR workflow

- **Branch naming:** `<type>/<short-description>` — `feat/wallet-onboarding`, `fix/pricing-quote-rounding`, `demo/a2a-walkthrough`, `chore/upgrade-next`.
- **Commit messages:** Conventional Commits. `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`, `perf:`. Imperative mood. No trailing period.
- **Keep PRs small.** Under 400 lines of diff is the soft target.
- **Every PR must:**
  - Describe what and why (the what is in the diff; the why is not).
  - Link the `HANDOFF.md` section or core endpoint it exercises.
  - Pass format + lint + typecheck + tests.
  - Include tests for new behaviour.
- **Never force-push** to a shared branch. Your own PR branch is fine until it's been reviewed.
- **Never commit `.env*` files or secrets.**

---

## Permissions and boundaries

### Allowed without asking
- Read any file in the repo.
- Run linters, formatters, type checkers, and tests.
- Create new files under `app/`, `components/`, `features/`, `lib/`, `demo/`, `tests/`.
- Add a typed wrapper in `lib/core/` for an existing core endpoint.
- Regenerate types from the core OpenAPI spec.
- Pull a dev dependency relevant to the task.

### Require explicit confirmation before doing
- Adding a new runtime dependency to `package.json`.
- Changing auth plumbing (where/how the API key is read).
- Changing the `lib/core/` request contract (retries, timeouts, error shape).
- Introducing a second backend target (a second core URL, a mock server that becomes load-bearing).
- Any change to Kite wallet / DID flows in `lib/kite/`.
- Running `git push` or any operation that mutates remote state.

### Never do
- **Never duplicate core logic.** No local pricing calculator, no local matching scorer, no local quality check, no local state machine. The core owns these; you display results.
- **Never expose the API key to the browser.**
- **Never write to the core's database directly.** You don't have credentials and you shouldn't.
- **Never display "settled on Kite" unless the settlement response actually says so.** Re-read `HANDOFF.md` §8 if in doubt.
- **Never invent endpoints.** If an endpoint isn't in `HANDOFF.md` §4 or the OpenAPI spec, it doesn't exist.

---

## Domain vocabulary

Use these exactly as the core does (`HANDOFF.md` §12). Mixing them up causes real bugs — and looks sloppy in the demo.

- **Survey** — the instrument (questions, eligibility, budget, deadline).
- **Question** — one item within a survey.
- **Response** — one respondent's complete participation.
- **Answer** — one respondent's value for one question.
- **Creator** — publishes surveys. Not "user".
- **Respondent** — answers surveys. Not "user".
- **Principal** — the human a respondent agent represents.
- **Consent record** — attested permission. Required before any response.
- **Attestation** — proof that a response was completed and settled.
- **Rail** — payment/identity/attestation backend (Kite, Stripe, ...).
- **Channel** — delivery medium (WhatsApp, Telegram, web, API).
- **Delegation** — human-to-agent authorization with policy constraints.
- **A2A / A2H / H2A** — agent-to-agent / agent-to-human / human-to-agent.

**Avoid "user" in code and UI copy.** Say "creator" or "respondent" — pick the one you actually mean.

---

## Kite hackathon notes

The integration phases live in the core repo (`docs/exec-plans/active/`, plans K1–K5). The public repo's job in each phase:

- **K1 Identity** — surface Kite DIDs (`did:kite:alice.eth`, `did:kite:alice.eth/agent/name`) in creator/respondent profiles. Wallet connect via the testnet chain (chain ID 2368, RPC `https://rpc-testnet.gokite.ai/`).
- **K2 Payment** — display the pricing quote breakdown, the settlement token address, and the settlement receipt returned by the core. Do not initiate transfers from the browser.
- **K3 Attestation** — render the `attestation_uri` from the settlement response. If it points to a real chain record, link out; if the core is still on the in-memory rail, label it as "attestation reference" without implying on-chain finality.
- **K4 Hardening** — wire error surfaces from core 4xx/5xx into meaningful UI states.
- **K5 Demo** — scripted walkthrough in `demo/`, runnable end-to-end against a local core.

**What to highlight in the demo** (from `HANDOFF.md` §13):
- Pricing quote with factor breakdown
- Survey validation rejecting bad inputs
- A2A protocol state advancing step by step
- Settlement with quality score + attestation
- Reputation evolution across interactions
- Aggregate report endpoint

**What to de-emphasize:**
- Settlement-in-memory specifics — don't show the attestation URI as if it's a live chain link when it isn't.
- WhatsApp delivery — show the tracking events, not the (stubbed) outbound message.

---

## Common mistakes to avoid

1. **Re-implementing pricing or matching in the client.** The moment you write a `computePrice()` helper, you're wrong. Call `POST /v1/pricing/quote`.
2. **Floats for money.** JavaScript's `Number` loses precision on everything interesting. Use Decimal from the edge inward.
3. **Assuming the state machine.** If the user clicks "Accept", send `ACCEPT` to `/v1/a2a/messages`. Don't assume the state; the core confirms it.
4. **Submitting a response without a consent record id.** 403 every time. Create the consent first.
5. **Using `datetime.now()` without UTC** (TS: `new Date()` sent as a local ISO string). Always send UTC ISO-8601 with `Z`.
6. **Catching and swallowing core errors.** The `detail` array is the user-facing error. Surface it.
7. **Hard-coding identifiers in demos.** Prefixes are stable (`srv_`, `prf_`, `atx_`, ...) but ids are not. Re-derive from the API each run.
8. **Mocking the core when a flow is flaky.** Fix the flake; don't hide it. The demo runs against a real core.
9. **Letting `HANDOFF.md` rot.** If you discover that the core behaves differently from what `HANDOFF.md` says, raise it. Don't silently work around it.

---

## When you are unsure

- If a change seems to need business logic on the client: stop. The core almost certainly has an endpoint. If it doesn't, that's a core-repo issue, not a public-repo workaround.
- If the API contract and the UI disagree: the API is authoritative. Change the UI, or raise a core issue.
- If the `HANDOFF.md` and the OpenAPI spec disagree: the spec is authoritative. Raise the discrepancy so `HANDOFF.md` can be fixed.
- If a Kite / wallet flow isn't clear: ask before integrating. Real wallets and testnets are hard to unwind from.
- If you're about to write more than 400 lines of diff: split the PR.

---

## Updating this file

This file is part of the codebase, not external documentation. Treat changes to it the same as changes to code: PRs, reviews, conventional commits.

If you make the same correction to an agent's output more than twice, add a rule here. Keep the file under 400 lines. If it grows past that, split sections into nested `AGENTS.md` files in the relevant subdirectories.
