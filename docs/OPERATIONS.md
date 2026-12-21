# EventSphere Operations Runbook

## Health and monitoring

- Liveness: `GET /health`
- Readiness, including database state: `GET /ready`
- Structured request/application logs are emitted as JSON through Pino. In production, ship stdout to the hosting provider's log service and configure alerts for 5xx rate, readiness failures, latency, and process restarts.

## Performance verification

With the API running, execute `npm run test:load` in `eventsphere-backend`. Defaults: 100 requests, concurrency 10, p95 budget 2 seconds. Override with `LOAD_TEST_URL`, `LOAD_TEST_REQUESTS`, `LOAD_TEST_CONCURRENCY`, and `LOAD_TEST_P95_MS`.

## Backup and recovery

Enable scheduled backups and point-in-time recovery in MongoDB Atlas for the production cluster. Restrict restore permission to production operators. Perform a quarterly restore drill into an isolated cluster, validate collection counts and critical login/registration workflows, record RPO/RTO, then delete the isolated restore.

## Deployment checklist

1. Rotate all exposed secrets and store them only in the host's encrypted environment variables.
2. Set production CORS origins, strong JWT secrets, SMTP, storage, and Atlas URI.
3. Run backend lint/tests, frontend lint/unit tests/build, and the full Playwright matrix.
4. Deploy API before frontend; validate `/ready`, login, expo discovery, registration, messaging, uploads, and password reset.
5. Enable TLS, provider uptime alerts, log retention, Atlas backups, and rollback to the previous immutable release.

For two or more API instances, set `SOCKET_MONGO_ADAPTER=true`. The official Socket.IO Mongo adapter uses the Atlas replica set change stream to fan out messages, notifications, and resource updates between instances; its event collection has a one-hour TTL index.

Cloud deployment, SMTP delivery, managed object storage, uptime SLA, and scheduled Atlas backups require external accounts and cannot be certified by source code alone.
