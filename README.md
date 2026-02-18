# TGIT Training Progress Tracker

A full-stack web application for tracking weekly Customer Success TGIT (Thank God It's Training) sessions — including training management, presenter tagging, topic idea intake, and community voting.

## Features

### Roles & Access Control
| Feature | Admin | Presenter | Viewer |
|---|---|---|---|
| View all trainings | ✅ | ❌ | ❌ |
| View own (tagged) trainings | ✅ | ✅ | ❌ |
| Create/edit/delete trainings | ✅ | ❌ | ❌ |
| Manage users & roles | ✅ | ❌ | ❌ |
| View all topic ideas | ✅ | ✅ | ✅ |
| Submit training ideas | ✅ | ✅ | ✅ |
| Vote on topics | ✅ | ✅ | ✅ |
| Update topic status | ✅ | ❌ | ❌ |

### Key Functionality
- **Training Management** — Create, schedule, and track training sessions with status (Planned → In Progress → Completed)
- **Presenter Tagging** — Tag one or more colleagues as presenters on a session; they'll see it in their dashboard
- **Topic Idea Intake** — Any user can submit training topic ideas with a title and description
- **Community Voting** — Up/downvote topics; sorted by score so popular ideas rise to the top
- **Admin Topic Control** — Admins can update topic status (Open / Approved / Scheduled / Rejected) and delete topics
- **User Management** — Admins can create users, set roles, and remove accounts

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + React Router v6 + Axios + Lucide Icons
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite (via `better-sqlite3`) — zero-config, file-based persistence
- **Auth**: JWT (7-day tokens) + bcrypt password hashing

## Getting Started

### Prerequisites
- Node.js 18+

### Install dependencies
```bash
npm run install:all
```

### Run in development mode (both server + client with hot reload)
```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

### Default Admin Login
```
Email:    admin@tgit.com
Password: admin123
```
> Change this password immediately in production.

### Build for production
```bash
npm run build    # builds client
npm start        # serves client + API from Express on port 3001
```

## Project Structure

```
├── client/              # React frontend (Vite)
│   └── src/
│       ├── api/         # Axios API client & typed helpers
│       ├── components/  # Shared components (Layout, Modal)
│       ├── contexts/    # AuthContext (JWT state)
│       └── pages/       # Route-level page components
│           ├── LoginPage.tsx
│           ├── RegisterPage.tsx
│           ├── TrainingsPage.tsx     # Admin + Presenter view
│           ├── TrainingDetailPage.tsx
│           ├── TopicsPage.tsx        # All roles: submit + vote
│           └── AdminUsersPage.tsx    # Admin only
│
└── server/              # Express API server
    └── src/
        ├── db/          # SQLite schema, seed, connection
        ├── middleware/  # JWT auth + role guards
        └── routes/      # REST endpoints
            ├── auth.ts       # POST /api/auth/login|register
            ├── users.ts      # GET/POST/PATCH/DELETE /api/users
            ├── trainings.ts  # Full CRUD /api/trainings
            └── topics.ts     # Topics + voting /api/topics
```

## API Overview

| Method | Path | Roles | Description |
|---|---|---|---|
| POST | /api/auth/login | Public | Sign in |
| POST | /api/auth/register | Public | Register (viewer role) |
| GET | /api/users | Admin | List all users |
| GET | /api/users/presenters | Admin, Presenter | Presenters for tagging |
| POST | /api/users | Admin | Create user |
| PATCH | /api/users/:id/role | Admin | Change role |
| DELETE | /api/users/:id | Admin | Remove user |
| GET | /api/trainings | Admin, Presenter | List trainings (filtered by role) |
| POST | /api/trainings | Admin | Create training |
| PATCH | /api/trainings/:id | Admin | Update training |
| DELETE | /api/trainings/:id | Admin | Delete training |
| GET | /api/topics | All | List all topic ideas + vote scores |
| POST | /api/topics | All | Submit new topic idea |
| POST | /api/topics/:id/vote | All | Up/downvote (1, -1, or 0 to remove) |
| PATCH | /api/topics/:id/status | Admin | Update status |
| DELETE | /api/topics/:id | Admin | Delete topic |
