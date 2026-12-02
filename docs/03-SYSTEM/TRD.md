---
doc: trd
status: filled
last_updated: 2026-12-02
---

# TRD: technical requirements

Architecture lives in SYSTEM-ARCHITECTURE.md and names in CANON.md. This file covers versions, environments and non-functional targets.

## 1. Versions (pin exact for @qorechain; caret elsewhere)
- **Runtime and tooling:** Node 22.23, pnpm 10.28.2, TypeScript 5.x, forge 1.8.3 (`~/.foundry/bin`), solc 0.8.24.
- **Web:** next 16.4.6, react 19.3.0, tailwindcss 4, @base-ui/react ^1.9, shadcn ^4.23, motion ^14.14, next-themes ^0.4.6, sonner ^2, @number-flow/react ^0.6, cobe ^0.6, lucide-react ^1.84, zod ^4.6.
- **Data and API:** drizzle-orm (latest), drizzle-kit, @neondatabase/serverless, @upstash/redis, @upstash/ratelimit, jose, viem ^2, zod-openapi.
- **Tests:** vitest, @playwright/test, @axe-core/playwright.
- **@qorechain kits:** see INTEGRATIONS (exact pins).

## 2. Environments
| Env | Web | DB | Chain |
|---|---|---|---|
| local | `pnpm dev` (apps/web :3000) | Neon `main` branch (or a `dev` branch via `neonctl branches create --name dev`) | testnet (IPv4 `NODE_OPTIONS`) |
| CI | build only | none (fixtures) | none, except `verify-live` |
| prod | Vercel `qorescope` (iad1) | Neon `main` | testnet |

## 3. Non-functional requirements
| NFR | Target |
|---|---|
| Availability | pages served from cache even if Neon or the chain is down (stale-while-revalidate) |
| Freshness | ≤ 10 min typical, banner after 30 min |
| Scale | 10k page views/hour without extra chain calls; live verify ≤ 20/min/IP |
| Performance | SYSTEM-ARCHITECTURE §10 |
| Security | THREAT-MODEL; no secret in the client bundle (CI check) |
| Accessibility | WCAG AA, axe 0 serious issues |
| Cost | $0: Vercel Hobby, Neon free, Upstash free, GitHub Actions on a public repo; chain gas from the 100 QOR budget |

## 4. Code style
- **Strict TypeScript.** No `any` except at parse boundaries, which are immediately zod-parsed.
- **Server Components by default.** `"use client"` only for interactivity (hero, verify, composer, theme, connect).
- **Data access:** all SQL lives in `packages/db/src/queries`. Route handlers are thin: parse → limit → query → respond.
- **Naming:** files are kebab-case for libs and PascalCase for components. Names come from CANON.
- **Commits:** feature-sized, imperative, ending with the `Co-Authored-By` trailer; push to `main`.
