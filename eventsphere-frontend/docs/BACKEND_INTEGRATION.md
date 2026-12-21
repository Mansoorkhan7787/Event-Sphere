# Backend Integration Guide

## Switch from mock mode

1. Copy `.env.example` to `.env`.
2. Set `VITE_API_BASE_URL` and `VITE_SOCKET_URL` to agreed development endpoints.
3. Set `VITE_USE_MOCKS=false`.
4. Confirm cookie or token transport with the backend developer.
5. Implement the remaining real service functions in `src/services/` using `apiClient`.
6. Update adapters for the agreed response and MongoDB document shapes.
7. Add TanStack Query hooks and invalidate the relevant keys after confirmed mutations.

The application must never silently return mock data after a real API error.

## Authentication

Prefer secure HttpOnly cookies when supported. Keep `withCredentials` aligned with CORS configuration. The frontend store may hold the current normalized user but must not persist passwords or sensitive session secrets. A `401` should trigger a controlled session-expired flow after the backend contract is confirmed.

## Service boundary

Pages should call domain functions such as `eventService.getAll()`, `applicationService.create()`, or `registrationService.registerEvent()`. Axios calls do not belong in presentation components.

## Adapters

Keep backend differences in adapter functions:

- `_id` versus `id`
- populated reference versus ObjectId
- nested file objects versus public URLs
- null and optional fields
- pagination metadata
- timezone-aware ISO strings
- status enum names

## Files

Use multipart requests through a dedicated upload service. Confirm allowed MIME types, maximum sizes, visibility, retention, and signed-URL behavior before connecting upload forms.

## Real-time events

Create one authenticated socket service, attach listeners once, remove them on unmount and logout, and invalidate targeted TanStack Query keys. Reconnect logic must reconcile missed updates rather than assuming the last received event is complete.

## Handoff verification

- Authenticate each role against the real backend.
- Verify role and ownership rejections directly at the API.
- Test booth reservation conflicts with concurrent clients.
- Test capacity and deadline errors.
- Confirm uploads and private-document access.
- Confirm notification and messaging eligibility.
- Verify session expiry and logout cleanup.
