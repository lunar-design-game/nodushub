# NodusHub

NodusHub is a developer platform bringing projects, code, cloud development, deployments, collaboration, and AI-assisted workflows into one workspace.

## Current foundation

- Next.js App Router, React, and TypeScript
- Responsive dark developer dashboard
- Project overview cards and client-side project search
- Workspace navigation, activity preview, and usage indicators
- Tailwind CSS v4 build pipeline with a custom CSS design system

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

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
- Store secrets server-side and never expose them to browser bundles.
- Use least-privilege access controls and auditable operations.
- Make infrastructure usage visible and enforce quotas.

The dashboard currently uses sample data. Backend integrations are not yet connected.
