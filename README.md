# PredictX

Prediction markets as a **Telegram Mini-App** – with a local "demo mode" that lets judges experience the full loop (browse markets → place trades → see P&L + referral volume) without deploying contracts or wiring a real bot.

---

## 🚀 What you can demo in 5 minutes

- **Mini-App UX** (browser + Telegram WebApp ready)
- **Golden path**: open seeded markets → place YES/NO trades → see live portfolio P&L → close positions
- **Referral growth loop**: portfolio shows **referral volume + rewards (stub)** based on your activity
- **On-chain ready**: viem clients + router wiring, but the local demo runs in **stubbed mode** so it never blocks on RPC

> For hackathon judging, you only need Docker, pnpm, and a browser. No BNB node, no Telegram bot setup.

---

## 🧪 Demo Mode: Local Setup

From a fresh clone, you can get to a working demo in a few commands.

### 1. Clone & install

```bash
git clone https://github.com/your-username/predictx.git
cd predictx
pnpm install
```

### 2. Start Postgres + Redis

```bash
docker compose up -d
```

The project uses a Dockerized Postgres (port `5532`) and Redis (port `6379`) configured in `docker-compose.yml` and `.env`.

### 3. Run migrations and seed demo markets

```bash
pnpm db:migrate
pnpm db:seed
```

This creates the core tables (`User`, `Market`, `Position`, `Resolution`) and seeds a few example markets.

### 4. Start the API (Fastify)

```bash
pnpm api:dev
```

This runs `apps/api/src/index.ts` with:

- Prisma + Postgres
- Redis + BullMQ workers
- REST routes: `/markets`, `/trade`, `/positions`, `/oracle/*`
- **Dev login** route: `POST /auth/dev-login` (issues a JWT for a fixed demo user)
- WebSocket server at `/ws` (optional for the demo; UI gracefully handles failures)

### 5. Start the Mini-App frontend

In a second terminal:

```bash
pnpm --filter @predictx/miniapp dev
```

Then open:

- Mini-App: http://localhost:5173
- API docs / health: http://localhost:8080

The mini-app detects that it's running **outside Telegram** and automatically calls `/auth/dev-login` to get a JWT, so you can trade from a normal browser.

---

## 🧭 Golden Path (Judge Runbook)

Once both servers are running:

1. **Home / Markets list**
   - Visit http://localhost:5173
   - See seeded markets with titles like "Will an ETH ETF be approved…".

2. **Place a trade**
   - Click into a market.
   - Enter a stake and choose **YES** or **NO**.
   - Click **Place Trade**.
   - You should see a success toast and the trade will be recorded via the `/trade` API.

3. **View Portfolio**
   - From the top nav, open **Portfolio**.
   - See:
     - **Total Value**, **24h P&L**, **24h %**, and **Positions**.
     - **Open Positions** cards showing size, entry, mark, P&L, and dates.
     - A **Referral Volume (stub)** strip with referral volume and rewards in USDC.

4. **Close a position**
   - In Portfolio → Open Positions, click **Close** on a position.
   - The app calls the `/close-position` route, updates the DB, and moves the position to **Trade History** with final P&L.

All of this works in **demo mode** without any on-chain RPC or Telegram wiring.

---

## 🧱 Architecture Overview

**Monorepo (pnpm workspaces)**

```text
predictx/
├── apps/
│   ├── api/              # Fastify API server (Prisma, Redis, BullMQ, WS)
│   ├── bot/              # Telegram bot (optional for local demo)
│   └── miniapp/          # Telegram Mini-App / web client (React + Vite)
├── packages/
│   ├── contracts/        # Smart contracts (Foundry)
│   └── shared/           # Shared types and utilities
└── services/
    └── oracle/           # Oracle worker for market resolution
```

**Key flows in the demo:**

- **Auth**
  - In Telegram: verify `initData` signature, create/find `User`, issue JWT.
  - In browser/demo: call `/auth/dev-login` → fixed demo user → JWT stored in `localStorage`.

- **Markets**
  - `/markets` returns seeded markets with resolution metadata.
  - Mini-app `Home` screen lists them and links to details.

- **Trading**
  - `/trade` takes `marketId`, `side`, and `amount`.
  - In production, it can call an on-chain router via `viem`.
  - In **demo mode**, if router/wallet config is missing, the route falls back to a **stubbed transaction hash** and just records the position.

- **Portfolio**
  - `/positions` returns positions for the authenticated user.
  - Mini-app `Portfolio` computes aggregate stats and displays cards.
  - Pricing and P&L are **locally simulated** to keep the demo self-contained.

- **Oracle / Resolution**
  - BullMQ workers (Redis) and `services/oracle` are wired for periodic resolution jobs.
  - For the hackathon demo, positions stay open unless closed via the UI.

---

## 📈 Growth Loop (Referral Stub)

PredictX is designed for **Telegram-native virality**:

- Users share markets with friends directly in Telegram chats.
- The bot & mini-app attribute referrals and track **referral volume** and **rewards**.
- In the demo, the `Portfolio` screen shows a **Referral Volume (stub)** section that derives a synthetic volume and rewards figure from your current positions to make the loop tangible even without live referrals.

This matches how the production bot would surface real referral volume over time.

---

## 🛠️ Tech Stack

- **Frontend**: React, TypeScript, Vite, Telegram WebApp SDK (ready), custom UI kit
- **Backend**: Fastify (TypeScript), Prisma, PostgreSQL, Redis, BullMQ, ws
- **Blockchain**: Solidity (Foundry), viem; router integration behind a feature flag / stub for local demo
- **Infra**: Docker, pnpm workspaces, Turborepo

---

## 🔧 Optional: Telegram Bot Setup

> Not required for the local judge demo, but included for completeness.

1. Create a new bot using [@BotFather](https://t.me/botfather).
2. Set the bot token in `.env` (`TELEGRAM_BOT_TOKEN=...`).
3. Set the webhook URL (use ngrok or similar for local development):

   ```bash
   https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=<YOUR_WEBHOOK_URL>
   ```

Once configured, the bot can deep-link users into the mini-app and attach referral codes.

---

## 🔧 Optional: Smart Contracts

> On-chain deployment is **not needed** to evaluate the UX; the API falls back to stubbed trades if router config is missing.

1. Install Foundry:

   ```bash
   curl -L https://foundry.paradigm.xyz | bash
   foundryup
   ```

2. Deploy contracts to BNB Testnet (Chapel):

   ```bash
   cd packages/contracts
   pnpm install
   pnpm build
   pnpm deploy:testnet
   ```

Then set the router address and RPC URL in `.env` so the API can route real trades.

---

## 📦 Useful Scripts

- `pnpm api:dev` – Run Fastify API in dev mode
- `pnpm --filter @predictx/miniapp dev` – Run mini-app frontend
- `pnpm db:migrate` – Run database migrations
- `pnpm db:seed` – Seed demo markets
- `pnpm db:studio` – Open Prisma Studio
- `pnpm dev` – Run the monorepo dev pipeline via Turborepo (optional)

---

## 📄 License

MIT
