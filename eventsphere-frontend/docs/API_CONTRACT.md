# Provisional API Contract

This contract is a coordination draft. No endpoint, method, payload, authorization rule, or Socket.IO event is confirmed until agreed with the backend developer.

## Response convention

Success:

```json
{ "success": true, "message": "Operation completed successfully", "data": {} }
```

Paginated collection:

```json
{
  "success": true,
  "data": [],
  "pagination": { "page": 1, "limit": 10, "total": 100, "totalPages": 10 }
}
```

Error:

```json
{ "success": false, "message": "Unable to complete the operation", "errors": [] }
```

## Endpoint registry

| Domain | Proposed methods and paths | Expected authorization |
| --- | --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` | Guest or current user as appropriate |
| User profile | `GET/PATCH /users/me`, `PATCH /users/me/password`, `PATCH /users/me/preferences` | Authenticated owner |
| Events | `GET/POST /events`, `GET/PATCH/DELETE /events/:eventId`, `POST /events/:eventId/publish`, `POST /events/:eventId/cancel` | Public reads; authorized organizer writes |
| Exhibitors | `GET /exhibitors`, `GET /exhibitors/:exhibitorId`, `GET/PATCH /exhibitors/me` | Public consent-aware reads; authenticated owner writes |
| Applications | `GET/POST /applications`, `GET/PATCH /applications/:applicationId`, `POST /applications/:id/approve`, `POST /applications/:id/reject` | Exhibitor owner or authorized organizer |
| Booths | `GET/POST /events/:eventId/booths`, `GET/PATCH/DELETE /booths/:boothId`, `POST /booths/:boothId/reserve` | Role and event ownership dependent |
| Reservations | `GET/POST /booth-reservations`, `GET/PATCH /booth-reservations/:reservationId` | Approved exhibitor or organizer |
| Floor plan | `GET/PUT /events/:eventId/floor-plan` | Public/attendee read; authorized organizer write |
| Products | `GET/POST /products`, `GET/PATCH/DELETE /products/:productId` | Exhibitor owner; public reads only when visible |
| Staff | `GET/POST /staff`, `GET/PATCH/DELETE /staff/:staffId` | Exhibitor owner |
| Sessions | `GET/POST /events/:eventId/sessions`, `GET/PATCH /sessions/:sessionId` | Public reads; organizer writes |
| Event registration | `GET/POST /event-registrations`, `GET/PATCH /event-registrations/:registrationId` | Attendee owner or authorized organizer |
| Session registration | `GET/POST /session-registrations`, `GET/PATCH /session-registrations/:registrationId` | Attendee owner or authorized organizer |
| Bookmarks | `GET/POST /bookmarks`, `DELETE /bookmarks/:bookmarkId` | Authenticated attendee owner |
| Messaging | `GET/POST /conversations`, `GET/POST /conversations/:conversationId/messages` | Eligible participant only |
| Notifications | `GET /notifications`, `PATCH /notifications/:notificationId`, `POST /notifications/read-all` | Authenticated owner |
| Analytics | `GET /analytics/dashboard`, `GET /analytics/events/:eventId` | Authorized organizer; scoped exhibitor summaries if agreed |
| Feedback | `GET/POST /feedback`, `GET/PATCH /feedback/:feedbackId` | Owner or authorized support user |
| Uploads | `POST /uploads` | Authenticated and purpose-scoped |

## Data normalization

The frontend maps `_id` to `id`, accepts ISO dates, preserves nullable optional fields, and expects pagination metadata outside the data array. Raw MongoDB documents must not be coupled to components.

## Mutation rules

- Do not retry non-idempotent mutations automatically.
- Booth reservations and capacity-limited registrations require backend conflict checks.
- Success UI appears only after backend confirmation when mock mode is off.
- Multipart upload limits, allowed MIME types, and cleanup rules must be confirmed.

## Proposed Socket.IO events

`booth.availability.changed`, `event.updated`, `schedule.updated`, `application.status.changed`, `message.created`, `notification.created`, and `registration.changed` are planning names only. The backend must define authentication, rooms, payload schemas, missed-event recovery, and reconnect behavior.

## Open questions

1. Are organizer accounts invitation-only or publicly registrable as stated in the original brief?
2. Will authentication use secure HttpOnly cookies, bearer tokens, or both?
3. What is the final response envelope and validation-error shape?
4. Which operations support idempotency keys?
5. What are upload storage, file-size, virus-scanning, and signed-URL rules?
6. What determines neighboring-exhibitor messaging eligibility?
7. How are physical attendance and booth visits recorded without conflating digital views?
8. Which timezone is authoritative for event and session editing?
