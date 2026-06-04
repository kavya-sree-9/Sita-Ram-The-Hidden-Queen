# Sita Ram - The Hidden Queen

A multiplayer social deduction game inspired by the Ramayana epic. Players join rooms, receive secret roles (Team Rama or Team Lanka), and race to find or protect the hidden Sita using chat, clues, and investigations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/sita-ram run dev` — run the frontend (auto-port)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind (dark Ramayana gaming theme, Poppins/Inter fonts)
- API: Express 5 + Socket.IO (real-time game events)
- Storage: JSON file storage (in `artifacts/api-server/data/`)
- Auth: JWT (stored as `siitaram_token` in localStorage) + Google OAuth
- Validation: Zod (`zod/v4`)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/sita-ram/src/` — React frontend (pages, hooks, components)
- `artifacts/sita-ram/src/hooks/use-auth.tsx` — AuthContext (JWT + user session)
- `artifacts/sita-ram/src/hooks/use-socket.tsx` — SocketContext (Socket.IO client)
- `artifacts/api-server/src/routes/` — REST API routes (auth, rooms, matches, profile)
- `artifacts/api-server/src/sockets/` — Socket.IO event handlers + match engine
- `artifacts/api-server/src/lib/store.ts` — JSON file storage layer
- `artifacts/api-server/src/lib/roles.ts` — Role assignment, shuffling, abilities
- `artifacts/api-server/data/` — JSON data files (users, rooms, matches, etc.)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/api-client-react/src/generated/` — Generated React Query hooks

## Architecture decisions

- JSON file storage chosen over PostgreSQL/MySQL per user request (MySQL not available on Replit)
- Socket.IO mounted at path `/api/socket.io` for proxy compatibility
- JWT secret reads from `SESSION_SECRET` env var (falls back to hardcoded dev secret)
- Google OAuth: set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `APP_URL` env vars to enable
- Role assignment is fully server-side and shuffled — no client influence possible
- Match timer runs server-side via `setInterval`, emitting `timerUpdate` every second
- Divine Arrow fires automatically at 60% match time, destroying a random fake clue

## Product

- **Splash** → **Login/Register** (email + Google) → **Home** → **Create/Join Room** → **Lobby** → **Role Reveal** → **Game** (chat, clues, powers) → **Result/Reveal**
- 11 roles across two teams: Rama team (Rama, Hanuman, Lakshmana, Scout, Warrior) and Lanka team (Ravana, Sita, Maricha, Indrajit, ShapeShifter, DemonGuard)
- Room sizes: 6, 10, 20, 40, 50 players
- 10-minute matches with 3 guesses for Team Rama to find Sita

## User preferences

- Use MySQL if possible; JSON file storage as fallback (current)
- App name: Sita Ram - The Hidden Queen
- High visual quality: dark cinematic gaming theme, gold + blue + red accents
- Responsive for mobile (320px), tablet (768px), desktop (1440px+)
- Google OAuth login required

## Gotchas

- After changing backend routes, run `pnpm --filter @workspace/api-server run build` then restart the workflow
- After OpenAPI spec changes, always re-run codegen before touching frontend code
- `SESSION_SECRET` env var is used for JWT signing — already set in secrets
- Google OAuth requires `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` + `APP_URL` environment variables

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Socket.IO server path: `/api/socket.io` (configured in artifact.toml proxy paths)
