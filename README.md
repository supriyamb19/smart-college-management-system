# Smart College Management System – Idea Byte

A web-based college administration starter project prepared for OpenVerse '26. It follows the supplied project report: academic management, campus facilities, student development, campus administration and innovative modules.

## Implemented in this starter
- Responsive React dashboard and sidebar covering the proposed module categories.
- Login with JWT authentication and a seeded administrator account.
- Working Student CRUD (add, view, delete; API also supports update).
- Working Faculty CRUD (add, view, delete; API also supports update).
- Working attendance entry (Present/Absent), listing and delete.
- Express REST API and SQLite persistence.
- Dashboard counts and role label.

Other PPT-listed modules are represented in the navigation as planned module screens; they are not yet connected to individual database workflows. Do not describe them as fully implemented in a demo until those workflows are built.

## Requirements
- Node.js 20 or newer (Node 22 LTS recommended)
- npm

## Run locally (Windows / VS Code)
1. Extract this ZIP.
2. Open the extracted `smart-college-management-system` folder in VS Code (File → Open Folder).
3. Open Terminal → New Terminal.
4. Run:

```bash
npm install
npm run install:all
npm run dev
```

5. Open the frontend at **http://localhost:5173**.
6. API health check: **http://localhost:5000/api/health**.

Demo login:
- Email: `admin@college.edu`
- Password: `admin123`

The SQLite database file `server/college.db` is created automatically on first backend start.

## Environment variables
Optional `server/.env`:

```env
PORT=5000
JWT_SECRET=replace-with-a-long-random-secret
DB_FILE=college.db
```

Optional `client/.env` for a separately hosted backend:

```env
VITE_API_URL=https://YOUR-BACKEND-URL/api
```

## Deployment overview
- Deploy the `server` folder as a Render Web Service. Build command: `npm install`; Start command: `npm start`.
- Deploy the `client` folder as a Render Static Site. Build command: `npm install && npm run build`; Publish directory: `dist`.
- Set `VITE_API_URL` on the static site to the deployed backend URL ending in `/api`.
- Set a strong `JWT_SECRET` on the backend. SQLite on an ephemeral host may reset after redeploy/restart; use a persistent disk mounted for the database or a managed database for production.

## Important
This is a hackathon MVP starter, not a production-ready college ERP. Add authorization rules per role, validation, backups, audit logs, persistent database hosting, and full workflows for the remaining modules before production use.
