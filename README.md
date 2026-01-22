# Temporal Workflow Agent (Take‑Home)

This workspace contains two repos:

- `backend/` — Temporal worker + API server (Node.js + TypeScript)
- `frontend/` — Next.js App Router UI

## High‑Level Architecture

1. **Frontend** submits a task to the backend.
2. **Backend API** starts a Temporal workflow and returns `workflowId/runId`.
3. **Temporal Workflow** orchestrates tool activities (deterministic).
4. **Activities** perform side effects (real/mocked tool calls).
5. **Frontend** receives status/results via SSE and renders the structured output.

## Why Workflows vs Activities

- **Workflow** decides *what to do* and *in what order*. It contains no side effects.
- **Activities** do the actual work: fetching data, summarizing, translating, etc.
- This separation keeps workflow code deterministic and replay‑safe.

## Determinism Notes

- No `Date.now()`, `Math.random()`, or network calls inside the workflow.
- All non‑determinism lives in activities.

## Retry & Timeout Strategy

- Activities are configured with explicit `startToCloseTimeout` and retry policies.
- Failures inside activities are retried automatically by Temporal.

## What’s Implemented

**Workflow:** `agentWorkflow`
- Calls at least 3 activities based on the task intent.

**Activities (tools):**
- `interpretTask` (parsing)
- `fetchSalesData` (real public API with mock fallback)
- `fetchSupportTickets` (mock)
- `summarizeData`
- `translateText`

## Running Locally

### 1) Start Temporal

If you have the Temporal CLI:

```bash
temporal server start-dev
```

(Any local Temporal service on `localhost:7233` works.)

### 2) Backend

```bash
cd backend
cp .env.example .env
pnpm install
pnpm run dev:worker
```

In another terminal:

```bash
cd backend
pnpm run dev:server
```

### 3) Frontend

```bash
cd frontend
cp .env.example .env
pnpm install
pnpm run dev
```

Open `http://localhost:3000` and submit a task (UI listens to SSE for live status).

## Edge Cases Covered

- Empty task is rejected.
- Unknown tasks return a helpful, structured response instead of failing.
- Tool failures trigger retries (Temporal handles backoff).
- Workflow still completes even if optional tools are skipped.

## If This Were Production

- Replace mock tools with real integrations and add strong validation.
- Add auth/tenanting, persistent storage, rate‑limiting, and observability.
- Use durable queues + caching and more granular activity timeouts.
- Add query handlers or signals for live status streaming.

## Repo Notes

- Backend worker + API live in `backend/src`.
- Frontend UI + server actions live in `frontend/app`.
