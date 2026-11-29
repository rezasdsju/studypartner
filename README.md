# StudyPartner

StudyPartner is a full-stack study collaboration platform built with Next.js, Express, MongoDB, and Better Auth. Scholars can manage profiles, find partners, join groups, schedule sessions, share resources, receive notifications, and report inappropriate content. Admins can moderate users, groups, sessions, resources, and reports.

## Tech stack

- Frontend: Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query
- Backend: Node.js, Express, TypeScript, MongoDB Native Driver
- Authentication: Better Auth with email/password and optional Google OAuth
- Validation: Zod
- File uploads: Cloudinary or externally hosted resource URLs

## Prerequisites

- Node.js 20.9 or newer
- MongoDB, either local or hosted
- npm

## Setup

From the repository root:

```powershell
npm --prefix server install
npm --prefix client install
```

Copy the environment examples:

```powershell
Copy-Item .env.example .env
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env.local
```

Configure MongoDB and authentication values in `.env` or `server/.env`. Do not commit real environment files.

Create the database indexes and optional seed data:

```powershell
npm --prefix server run db:indexes
npm --prefix server run seed
```

The seed script creates development users and a demo admin using the configured `ADMIN_*` values. Do not use default credentials in production.

## Run locally

Start the API:

```powershell
npm --prefix server run dev
```

Or use nodemon:

```powershell
npm --prefix server run dev:nodemon
```

Start the client in another terminal:

```powershell
npm --prefix client run dev
```

Open `http://localhost:3000`.

The API health check is available at `http://localhost:4000/api/health`.

## Environment variables

Server variables:

- `MONGODB_URI`: MongoDB connection string
- `MONGODB_DB`: Database name
- `PORT`: API port, normally `4000`
- `CLIENT_URL`: Allowed frontend origin
- `BETTER_AUTH_SECRET`: Random secret of at least 32 characters
- `BETTER_AUTH_URL`: Public API URL
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: Optional Google OAuth credentials
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: Secure seed-admin settings
- `UPLOAD_PROVIDER`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER`: Optional Cloudinary upload settings

Client variables:

- `NEXT_PUBLIC_API_URL`: Express API base URL
- `NEXT_PUBLIC_AUTH_URL`: Better Auth API URL
- `NEXT_PUBLIC_APP_NAME`: Display application name
- `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`: Set to `true` when Google OAuth is configured

## Build and validate

```powershell
npm --prefix server run typecheck
npm --prefix client run typecheck
npm --prefix server run build
npm --prefix client run build
```

Production API startup:

```powershell
npm --prefix server run build
npm --prefix server start
```

## Key routes

- Public: `/`, `/about`, `/contact`, `/scholars`, `/study-groups`, `/sign-in`, `/register`
- Scholar dashboard: `/dashboard/scholar`
- Admin dashboard: `/dashboard/admin`
- REST API: `/api`
- Better Auth: `/api/auth/*`

## Admin creation

Users cannot assign themselves the admin role during registration. Use the secure server script:

```powershell
npm --prefix server run make-admin -- admin@example.com
```

Or configure `ADMIN_*` and run the seed script.
