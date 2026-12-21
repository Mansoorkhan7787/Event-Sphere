# MongoDB Atlas setup

1. Create an Atlas project and M10-or-lower development cluster as appropriate for the workload.
2. Create a least-privilege database user for `eventsphere_db`; do not use the Atlas account password.
3. Add only approved developer/server IP addresses to Network Access. Avoid `0.0.0.0/0` in production.
4. Copy the driver connection string into local `.env` as `MONGODB_URI`; URL-encode reserved characters in credentials.
5. Use separate Atlas projects or databases and credentials for development, testing and production.
6. Start the API and check `/ready`; it returns 200 only after Mongoose connects.
7. For development data, set `SEED_ADMIN_EMAIL` and a 12+ character `SEED_ADMIN_PASSWORD`, then run `npm run seed`. Seeding is blocked in production.
8. Rotate credentials immediately if a connection string is exposed. Never commit `.env`.
# DNS resolver fallback

The API uses `MONGODB_DNS_SERVERS=8.8.8.8,1.1.1.1` by default for Atlas `mongodb+srv` lookups. Override or clear this variable when a production network requires its own approved DNS resolvers.

