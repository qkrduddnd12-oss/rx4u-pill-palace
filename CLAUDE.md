# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start dev server (Vite + TanStack Start)
npm run build      # Production build (Cloudflare Worker output)
npm run build:dev  # Development build
npm run preview    # Preview production build locally
npm run lint       # ESLint check
npm run format     # Prettier format all files
```

There is no test suite. TypeScript checking is done at build time (noEmit via tsc).

## Architecture

**RX4U** is a Korean pill identification web app. Users upload a pill photo and the AI returns detailed drug information (name, ingredients, DUR safety, doping status, etc.). There is also a manual filter-search against a static local database.

**Stack:** TanStack Start (SSR) + TanStack Router + React Query, Vite, Tailwind CSS v4, shadcn/ui (Radix primitives), deployed to **Cloudflare Workers**.

### Routing (file-based, TanStack Router)

- `src/routes/__root.tsx` — Root layout: wraps everything in `QueryClientProvider`, mounts `<Toaster>`, defines 404/error pages.
- `src/routes/index.tsx` — Home page (`/`): pill image upload UI + AI analysis + manual filter search against `PILL_DB`.
- `src/routes/favorites.tsx` — Favorites page (`/favorites`): favorites stored in `localStorage`.
- `src/routes/api/recognize.ts` — POST server handler (`/api/recognize`): accepts a base64 image, calls the Lovable AI gateway (Gemini 2.5 Flash), returns structured JSON.
- `src/routeTree.gen.ts` — **Auto-generated** by the TanStack Router Vite plugin. Never edit this file manually.

### Data & State

- `src/lib/pill-data.ts` — Static `PILL_DB` array (12 pills), `COLOR_SWATCH` map, and localStorage helpers (`getFavorites` / `saveFavorites`). Favorites are keyed by pill name.
- `src/router.tsx` — Creates the TanStack Router instance with a shared `QueryClient` injected via router context.

### AI Integration

- `src/lib/ai-gateway.ts` — Creates an OpenAI-compatible provider pointing to `https://ai.gateway.lovable.dev/v1` with a `Lovable-API-Key` header.
- The `/api/recognize` route uses Vercel AI SDK (`generateText`) with the model `google/gemini-2.5-flash`. The system prompt instructs it to return pure JSON in a specific `PillAnalysisResult` shape.
- **Required env var:** `LOVABLE_API_KEY` — must be set in the Cloudflare Worker environment (or `.env` for local dev).

### Server Entry (Cloudflare Worker)

- `src/server.ts` — Cloudflare Worker entry point. Wraps TanStack Start's server entry and catches catastrophic h3 SSR errors (which surface as `{"unhandled":true,"message":"HTTPError"}` bodies) to return a branded error HTML page instead.
- `src/start.ts` — Creates the TanStack Start instance with a global error middleware.
- `wrangler.jsonc` — Points to `src/server.ts` as the Worker main.

### Vite Config Warning

`vite.config.ts` uses `@lovable.dev/vite-tanstack-config`, which already bundles: `tanstackStart`, `viteReact`, `tailwindcss`, `tsConfigPaths`, `cloudflare` (build), `componentTagger` (dev), and others. **Do not add any of these plugins manually** — doing so will break the build.

### Path Alias

`@/` maps to `src/` (configured in both `tsconfig.json` and included automatically by the Lovable Vite config).

### API Server Routes Pattern

Files under `src/routes/api/` that define server handlers must include `import "@tanstack/react-start";` at the top of the file (see `recognize.ts`).
