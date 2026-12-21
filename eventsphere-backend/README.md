# EventSphere API

Production-oriented Express 5 and MongoDB API for the EventSphere MERN application.

## Local setup

1. Copy `.env.example` to `.env` and set `MONGODB_URI` to your MongoDB Atlas URI.
2. Run `npm install`.
3. Run `npm run dev`.

API: `http://localhost:5000/api/v1`  
Health: `http://localhost:5000/health`  
Readiness: `http://localhost:5000/ready`  
Swagger UI: `http://localhost:5000/api-docs`

The health endpoint works without MongoDB. Readiness intentionally returns HTTP 503 until MongoDB connects. Never commit `.env` or credentials.

## Quality commands

- `npm run lint`
- `npm test`
- `npm run test:coverage`

Public accounts may register only as `attendee` or `exhibitor`; administrators must be provisioned through a controlled operational process.

Further operational guidance is in `docs/ATLAS_SETUP.md`, `docs/TESTING.md`, and `docs/REQUIREMENTS_TRACEABILITY.md`. A Postman collection is included in `docs/EventSphere.postman_collection.json`.
