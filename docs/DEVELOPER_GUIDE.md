# EventSphere Developer Guide

The repository contains `eventsphere-backend` (Express, MongoDB/Mongoose, Socket.IO) and `eventsphere-frontend` (React, Vite, TanStack Query, Zustand, Socket.IO client).

## Quality commands

- Backend: `npm run lint`, `npm test`, `npm run test:coverage`, `npm run test:load`.
- Frontend: `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`.
- API reference: start the backend and open `/api-docs`; the source specification is `eventsphere-backend/docs/openapi.yaml`.

Use a dedicated `TEST_MONGODB_URI`/database for integration tests. Never point destructive tests at production. Real-time resource changes invalidate frontend query caches through Socket.IO; REST remains the source of truth.

All protected routes must apply authentication, role authorization, and ownership scoping. New list/detail endpoints must not return another exhibitor's or attendee's private records.
