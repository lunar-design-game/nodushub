# NodusHub

NodusHub is a developer platform bringing projects, code, cloud development, deployments, collaboration, and AI-assisted workflows into one workspace.

## Current foundation

- Next.js App Router, React, and TypeScript
- Responsive developer dashboard
- PostgreSQL data model and Prisma client
- Email/password registration and login with bcrypt password hashing
- Signed, HTTP-only session cookie and authenticated session endpoint
- Workspace creation on registration
- Authenticated project listing and creation API
- Database-aware health endpoint

## Local setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set a strong `AUTH_SECRET`
3. Start PostgreSQL: `docker compose up -d postgres`
4. Generate the database client: `npm run db:generate`
5. Apply the schema: `npm run db:push`
6. Start the app: `npm run dev`

Open http://localhost:3000. Check service health at http://localhost:3000/api/health.

## API foundation

- `POST /api/auth/register` — create an account and personal workspace
- `POST /api/auth/login` — create a signed session
- `POST /api/auth/logout` — clear the session cookie
- `GET /api/auth/me` — return the signed-in user
- `GET /api/projects` — list projects in the user's workspaces
- `POST /api/projects` — create a project in a workspace

Authentication uses a signed HTTP-only cookie. Configure HTTPS in production and keep `AUTH_SECRET` private. Add email verification, password reset, rate limiting, and abuse protection before public launch.

## Roadmap

1. Authentication, accounts, and workspace membership
2. Persistent projects and Git repository management
3. Browser-based editor and development environments
4. Build and deployment workers
5. Isolated execution sandboxes
6. Team collaboration and real-time activity
7. AI provider integrations and usage controls
8. Billing, quotas, audit logs, and platform administration

## Engineering principles

- Keep the web application separate from build and execution workers.
- Never run untrusted user code inside the web application process.
- Store secrets server-side and never expose them to client-side code.
- Use least-privilege access controls and auditable operations.
- Make infrastructure usage visible and enforce quotas.

The dashboard UI still contains illustrative sample metrics. The APIs above are the first persistent backend slice; deployment workers, cloud IDE execution, and AI integrations are not yet connected.
