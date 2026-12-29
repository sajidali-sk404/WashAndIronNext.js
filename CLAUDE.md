# Web: Next.js

@AGENTS.md

Public website, staff dashboard and laundry floor screen in one Next.js app. Read the root `CLAUDE.md` for business rules.

Next.js 16 or later, App Router, strict TypeScript, Tailwind CSS, pnpm. Before using a Next.js API, read its guide in `node_modules/next/dist/docs/`.

## Commands

```bash
pnpm dev
pnpm lint
pnpm typecheck
pnpm test           # Vitest
pnpm build
pnpm start
pnpm test:e2e       # Playwright in Chrome. Needs the local backend and a fresh build
```

Before finishing: lint, typecheck, test and build all pass. Then run `test:e2e`: it creates orders in the local database, uses port 3100, and needs the backend started with `PLACES_PROVIDER=fake`.

## Structure

```
proxy.ts                   language redirect and session refresh only
app/[lang]/layout.tsx      sets <html lang dir>
app/[lang]/(site)/         home, prices, order, track, account, legal
app/[lang]/(dashboard)/    orders, dispatch, customers, reports, settings
app/[lang]/(floor)/        receiving, checking and cleaning stages on a tablet
features/<name>/           components, queries.ts, actions.ts
components/ui/             shared design components
dictionaries/{ar,en}.json
lib/supabase/              client.ts, server.ts, proxy.ts, database.types.ts (generated)
```

## Next.js rules

- The file is `proxy.ts` with an exported `proxy` function. Do not create `middleware.ts`.
- The proxy is not the security check. Check the session and role again in every dashboard layout, query and Server Action. Row Level Security is the final guard.
- `params`, `searchParams`, `cookies()` and `headers()` are async.
- Server Components by default. Add `"use client"` only to the small part that needs interaction.
- Treat every Server Action as a public endpoint: validate with Zod, check the role, then call the database.
- Never cache personal data between users. Only public catalogue and price data may use shared caching. Refresh it when the owner publishes changes.

## Supabase rules

- `@supabase/ssr` with `createBrowserClient` and `createServerClient`. Create a new server client for each request.
- Environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Do not use the legacy `anon` key.
- On the server use `auth.getClaims()`. Never trust `auth.getSession()` there, because the cookie can be forged. Use `auth.getUser()` when a fresh user record is required.
- Request and check sign-in codes from the browser, not a Server Action: Auth limits them by network address, and a Server Action would share the server's address between all visitors.
- Before `channel.subscribe()`, wait for `realtime.setAuth()`. Otherwise the channel joins as a guest and receives nothing. Use `LiveRefresh`.
- In the proxy, return the Supabase response with its cookies and cache headers intact, or users get signed out at random.
- The secret key never appears in this app. Privileged work belongs in database functions or Edge Functions.
- Change order state only through the RPCs in `supabase/`. No direct `update` on orders, items or payments.
- `database.types.ts` is generated. Do not edit it.

## Guest basket and access

- Home, prices and the basket work without a session. Keep the basket in `localStorage` as item type IDs, quantities and service only: no prices or personal data.
- Sign-in opens from **Book order** and returns to the basket. Allow only internal return paths.
- Staff pages live in `(dashboard)` and `(floor)`. Read the role on the server through one helper, `lib/auth/require-role.ts`. Hide links a role cannot use, and still refuse the page and the action.
- A signed-in customer who opens a staff page gets the no-permission screen.

## Language and layout

- `ar` is the default, with paths `/ar` and `/en`. Validate the language and return `notFound()` for others.
- Dictionaries load on the server. Pass client components only the strings they need.
- Use logical classes: `ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`. Not `ml-`, `mr-`, `left-`, `right-`, `text-left`.
- Flip directional icons in Arabic. Wrap phone numbers and codes in `<bdi dir="ltr">`.
- Format money and dates through `lib/format.ts`, never inline.

## UI

- Brand colours and fonts are theme tokens. No raw hex values in components.
- Every screen handles loading, empty, error and no-permission states.
- Keep the public site usable at 360 px wide. Floor screens must work with a barcode scanner, which types like a keyboard, and without a mouse.
- Real buttons and labels, visible focus, 4.5:1 text contrast.
- Pickup photos use short-lived signed links. Do not send them through a shared image cache.

## Map and Google

- `features/map/` holds the Leaflet picker. Load it with `ssr: false`. `NEXT_PUBLIC_MAP_TILES` changes the picture server; keep the OpenStreetMap credit visible.
- `GOOGLE_SIGN_IN=true` shows Continue with Google. It returns to `/auth/callback`, then to `?resume=1` so the booking continues.
- Business pages are `/business` and `/business/order`. They reuse `OrderFlow` with `kind="business"`.

## Settings screen

Owner only. Editing prices creates a draft, and publishing creates a new price list. Show who changed it and when. Image uploads accept JPG, PNG and WebP up to 5 MB. Hide items instead of deleting them.

## Online payment

Offered only when `PAYMENT_TEST_MODE=true`, which works only with the fake provider. Connecting Moyasar needs an account; change `lib/payments.ts` and `PayNow`.

## Tests

Cover at least: a guest basket survives sign-in and a page reload, each role is blocked from what it must not see, booking works in both languages, a price change leaves existing orders unchanged, and a non-owner cannot publish prices.

## Cloudflare

- The client wants the website on Cloudflare Workers, built with OpenNext (`wrangler.jsonc`, `open-next.config.ts`). The backend stays on Supabase. vinext was tried on 2026-12-29 and dropped clicks in the browser tests.
- `pnpm cf:build`, then `pnpm cf:preview`. The build fails on Windows without symlink permission: use Cloudflare's builder or a Linux container.
- Test it with `E2E_CLOUDFLARE=1 pnpm test:e2e` after a Cloudflare build.
- OpenNext support for `proxy.ts` is experimental. Rerun those tests after upgrading Next.js or OpenNext.
- OpenNext copies every value in `web/.env*` into a build made on this computer, so keep secrets out of those files.
- Cloudflare dashboard: root directory `web`, build command `pnpm run cf:build`, deploy command `pnpm run cf:deploy`. The `NEXT_PUBLIC_*` values are build variables.
- No shared page cache: pages are personal.
