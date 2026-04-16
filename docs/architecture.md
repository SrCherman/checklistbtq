# Checkflow Architecture

## Overview

Checkflow is an Operational Checklist B2B SaaS application.
The application is built using a modern frontend stack focusing on Server-Side Rendering (SSR) and Edge performance, connected directly to a managed Backend-as-a-Service (BaaS).

## Tech Stack

- **Framework**: Next.js 16/15 (App Router)
- **UI & Styling**: Tailwind CSS v4, Shadcn/UI, React 19
- **Backend & Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (SSR Integration)
- **Testing**: Vitest + React Testing Library

## Key Architectural Patterns

### 1. Server Components & Server Actions
Most of the routing and initial data fetching uses React Server Components. State mutations (like authenticating or creating tasks) use Server Actions located in `actions.ts` files adjacent to their respective routes.

### 2. Authentication Flow
Authentication runs through `@supabase/ssr`.
- The `src/middleware.ts` intercepts requests, creating a server client, and manages the session token lifecycle.
- Supabase JWT is utilized on the server side to fetch protected queries via Row Level Security (RLS).

### 3. Realtime Updates
Realtime functionality is implemented via Supabase Realtime Channels. 
An example is `src/hooks/useTaskRealtime.ts`, which listens for updates on the `task_runs` table and triggers `router.refresh()` to fetch the updated server components.

### 4. PWA and Push Notifications
The service worker and web push manifest allow Checklist reminders and updates to be sent directly to web/mobile devices.

## File Structure Highlights

- `/src/app/(auth)`: Unauthenticated routes (Login, Recover)
- `/src/app/api`: Edge and serverless functions (like `/api/push` and `/api/cron`)
- `/src/app/dashboard`: Protected application shell containing the main feature modules (Sectors, Units, Tasks, Goals).
- `/src/lib/supabase`: Next.js initialized clients for SSR logic and Server actions.
