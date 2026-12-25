# Muskan Dental Studio

A demo website for a dental clinic in Indore. Its home page opens with the smile line: choose a reason, and the teeth show what that kind of visit does.
This folder is a complete website. It has its own pages, data and deployment. Only general code, such as colours and staff login, comes from `packages/core`.

Run these from the repository's main folder.

| Command | What it does |
|---|---|
| `npm run dev:dw-muskan` | Starts the website at http://localhost:3004 |
| `npm run build:dw-muskan` then `npm run start:dw-muskan` | Runs the faster production version on this computer |
| `npm run seed:dw-muskan` | Resets the demo data and prints the admin login. **Stop the website first**, because the local database allows one program at a time |
| `npm run test:dw-muskan` | Runs rule and database tests |
| `npm run typecheck:dw-muskan` | Checks types |

Browser tests: build first, then run `npm run test:e2e` in this folder. They use a separate temporary database.

- **Admin:** http://localhost:3004/admin. Today's schedule, bookings, a calendar for each dentist, patients, insights and staff logins.
- **Rebrand:** change only `sites/brand.ts`: name, colours, font, home page layout, city, phone, hours, dentists, treatment times and prices.
- **Dentist hours, breaks and leave** are also in `sites/brand.ts`. Restart the website after a change.
- **Pictures** are drawings. To use a clinic's own photos, with permission, put them in `public/images` and set `photos` and each dentist's `photo` in `sites/brand.ts`.

The name is a placeholder. Check that no real business uses it before sharing the demo.

## Deploy on Vercel

1. Import the repository as a new project and set **Root Directory** to `apps/dw-dental-clinic-website/muskan-dental-studio`.
2. Create a PostgreSQL database for this website only.
3. In the project settings, add `DATABASE_URL` and `APP_SECRET` (see `.env.example`).
4. Load the demo data once: put the same values and a private `DEMO_ADMIN_PASSWORD` in this folder's `.env` file, run `npm run seed:dw-muskan`, then remove that file. While it exists, local work uses the hosted database.

The database tables are created when the website first opens. The host must overwrite the `x-forwarded-for` header, because request limits rely on it. Vercel does.

## Before a real client launch

- The clinic confirms its dentists' names, qualifications and registration numbers. The website shows "Supplied by the clinic" until then.
- The clinic's dentist approves the urgent-care advice and treatment text. Then set `urgent.approved: true`.
- A lawyer reviews the privacy, terms and consent wording, including consent for children.
- Set the real phone, WhatsApp, address, map link and `domain`, and set `demo: false`.
- Add real staff logins on the admin's Staff page, then remove the demo login and demo data.
- Set up backups and test a restore. Decide how long appointment details are kept.
- Online payment, automatic messages, medical records and editing prices or leave in the admin are not included.
