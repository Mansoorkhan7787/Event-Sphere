# EventSphere Requirements Traceability

This matrix maps the official EventSphere functional and non-functional requirements to current implementation and verification evidence. Test-mode fixtures are isolated through `VITE_USE_MOCKS`; live builds use the REST and Socket.IO services.

## Functional requirements

| Requirement | Implementation | Verification status |
|---|---|---|
| Secure registration, login, roles and password reset | Auth service, HTTP-only cookies, refresh rotation, bcrypt, reset tokens, live React auth pages | Complete; backend integration suite passed |
| Admin expo CRUD and details | Expo model/resource routes and live management pages | Complete; lint/build and Atlas seed passed |
| Booth floor plan, allocation and reservation | Expo halls, Booth, BoothReservation, atomic workflows, published live booth views | Complete; conflict-safe backend and live UI |
| Exhibitor applications and decisions | Submit/review workflows, status history and notification | Complete; seeded approved application and live pages |
| Schedule, sessions, speakers, topics and locations | Session model/resource routes and live schedule/session pages | Complete |
| Analytics and reporting | AnalyticsEvent and per-expo summary endpoint/live dashboard | Complete for recorded digital engagement; physical booth traffic requires an authorized check-in/scanner source |
| Exhibitor profile, products, staff and documents | Profile upsert, scoped product/staff resources and upload metadata | Complete with local protected upload storage; managed Cloudinary storage awaits credentials |
| Organizer, exhibitor and attendee messaging | Participant-scoped conversations/messages, eligibility/consent rules and Socket.IO | Complete |
| Attendee event/session registration | Atomic capacity workflows and live React actions | Complete; seeded registrations verified in Atlas |
| Exhibitor search/profile/booth location | Public directory/profile APIs and published booth list | Complete |
| Bookmarks, notifications and reminders | Bookmark toggle, notification APIs and maintenance reminder job | Complete |
| Real-time updates | Socket.IO messages/notifications, global resource-change cache invalidation and optional Mongo adapter | Complete, including multi-instance fan-out through Atlas change streams |
| Feedback and support | Owner-scoped Feedback resource and live support pages | Complete |

## Non-functional requirements

| Requirement | Evidence | Status |
|---|---|---|
| Most operations within 1–2 seconds | Repeatable load script; 500 requests at concurrency 100 produced p95 389 ms locally | Verified for liveness endpoint; production data-path latency requires hosted monitoring |
| Hundreds of concurrent users | Same 100-concurrency run, 0 failures | Baseline verified; production capacity test still required after deployment |
| Password and transport encryption | bcrypt cost 12; TLS Atlas URI; secure-cookie production settings | Implemented; production TLS/host settings must be enabled at deployment |
| Authentication and authorization | JWT sessions, role middleware, owner/exhibitor scoping and messaging eligibility | Implemented |
| Privacy and consent | Consent timestamp, public-contact preference and ownership filters | Implemented; final legal/privacy review remains organizational |
| Reliability and graceful degradation | `/health`, `/ready`, graceful shutdown and development degraded mode | Implemented; 99% uptime can only be measured on a deployment |
| Backup and recovery | Operations runbook defines Atlas backups and restore drills | Procedure complete; scheduled Atlas backup policy requires account configuration |
| Responsive and accessible UI | Semantic controls, keyboard modal behavior, reduced motion, accessible floor-plan list | Automated Chromium/Firefox/WebKit/Pixel 7 flows passed |
| Cross-browser compatibility | Playwright Chromium, Firefox and WebKit projects | Verified with 0 applicable failures |
| Horizontal scalability | Stateless REST/JWT design, MongoDB persistence and `SOCKET_MONGO_ADAPTER` | Implemented for multi-instance API and Socket.IO fan-out |
| Logging and monitoring | Pino structured logs, request IDs, liveness/readiness | Implemented locally; alerting/log shipping requires hosting provider |
| Unit, integration and end-to-end testing | Vitest, Supertest, real isolated Atlas tests and Playwright | Frontend 4/4, backend 6/6, browser matrix passed |
| Security assessment | Helmet, CORS, rate limits, input validation and ownership controls | Automated controls implemented; independent recurring penetration testing remains external |
| User and developer documentation | Root user/developer/operations guides, OpenAPI/Swagger and Postman collection | Complete |
| Working application video | No video artifact exists | External deliverable; recording approval and final running deployment/local session required |

## External completion gates

- SMTP credentials for real password-reset email delivery.
- Cloudinary credentials if managed cloud media storage is mandatory instead of protected local storage.
- Hosting account and deployment authorization for production uptime, monitoring, TLS and scale verification.
- Atlas backup policy access and a scheduled restore drill.
- Independent penetration testing and the final working-application video.
