# VendorCOI Tracker

VendorCOI Tracker is a frontend SaaS proof for teams that need to verify vendor insurance before work starts. The app is tailored for property managers, event venues, construction offices, and small businesses that rely on outside vendors.

## Stack

- Vite
- React 19
- TypeScript
- Tailwind CSS
- React Router
- localStorage for persistence

## What was built

- Public marketing site with:
  - homepage with a Three.js compliance hero and live checker proof
  - COI checker at `/coi-checker`
  - pricing, resources, contact, login, terms, privacy, and disclaimer pages
- Seeded demo workspace with routes for:
  - `/app/vendors`
  - `/app/inbox`
  - `/app/requirements`
  - `/app/calendar`
  - `/app/risk-board`
  - `/app/renewals`
  - `/app/documents`
- Local workspace state built around:
  - vendors
  - certificate records
  - requirement profiles
  - compliance alerts
  - renewal tasks
  - document records
  - audit entries
- Browser-storage persistence for:
  - mock auth
  - seeded workspace data
  - checker saves into the dashboard
- Export and print helpers for:
  - vendor briefs
  - vendor packets
  - document CSV
  - vendor CSV
  - requirement guides

## Local setup

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.

## Useful scripts

```bash
npm run dev
npm run build
npm run lint
```

## Persistence

- Workspace data is stored in browser `localStorage`
- Mock login state uses `sessionStorage`
- Use the app reset actions to restore seeded demo data or start from a blank workspace

## Notes

- This v1 has no backend and no paid APIs
- Document handling is placeholder-only for v1
- VendorCOI Tracker is not insurance or legal advice; users still verify requirements with their broker, attorney, or contract
