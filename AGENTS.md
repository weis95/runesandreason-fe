<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project conventions

- Code lives in `src/` (`@/*` → `src/*`): routes in `src/app`, reusable UI in `src/components`, plumbing in `src/lib`.
- GraphQL: write operations with `graphql()` from `@/lib/graphql/generated`, then run `pnpm codegen`. Never edit generated files.
- Tests: Vitest + Testing Library, colocated `*.test.tsx`; mock GraphQL with `MockedProvider`.
- Before finishing: `pnpm check` must pass.
