# EventSphere Management Frontend

EventSphere Management is a production-oriented React frontend for exhibitions, expos, and trade shows. It gives organizers, exhibitors, attendees, and unauthenticated visitors focused experiences around expo discovery, applications, booth allocation, floor plans, schedules, registration, communication, notifications, support, and analytics.

This repository contains the frontend only. Node.js, Express, MongoDB, authentication enforcement, file storage, email, and authoritative real-time behavior belong to the separate backend.

## Highlights

- Premium responsive public website with dark and light themes
- Public expo discovery, detail pages, exhibitor directory, and company profiles
- Login, registration, forgotten-password, and reset-password user interfaces
- Organizer dashboard and expo, application, exhibitor, attendee, booth, schedule, analytics, messaging, notification, support, and settings views
- Exhibitor dashboard, application tracking, booth selection, products, staff, profile, messaging, and support
- Attendee dashboard, event registration, schedule, session, bookmark, floor-plan, exhibitor, messaging, and support flows
- Shared permission-aware floor plan for organizer, exhibitor, and attendee modes
- Explicit development mock mode behind the same service interfaces used by real APIs
- Central Axios client, endpoint registry, adapters, TanStack Query client, and Zustand UI state
- React Hook Form and Zod validation for critical workflows
- Route-level code splitting and accessible loading, empty, error, and success states

## Technology

React 19, Vite, React Router, Axios, TanStack Query, Zustand, React Hook Form, Zod, Lucide React, Motion, Recharts, Socket.IO Client, Sonner, Vitest, Testing Library, Playwright, CSS variables, and responsive CSS.

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- The backend only when `VITE_USE_MOCKS=false`

## Start locally

```bash
npm install
copy .env.example .env
npm run dev
```

Open the URL printed by Vite. Mock mode is enabled by default in `.env.example`.

## Development roles

On the login screen, select a development role and use the prefilled demo credentials. Mock authentication is intentionally local and is not a production security implementation.

- Organizer: `/admin/dashboard`
- Exhibitor: `/exhibitor/dashboard`
- Attendee: `/attendee/dashboard`

The official project brief allows organizer registration, while this frontend keeps public organizer registration disabled pending an authorized backend provisioning decision. See `docs/API_CONTRACT.md`.

## Commands

```bash
npm run dev       # start Vite
npm run build     # create a production bundle in dist/
npm run preview   # preview the production bundle
npm run lint      # run oxlint
npm test          # run Vitest once
npm run test:watch
npm run test:e2e  # production build + Playwright on 4 browser/device projects
npm run test:e2e:cross-browser # Chromium, Firefox, and WebKit
npm run test:e2e:report        # open the latest HTML report
npm run test:all  # lint + unit/component + complete end-to-end suite
```

The latest formal browser result is documented in [`docs/E2E_TEST_REPORT.md`](docs/E2E_TEST_REPORT.md).

## Environment variables

| Variable | Purpose | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Provisional Express API root | `http://localhost:5000/api/v1` |
| `VITE_SOCKET_URL` | Provisional Socket.IO origin | `http://localhost:5000` |
| `VITE_USE_MOCKS` | Explicit mock/service switch | `true` |
| `VITE_REQUEST_TIMEOUT` | Axios timeout in milliseconds | `15000` |

Never place secrets in `VITE_` variables. They are bundled into client code.

## Folder structure

```text
src/
  adapters/       API-to-frontend normalization
  api/            Axios client, endpoints, query client
  components/     Reusable interface components
  config/         Environment configuration
  data/           Fictional development records
  features/       Shared floor-plan feature
  hooks/          Cross-cutting React hooks
  layouts/        Public, authentication, and dashboard shells
  pages/          Public, auth, dashboard, and error pages
  services/       Mock/API domain service boundary
  stores/         Zustand client state
  styles/         Public, dashboard, communication, responsive CSS
  tests/          Vitest and Testing Library tests
e2e/              Playwright user journeys and automatic console-error checks
```

## Backend integration

Set `VITE_USE_MOCKS=false`, configure the real base URLs, and implement or adjust each domain service using the centralized `apiClient`. Keep response differences inside adapters. Do not place Axios calls in page components and do not silently fall back to mock data after an API failure.

See:

- `docs/ARCHITECTURE.md`
- `docs/API_CONTRACT.md`
- `docs/BACKEND_INTEGRATION.md`
- `docs/ROUTES.md`
- `docs/TESTING.md`

## Known limitations

- Backend operations, authorization, uploads, email, and Socket.IO events are provisional.
- Mock mutations are local and intentionally do not represent production success.
- Legal and privacy pages are product drafts, not legal certification.
- WCAG 2.2 AA is a design target, not a formal accessibility certification.
- The generated exhibition hero is original project-local artwork; other event cards intentionally reuse it until approved event media is supplied.
