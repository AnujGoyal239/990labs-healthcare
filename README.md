# 990labs healthcare products

Each website is a separate app in `apps/`. You can run, test and deploy one without the others.

| Diagnostic lab website | Run | Local address | Folder |
|---|---|---|---|
| Nirog Path Labs, Pune | `npm run dev:lw-nirog` | http://localhost:3003 | [nirog-path-labs](apps/lw-diagnostic-lab-website/nirog-path-labs) |
| Nakshatra Diagnostics, Nagpur | `npm run dev:lw-nakshatra` | http://localhost:3103 | [nakshatra-diagnostics](apps/lw-diagnostic-lab-website/nakshatra-diagnostics) |
| Suvarna Home Lab, Nashik | `npm run dev:lw-suvarna` | http://localhost:3203 | [suvarna-home-lab](apps/lw-diagnostic-lab-website/suvarna-home-lab) |

| Dental clinic website | Run | Local address | Folder |
|---|---|---|---|
| Muskan Dental Studio, Indore | `npm run dev:dw-muskan` | http://localhost:3004 | [muskan-dental-studio](apps/dw-dental-clinic-website/muskan-dental-studio) |
| Neelam Dental Care, Surat | `npm run dev:dw-neelam` | http://localhost:3204 | [neelam-dental-care](apps/dw-dental-clinic-website/neelam-dental-care) |

First time: install Node.js 22.18 or newer, then run `npm install` and `npm run seed:lw` and `npm run seed:dw` in this folder.
`npm run dev:lw` starts all three lab websites together, and `npm run dev:dw` starts both dental websites. Each folder's README covers its admin login and deployment.

These are demos with fictional labs, clinics, patients and prices.
