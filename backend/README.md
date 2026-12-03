# FlowDesk Backend proof of concept

This standalone **educational prototype** runs on Node.js 22+ built-in modules without external dependencies. It is intentionally not the final NestJS architecture; stack approval and customer access requirements are pending.

## Run

```bash
cd backend
npm test
npm start
```

Defaults to port 3001; override `PORT`. Requests use JSON. No data survives restart.

### API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Health check |
| POST | `/api/auth/register` | `{ "email": "...", "password": "12+ characters" }` |
| POST | `/api/auth/login` | Returns a 1h bearer session token |
| POST | `/api/auth/forgot-password` | `{ "email": "..." }` always returns generic response |
| POST | `/api/auth/reset-password` | `{ "token": "...", "newPassword": "..." }` |
| GET | `/api/tasks/:taskId/comments` | List comments, bearer token required |
| POST | `/api/tasks/:taskId/comments` | `{ "body": "..." }`, bearer token required |

For **local manual testing only**, set `NODE_ENV=development` to receive `developmentToken` from `/api/auth/forgot-password`. Never enable this behavior in production.

## Deliberate limitations

- In-memory users, comments, sessions and reset tokens, no database or persistence.
- No real email delivery: in production mode reset tokens cannot be delivered, so password recovery is **not operational**.
- No task database, task existence validation, authorization matrix, department permissions, rate limiting, audit log, or production-ready session management.
- Prototype session tokens are short-lived but no logout/revocation endpoint beyond password reset.
- Frontend is not integrated; no deployment/CI/CD. The service is **not production safe**, and should be used locally only.
- Registration, comments and reset are sketches subject to BA confirmation and later NestJS/PostgreSQL migration.
