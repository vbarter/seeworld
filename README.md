# seeworld

A 1:1 reproduction of [Dilum Sanjaya's "Timed Cards Opening" CodePen](https://codepen.io/dilums/pen/NWodZMd) — a GSAP-driven travel destinations showcase — built with Next.js 16 and deployed on Cloudflare Workers via [`@opennextjs/cloudflare`](https://github.com/opennextjs/opennextjs-cloudflare).

Bootstrapped from the [`fullstack-next-cloudflare`](https://github.com/ifindev/fullstack-next-cloudflare) scaffold. D1 + R2 bindings are wired up but unused in Stage 1 — the page reads from a hardcoded `destinations.seed.ts`. They're there for Stage 2 (move metadata to D1, image bytes to R2).

## Stack

- Next.js 16 (App Router) + React 19
- Tailwind CSS 4
- GSAP 3 (client-side animation)
- Drizzle ORM + Cloudflare D1
- Cloudflare R2 (image storage, Stage 2)
- Wrangler + `@opennextjs/cloudflare` for deploy

## First-time setup

```bash
# 1. Install
pnpm install

# 2. Cloudflare resources (one-time)
wrangler login
wrangler d1 create seeworld          # → copy database_id into wrangler.jsonc
wrangler r2 bucket create seeworld-images

# 3. Generate Cloudflare types after editing wrangler.jsonc
pnpm cf-typegen

# 4. Local DB schema (Stage 2 — Stage 1 doesn't query D1, but wiring is ready)
pnpm db:generate
pnpm db:migrate:local
```

Fill `.dev.vars` with `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_TOKEN`, `CLOUDFLARE_DATABASE_ID`, and `CLOUDFLARE_R2_URL` (only required for Drizzle Studio + future Stage 2 work).

## Develop

```bash
pnpm dev                # http://localhost:3000 — Next.js HMR
# or for Workers runtime parity:
pnpm preview:cf         # build via OpenNext + run on Wrangler
```

## Deploy

```bash
pnpm deploy:cf
# → https://seeworld.<your-account>.workers.dev
```

## Stage roadmap

- **Stage 1 (current)** — pure static replication; 6 destinations hardcoded in `src/modules/destinations/data/destinations.seed.ts`
- **Stage 2** — destinations metadata in D1 (`destinations` table), image bytes in R2; `getDestinations()` server action replaces seed import
- **Stage 3 (optional)** — admin UI for editing destinations (would re-introduce Better Auth)

## File map

```
src/
  app/
    page.tsx                                  # RSC, passes seed → TimedCards
    layout.tsx                                # html/body, fonts, metadata
    globals.css                               # Tailwind + ported pen CSS
  modules/destinations/
    components/timed-cards.tsx                # "use client" — GSAP timeline
    data/destinations.seed.ts                 # 6 hardcoded destinations
    models/destination.model.ts               # Destination type
  db/
    index.ts                                  # getDb() — drizzle on D1 binding
    schema.ts                                 # destinations table
  lib/
    r2.ts utils.ts api-error.ts               # scaffold helpers
  components/ui/
    button.tsx card.tsx                       # shadcn primitives
```

## Image credits

All destination photos are from [Unsplash](https://unsplash.com/?utm_source=seeworld&utm_medium=referral) and used under the [Unsplash License](https://unsplash.com/license).

| Destination | Photographer | Photo |
|---|---|---|
| Saint Antönien — Switzerland Alps | [Ilia Bronskiy](https://unsplash.com/@ilia_bronskiy?utm_source=seeworld&utm_medium=referral) | https://unsplash.com/photos/D3gEaYaA04E |
| Mt. Fuji — Japan Alps | [Dana Andreea Gheorghe](https://unsplash.com/@dana_andreea?utm_source=seeworld&utm_medium=referral) | https://unsplash.com/photos/cE5zULUpZUQ |
| Marrakech → Merzouga — Sahara, Morocco | [John Moeses Bauan](https://unsplash.com/@johnmoesesbauan?utm_source=seeworld&utm_medium=referral) | https://unsplash.com/photos/lB7qKXRHp2g |
| Yosemite — Sierra Nevada, USA | [Christopher Stites](https://unsplash.com/@chrisstites?utm_source=seeworld&utm_medium=referral) | https://unsplash.com/photos/Jlnkd6ZTp98 |
| Los Lances Beach — Tarifa, Spain | [Lena Langmeyer](https://unsplash.com/@lenalmeyer?utm_source=seeworld&utm_medium=referral) | https://unsplash.com/photos/Ybc8tpl2wWI |
| Göreme Valley — Cappadocia, Turkey | [John Cameron](https://unsplash.com/@john_cameron?utm_source=seeworld&utm_medium=referral) | https://unsplash.com/photos/Eiy_ZOCKWc0 |

## License

MIT — original scaffold © Muhammad Arifin
