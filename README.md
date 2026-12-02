# Nova AI

A full-stack AI chat web application built with **Next.js**, **Prisma** (v7 with `prisma7.config.ts`), and **SQLite**, containerized with **Docker** for production deployment. API credentials are stored securely using server-side `HttpOnly` cookies and environment variables instead of `localStorage`, while chat history is persisted on a Docker volume.

## Features

- **Persistent Chat Sessions:** Create, rename, switch between, and delete chat conversations stored in SQLite.
- **Secure Credential Management:** Configure `Base URL`, `API Key`, and `Model ID` through a dedicated server-side `HttpOnly` cookie endpoint or environment variables—preventing client-side exposure.
- **OpenAI-Compatible Model Routing:** Connect to custom OpenAI-compatible API providers and stream responses in real time.
- **Production Docker Setup:** Multi-stage `Dockerfile` configured for native `better-sqlite3` compilation, Prisma client generation, automatic database migrations on startup, and persistent volume storage.

## Tech Stack

- **Frontend & API:** Next.js (Standalone output), TypeScript, Tailwind CSS
- **AI Integration:** Vercel AI SDK (`ai`) with OpenAI-compatible providers
- **Database & ORM:** SQLite (`better-sqlite3`), Prisma v7 (`prisma7.config.ts`)
- **Containerization:** Docker & Docker Compose

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)
- An OpenAI-compatible API key and endpoint URL (optional at startup; can be configured directly in the app UI)

## Getting Started with Docker

### 1. Configure Environment Variables (Optional)

Create a `.env` file in the project root if you want to provide default server-side credentials:

```env
OPENAI_API_KEY=your_api_key_here
OPENAI_BASE_URL=[your_api_key](your_api_key) 
'''


### 2. Build and Run the Container
Bash
docker compose up -d --build
If the image has already been built and you only need to start the container:

Bash
docker compose up -d
###3. Verify Startup Logs
Check that Prisma migrations and the Next.js server start cleanly:

Bash
docker compose logs -f
Once running, open your browser at:

Plaintext
http://localhost:3000
Container & Database Management
Action	Command	Description
Check status	docker compose ps	View running status of nova-ai-app
View logs	docker compose logs -f	Follow live application and migration logs
Restart service	docker compose restart	Restart the container while keeping SQLite data
Stop service	docker compose down	Stop and remove the container (preserves nova_sqlite_data volume)
Full reset	docker compose down -v	Remove the container and delete the SQLite volume
Architecture Notes
Database Persistence: The SQLite database file is stored at /app/data/prod.db inside the container and mounted to the named Docker volume nova_sqlite_data.

Automatic Migrations: On container startup, ./node_modules/.bin/prisma migrate deploy runs before node server.js so the schema is always up to date.

Native Dependencies: The deps build stage installs python3, make, and g++ on node:22-alpine to compile better-sqlite3 cleanly.