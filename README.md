# Annotation Activity Console

A real-time annotation task monitoring dashboard built with Next.js, Redux Toolkit, and TypeScript.

## Quick Start

### 1. Start the Mock Server

```bash
cd mock-server
npm install
npm run mock
```

The mock server runs on `http://localhost:4000` (REST + WebSocket on `ws://localhost:4000/ws`).

### 2. Start the App

```bash
# From the project root
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### 3. Run Tests

```bash
npm test
```

## Architecture Overview

```
src/
├── types/           # TypeScript types (raw API + clean domain)
├── lib/             # Normalization, IndexedDB cache
├── store/           # Redux Toolkit (slice, selectors, provider)
├── hooks/           # WebSocket feed, streamed summary
├── components/      # UI components (TaskList, TaskDetail, Filters, etc.)
├── buggy/           # Fixed TaskTicker.tsx (Part 2)
└── app/             # Next.js App Router (layout, page)
```

### Data Flow

1. **Startup**: Load cached tasks from IndexedDB → show immediately → fetch fresh from REST API → update
2. **Real-time**: WebSocket hook dispatches `task.updated`, `task.assigned`, `annotation.created` events to Redux
3. **Summaries**: SSE streaming with incremental markdown rendering, sanitized via `rehype-sanitize`

### Key Files

| File | Purpose |
|------|---------|
| `src/types/task.ts` | Clean domain types (discriminated union, enums) |
| `src/lib/normalize.ts` | Raw API → clean model transformation |
| `src/store/tasksSlice.ts` | Redux state (entity adapter + thunks) |
| `src/store/selectors.ts` | Memoized derived views |
| `src/hooks/useTaskFeed.ts` | WebSocket subscription + reconnect |
| `src/hooks/useStreamedSummary.ts` | SSE streaming + AbortController |
| `src/components/StreamedSummary.tsx` | Sanitized markdown rendering |
| `src/lib/indexedDbCache.ts` | IndexedDB via localforage |
| `src/buggy/TaskTicker.tsx` | Fixed version (8 bugs identified) |
| `DECISIONS.md` | Design decisions and tradeoffs |

## Notes

- **TypeScript strict mode** is on (`strict: true` in tsconfig.json). No `any` usage.
- **Security**: Streamed markdown is sanitized via `rehype-sanitize` (AST-level). `<script>` tags and event handlers are stripped before DOM rendering. See DECISIONS.md for the full explanation.
- **IndexedDB caching**: On reload, cached data shows immediately with a "Cached" indicator, then revalidates from the server.
- **WebSocket reconnection**: Exponential backoff (1s → 30s cap) with visual connection status indicator.
