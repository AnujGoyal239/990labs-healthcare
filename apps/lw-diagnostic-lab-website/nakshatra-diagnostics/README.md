# Nakshatra Diagnostics

A demo website for a diagnostic lab in Nagpur. Its home page opens with the price list.
This folder is a complete website. It has its own pages, data and deployment. Only general code, such as colours and staff login, comes from `packages/core`.

Run these from the repository's main folder.

| Command | What it does |
|---|---|
| `npm run dev:lw-nakshatra` | Starts the website at http://localhost:3103 |
| `npm run build:lw-nakshatra` then `npm run start:lw-nakshatra` | Runs the faster production version on this computer |
| `npm run seed:lw-nakshatra` | Resets the demo data and prints the admin login. **Stop the website first**, because the local database allows one program at a time |
| `npm run test:lw-nakshatra` | Runs rule and database tests |
| `npm run typecheck:lw-nakshatra` | Checks types |

Browser tests: build first, then run `npm run test:e2e` in this folder. They use a separate temporary database.

- **Admin:** http://localhost:3103/admin. Today's work, bookings, schedule, patients, prices, insights and staff logins.
- **Sample report:** http://localhost:3103/reports. The page shows the demo booking ID and access code.
- **Rebrand:** change only `sites/brand.ts`: name, colours, font, home page layout, city, areas, phone, hours and prices.

The name is a placeholder. Check that no real business uses it before sharing the demo.

## Deploy on Vercel

1. Import the repository as a new project and set **Root Directory** to `apps/lw-diagnostic-lab-website/nakshatra-diagnostics`.
2. Create a PostgreSQL database for this website only.
3. In the project settings, add `DATABASE_URL` and `APP_SECRET` (see `.env.example`).
4. Load the demo data once: put the same values and a private `DEMO_ADMIN_PASSWORD` in this folder's `.env` file, run `npm run seed:lw-nakshatra`, then remove that file. While it exists, local work uses the hosted database.

The database tables are created when the website first opens. The host must overwrite the `x-forwarded-for` header, because booking limits rely on it. Vercel does.

## Before a real client launch

- The lab confirms its registration, services, prices, tube types and preparation text.
- A lawyer reviews the privacy, terms and consent wording.
- Set the real phone, WhatsApp, address, map link and `domain`, and set `demo: false`.
- Add real staff logins on the admin's Staff page, then remove the demo login and demo data.
- Set up backups and test a restore. Decide how long booking details are kept.
- Real reports, online payment, automatic messages and price editing are not included.
