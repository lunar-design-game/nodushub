# NodusHub

NodusHub is a developer platform bringing projects, code, cloud development, deployments, collaboration, and AI-assisted workflows into one workspace.

## Current foundation

- Next.js App Router, React, and TypeScript
- Responsive developer dashboard with project search and workspace navigation
- PostgreSQL development service via Docker Compose
- Prisma data model for users, workspaces, memberships, projects, repositories, deployments, and activity
- Prisma client singleton and database-aware health endpoint
- Tailwind CSS v4 pipeline and custom dark design system

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`
3. Start PostgreSQL: `docker compose up -d postgres`
4. Generate the database client: `npm run db:generate`
5. Create the local schema: `npm run db:push`
6. Start the app: `npm run dev`

Open http://localhost:3000. Check service health at http://localhost:3000/api/health.

## Product roadmap

1. Application shell and navigation
2. Authentication, accounts, and workspace membership
3. Persistent projects and Git repository management
4. Browser-based editor and development environments
5. Build and deployment workers
6. Isolated execution sandboxes
7. Team collaboration and real-time activity
8. AI provider integrations and usage controls

## Engineering principles

- Keep the web application separate from build and execution workers.
- Never run untrusted user code inside the web application process.
- Store secrets server-side and never expose them to client-side code.
- Use least-privilege access controls and auditable operations.
- Make infrastructure usage visible and enforce quotas.

The dashboard currently uses sample data. Authentication, project APIs, deployment workers, and AI integrations are not yet connected.
