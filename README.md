# TARS Web

TARS (Traffic Administration and Regulation System) is a traffic operations app with separate workspaces for system administrators, area managers, police officers, and vehicle owners. Staff manage violation types and fines, jurisdiction assignments, enforcement records, and appeals. Owners can review vehicles and challans, start payments, submit appeals, and read notifications.

This repository is the Next.js frontend. It requires the separate [TARS API](https://github.com/Rajdeep1745/tars-backend) and PostgreSQL; there is no in-browser data fallback.

## Run locally

You need Node.js 20 or newer, npm, PostgreSQL with `pgcrypto` available, and Git. Clone both repositories into the same parent directory:

```bash
git clone https://github.com/Rajdeep1745/tars-backend.git
git clone https://github.com/Rajdeep1745/tars-frontend.git
```

1. Create a PostgreSQL database named `tars`. Connect pgAdmin Query Tool to that database and run `tars-backend/db/pgadmin-setup.sql`. It creates the current schema and all development demo data, including the default officer's area assignment and the owner account. No migrations or separate seeds are needed for a fresh database. You can also use `createdb` and `psql` as shown in the [backend README](https://github.com/Rajdeep1745/tars-backend#database-setup).
2. In `tars-backend`, copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in Bash). Set `DATABASE_URL` to your local PostgreSQL connection string and replace the development `SESSION_SECRET` and `PAYMENT_SIMULATOR_SECRET` placeholders. Keep `WEB_ORIGIN=http://localhost:3000` if using the default frontend port. Run:

   ```bash
   npm ci
   npm run dev
   ```

   The API should respond at `http://localhost:4000/api/health`.

3. In `tars-frontend`, copy `.env.example` to `.env.local` (`Copy-Item .env.example .env.local` in PowerShell or `cp .env.example .env.local` in Bash). Its default `NEXT_PUBLIC_API_URL=http://localhost:4000/api` matches the API above. Run in a second terminal:

   ```bash
   npm ci
   npm run dev
   ```

Open `http://localhost:3000`. If you change either port, update `WEB_ORIGIN` and `NEXT_PUBLIC_API_URL` to match, then restart the affected server.

## Try the app

The landing page links to staff and owner sign-in. The database setup provides development staff accounts for the administrator, manager, and officer portals, plus the default owner account; see the [API README](https://github.com/Rajdeep1745/tars-backend#demo-sign-in) for their details. In development, the owner verification code is shown on the sign-in screen; no SMS provider is connected.

## Checks

```bash
npm run typecheck
npm run build
npm run format:check
```

Run the production build after stopping `next dev`, because both commands use `.next` by default. The backend test suite runs with `npm test` in `tars-backend`.
