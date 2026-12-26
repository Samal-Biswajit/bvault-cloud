# bVault — Full-Stack Cloud Storage & File Sharing

bVault is a full-stack cloud file storage web application (Google Drive-style workspace) built progressively with **React 19**, **Vite**, **Tailwind CSS v4**, **Express 5**, **Neon Serverless PostgreSQL**, and **S3-compatible object storage**.

> **Development Status:** Active incremental build (Day 3 of 10). Backend foundation, Neon PostgreSQL schema, HTTP-only cookie authentication, and core folder hierarchy APIs are implemented. Remaining backend modules (S3 file uploads, trash lifecycle, public share links) and frontend integration are being built stage by stage.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide React, React Hot Toast, date-fns
- **Backend:** Node.js (ESM), Express 5, `@neondatabase/serverless`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors` *(plus AWS SDK v3 S3 & Multer in upcoming upload stages)*
- **Database & Storage:** Neon Serverless PostgreSQL (`UUID[]` materialized folder paths + GIN index), S3-compatible object storage

---

## Project Structure

```text
bvault/
├── client/                     # React + Vite frontend
│   ├── public/                 # Static icons & brand assets
│   ├── src/
│   │   ├── assets/             # Helpers, file icons, UI primitives
│   │   └── config/             # Axios API configuration
│   ├── .env.example            # Client environment template
│   └── vercel.json             # SPA fallback rewrite for Vercel
├── server/                     # Express 5 backend API
│   ├── config/                 # Neon PostgreSQL connection & schema init
│   ├── controllers/            # Auth & folder request handlers
│   ├── middleware/             # JWT cookie auth guard (protect)
│   ├── routes/                 # /api/auth and /api/folders routers
│   ├── .env.example            # Server environment template
│   └── server.js               # Express entry point
└── README.md
```

---

## Implemented Features (Current)

- **Server & Database:** Express 5 bootstrap with credentialed CORS, centralized error middleware, and transactional Neon PostgreSQL schema creation (`users`, `folders`, `files`, `share_links`, and indexes).
- **Authentication:** User registration, login, logout, and `/api/auth/me` session check using `bcryptjs` password hashing and 7-day JWTs stored in HTTP-only cookies.
- **Folder Hierarchy:** Folder creation with materialized `UUID[]` ancestor paths, duplicate-name checks per directory, root/subfolder listing (`IS NOT DISTINCT FROM`), ordered breadcrumb trails (`GET /api/folders/:id`), and folder renaming.

*(Upcoming stages: folder moving with subtree path updates, S3 multi-file uploads with storage quotas, file previews, soft-delete trash management, public share links, and full React UI integration.)*

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/Samal-Biswajit/bvault-cloud
cd bvault
```

### 2. Configure & run the backend

```bash
cd server
npm install
cp .env.example .env
# Fill in your Neon DATABASE_URL, JWT_SECRET, ORIGINS, and S3 credentials in server/.env
npm run dev
```

### 3. Configure & run the frontend

```bash
cd ../client
npm install
cp .env.example .env
# Set VITE_BASE_URL=http://localhost:3000 in client/.env
npm run dev
```

---

## Current API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register account & set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user & set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user & quota |
| `POST` | `/api/folders` | Protected | Create a root or nested folder |
| `GET` | `/api/folders` | Protected | List active subfolders (`parent_id` query param) |
| `GET` | `/api/folders/:id` | Protected | Get folder details and ordered breadcrumbs |
| `PATCH` | `/api/folders/:id/rename` | Protected | Rename an active folder |
