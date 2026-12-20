# OpsPulse — Service Incident & Ownership Tracker

## Live Deployment

- **Frontend (Vercel):** https://opspulse-psi.vercel.app
- **Backend API (Render):** https://opspulse-api-9dov.onrender.com/api
- **Health Check:** https://opspulse-api-9dov.onrender.com/api/health
- **GitHub Repository:** https://github.com/shreyashnikam25/Opspulse

> Note: The backend runs on Render's free tier, so the first request after inactivity may take ~30–50 seconds to wake up.

A full-stack MERN application for tracking service outages, ownership, severity triage, and incident resolution timelines. Built as the practical assessment for **Frigga Cloud Labs**.

## Tech Stack

- **Frontend:** React, Vite, pure CSS (dark-mode minimalist glassmorphism), inline SVG icons, native `fetch` API client, hash routing
- **Backend:** Node.js, Express 5, Mongoose, CORS, Morgan
- **Database:** MongoDB Atlas

## Features

- **Incident Dashboard:** Live KPI cards (Total, Active P1, Open, Investigating, Resolved) acting as quick filters, debounced search (title, description, assignee), multi-facet filtering (status, severity, service), and sorting (newest, highest severity, oldest).
- **Incident Lifecycle & Timeline:** Create, edit, delete (with inline confirmation), transition statuses (`Open` / `Investigating` / `Resolved`) with automatic `resolvedAt` tracking, document resolution summaries, and append timestamped activity notes.
- **Service Ownership Directory:** Full CRUD for services with owning team, primary owner contact, environment badge (`prod` / `staging` / `dev`), live active-incident counts, and direct links into filtered incident lists.
- **Health Visibility:** Top-bar status pill backed by `GET /api/health` verifying both API responsiveness and MongoDB connection state.

## Repository Structure

```text
opspulse/
├── server/
│   ├── src/
│   │   ├── config/db.js                  # MongoDB connection (+ opt-in DNS_SERVERS)
│   │   ├── models/Service.js             # Service ownership schema
│   │   ├── models/Incident.js            # Incident + embedded timeline update notes
│   │   ├── controllers/                  # Business logic & MongoDB aggregations
│   │   ├── routes/                       # REST route definitions
│   │   ├── middleware/errorHandler.js    # Centralized JSON error & 404 handling
│   │   ├── app.js                        # Express 5 app configuration
│   │   ├── server.js                     # Entry point
│   │   └── seed.js                       # Seeds 5 services and 12 sample incidents
│   └── .env.example
└── client/
    ├── src/
    │   ├── api/client.js                 # Fetch API wrapper
    │   ├── components/                   # Modals, Badges, Detail view, Services view, Icons
    │   ├── utils/format.js               # Date & relative time formatters
    │   ├── App.jsx                       # Dashboard, routing, state & toast notifications
    │   └── index.css                     # Self-contained dark-mode theme
    ├── vite.config.js                    # Proxies /api -> http://localhost:5000 locally
    └── .env.example
```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API and MongoDB connection status |
| `GET` | `/api/services` | List all services with `totalIncidents` and `openIncidents` counts |
| `GET` | `/api/services/:id` | Get a single service with live counts |
| `POST` | `/api/services` | Register a new service |
| `PUT` / `PATCH` | `/api/services/:id` | Update service details |
| `DELETE` | `/api/services/:id` | Delete service (returns `409 Conflict` if incidents reference it) |
| `GET` | `/api/incidents/stats` | Aggregated dashboard KPI counts |
| `GET` | `/api/incidents` | List incidents (`status`, `severity`, `serviceId`, `search`, `sort` params) |
| `GET` | `/api/incidents/:id` | Get single incident with populated service and timeline notes |
| `POST` | `/api/incidents` | Create a new incident |
| `PATCH` | `/api/incidents/:id` | Update incident fields; auto-manages `resolvedAt` on status transitions |
| `POST` | `/api/incidents/:id/updates` | Append a timestamped update note to the incident timeline |
| `DELETE` | `/api/incidents/:id` | Delete an incident |

## Local Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
```
Update `server/.env` with your MongoDB connection string:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/opspulse?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
# Optional: set if Node's DNS resolver fails SRV lookups on your network
# DNS_SERVERS=8.8.8.8,1.1.1.1
```
Seed sample data (5 services, 12 incidents) and start the API:
```bash
npm run seed
npm run dev
```

### 2. Frontend
In a second terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api` requests to `http://localhost:5000`).

## Key Engineering Decisions

- **Express 5 Compatibility:** Uses native async error forwarding into a centralized `errorHandler` and avoids deprecated wildcard `"*"` catch-all routes.
- **No N+1 Service Queries:** `GET /api/services` calculates `totalIncidents` and `openIncidents` in a single MongoDB `$group` aggregation pipeline.
- **Referential Integrity:** Deleting a service linked to existing incidents returns `409 Conflict` instead of leaving orphaned references.
- **Allowlisted Writes:** Controllers copy only permitted fields and run `findById()` + `save()` so Mongoose schema validators execute cleanly and `resolvedAt` stays accurate on reopen/resolve transitions.
- **Zero-Bloat Frontend:** Avoids heavy external UI/icon packages in favor of modular React components and inline SVGs for fast installs and clean builds.
- **Opt-In DNS Override:** Supports an optional `DNS_SERVERS` environment variable in `db.js` for networks where Node's `c-ares` resolver falls back to `127.0.0.1`, while preserving default system DNS for all other environments.

## Code0 Workflow Notes

- **Incident Controller Audit:** Ran a CodeZero Chat review against `server/src/controllers/incidentController.js` for query filtering, status transitions, and `ObjectId` handling. After an initial `Auto (free)` model loop, stopped the thread, switched models, and narrowed the prompt to a single file.
- **Manual Verification:** Independently audited all 4 flagged items against `Incident.js`, `incidentController.js`, and `errorHandler.js`—schema `enum` checks already validate writes, `resolvedAt` updates/clears on status transitions, reopening resolved incidents is intentional, and `GET /api/incidents?serviceId=...` returning `[]` is standard REST filtering (writes enforce `assertServiceExists`). Kept the controller unchanged to avoid redundant logic.

## Environment Variables for Deployment

- **Backend (Render / Railway):** `PORT`, `MONGODB_URI`, `CLIENT_URL` (set to your deployed frontend origin)
- **Frontend (Vercel / Netlify):** `VITE_API_URL` (set to `https://<your-backend-host>/api`)

---

Author: Shreyash Mahadeo Nikam (`@shreyashnikam25`)