# Elasticsearch Security Intelligence

A full-stack cybersecurity operations dashboard for SOC analysts — visualizes security events, threat detections, IP investigations, and incident timelines using realistic mock data.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/dashboard run dev` — run the React frontend (port 23183)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- No database required — all data is generated in-memory mock security events

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Wouter routing, Recharts for data viz, shadcn/ui, Tailwind CSS
- API: Express 5, no DB (mock data in `artifacts/api-server/src/lib/mockData.ts`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas
- `artifacts/api-server/src/lib/mockData.ts` — mock security event generator (5000 events)
- `artifacts/api-server/src/routes/security/` — all security API route handlers
- `artifacts/dashboard/src/` — React frontend pages and components

## Architecture decisions

- **No real Elasticsearch** — app uses deterministically seeded mock data (5000 events, 30% attack traffic from known bad IPs). Data is cached in memory on first request.
- **Orval codegen config** — zod client uses `mode: "single"` with absolute target path to avoid barrel index conflicts; api-client-react uses `mode: "split"` with workspace.
- **lib/api-zod/src/index.ts** — only exports from `./generated/api` (not `./generated/types` which no longer exists). Do NOT add back `./generated/types` or `./generated/api.schemas` exports.
- **Mock data is deterministic** — uses a seeded RNG so event counts are stable across restarts; cached in module scope.

## Product

- **Dashboard** (`/`) — KPI cards, events-over-time area chart, severity distribution, top attackers table, recent alerts feed
- **Log Search** (`/logs`) — full-text search with severity/time range filters, paginated results
- **IP Investigation** (`/investigate`) — threat score gauge (0-100), risk breakdown, port analysis, activity timeline
- **Threat Hunting** (`/threats`) — brute force, port scan, data exfiltration, lateral movement detections
- **Incident Timeline** (`/timeline`) — chronological event reconstruction around a specific time window

## Gotchas

- After any change to `lib/api-spec/openapi.yaml`, run codegen before building
- `lib/api-zod/src/index.ts` must only contain `export * from "./generated/api"` — orval does NOT regenerate this file (absolute target path), so it's manually managed
- The mock data cache is per-process; restart the API to regenerate events with the current timestamp

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
