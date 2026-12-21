# Testing

Run `npm run check` for backend lint and HTTP tests. The HTTP suite validates health, readiness, error envelopes and input validation without requiring an external database.

Database integration tests use `TEST_MONGODB_URI` and the isolated `TEST_DB_NAME`. Never point tests at production. The suite creates uniquely named records and cleans them after execution.

Frontend commands:

- `npm test` — component/unit tests
- `npm run test:e2e` — Playwright suite
- `npm run test:e2e:cross-browser` — Chromium, Firefox and WebKit

The E2E build uses `.env.test` and mock fixtures intentionally. The normal production build defaults to live API mode.
