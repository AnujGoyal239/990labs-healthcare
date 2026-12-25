# 990labs healthcare products

One npm-workspaces monorepo. Every product is a separate Next.js app that can run, test and deploy alone.
PRDs are in `docs/prds`. Read `00-START-HERE.md`, then the full PRD of the product you are working on.

| Code | Folder | Port | Status |
|---|---|---|---|
| LW | `apps/lw-diagnostic-lab-website/nirog-path-labs` | 3003 | Demo built. Not ready for a real client yet; see its README |
| LW | `apps/lw-diagnostic-lab-website/nakshatra-diagnostics` | 3103 | Demo built, same limits |
| LW | `apps/lw-diagnostic-lab-website/suvarna-home-lab` | 3203 | Demo built, same limits |
| DW | `apps/dw-dental-clinic-website` | 3004 | Not started |
| DP | `apps/dp-doctor-portfolio-website` | 3002 | Not started |

Do not start another product, or create its folder, until the user asks.

## Rules

1. npm workspaces, current stable Next.js (App Router), TypeScript strict mode, Tailwind CSS.
2. Each app has its own package.json, pages, configuration, database schema, seed data, `.env.example`, tests and README.
3. Apps never import from another app. Shared code goes in `packages/`, and only when a second app needs it. **Exception:** the user asked for the three LW websites to be fully separate, so each is a complete copy with its own database and deployment. They differ only in `sites/brand.ts`, `package.json` and `README.md`. Make every fix in all three.
4. PostgreSQL. PGlite for local work, `DATABASE_URL` for hosted. Each app has its own database.
5. Port is 3000 + PRD number (LW 3003, DP 3002). Exceptions: DW 3004, CW 3104, and the extra LW websites 3103 and 3203.
6. Root commands use the app's code: `dev:lw`, `build:lw`, `test:lw`, `seed:lw` (resets demo data). LW commands act on all three websites; add `-nirog`, `-nakshatra` or `-suvarna` for one.
7. Follow the PRD's scope. LW's admin is larger than its PRD because the user asked for a large admin portal (26 Dec 2026). Build nothing listed as not included or for later. Separate apps replace any PRD instruction to share one codebase or site type.
8. Fictional demo data only. Never invent ratings, testimonials, accreditation or patient information. Never commit secrets.
9. Each product has its own visual identity. Design at 360px first. Do not recolour one template.
10. Business name, logo, colours, contact details and content live in one typed configuration file per brand.
11. Do not change `docs/prds` without asking.
12. Folder names are `<code>-<product-name>` in lowercase.

**Database safety:** this computer has an account-wide `DATABASE_URL` that belongs to something else. Local work must ignore it. Read hosted settings only from the app's own `.env`, or from the hosting platform in production (see `src/db/url.ts` in any LW website).

## UI quality rules for every product

- Approved libraries: shadcn/ui (Base UI, restyled), Motion, Lucide, React Hook Form with Zod, Sonner, next/font. Ask before adding any other package. No second component or animation library.
- Propose a visual direction first: colours, fonts, layout and one memorable element from the customer's real work. Wait for approval.
- Use real, relevant photos and illustrations. Photos must be licensed (list sources in `public/images/CREDITS.md`), show no recognisable faces without permission, and be easy to swap in the config.
- Avoid purple gradients, glass effects, rows of identical cards, stock doctor photos and small labels above headings.
- Generate interface colours from the brand colour and keep text readable for any colour. Test this.
- Keep the "Demo prepared by 990labs" label on demos. No real business's logo or photos without permission.
- Short, plain words. Each button says exactly what will happen.
- Movement explains a change, lasts 150 to 300 ms and uses transform. One opening animation on the home page. Never hide content while waiting for JavaScript, block taps, take over scrolling or shift the layout. Respect reduced motion.
- Errors sit beside the field, say how to fix it and keep what was typed. Design loading, empty, error, full and success states.
- At least 16px body text, 44px touch targets, correct mobile keyboards, WCAG 2.1 AA, keyboard and screen reader support.
- Admin is faster and simpler, with very little animation.
- Largest Contentful Paint under 2.5 seconds on a simulated mid-range phone over 4G.

**LW's identity is "the rack"**: each chosen test fills its collection tube. Real photos of lab work, picture tiles for each type of test and filled colour panels keep it lively; avoid pages of plain outlined boxes. Cap colours follow lab convention, always have words beside them and never change with the brand. Do not reuse this idea in other products.

## Before saying something is done

Run type checking, tests and the production build, then use the app at 360px and desktop widths. Report passed, failed and not tested separately.
