# LexSync Setup Guide (Windows + macOS)

This guide walks you through setting up LexSync locally. The project is split into:
- `frontend/` (React + Vite)
- `backend/` (Node.js/Express + Prisma)

## Prerequisites

Install these first:
- **Node.js**: v18+ (v20+ recommended)
- **PostgreSQL**: v14+
- **Redis**: v6+

You can run Postgres + Redis either:
- natively (recommended if you already have them), or
- via Docker (recommended for a clean, reproducible setup)

### macOS (Homebrew)

```bash
brew update
brew install node postgresql@16 redis

# Start services
brew services start postgresql@16
brew services start redis
```

### Windows

Install Node.js (LTS) from nodejs.org.

For Postgres + Redis you can use either:
- native installers (Postgres installer + Redis via WSL or a native Redis build), or
- Docker Desktop

## Getting Started

1. **Open the project folder** in your terminal:
   ```bash
   cd LexSync
   ```

## Backend Setup

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Rename `.env.example` to `.env` and fill in your details:
   ```bash
   cp .env.example .env
   ```
   Windows PowerShell alternative:
   ```powershell
   Copy-Item .env.example .env
   ```
   **Important bindings to check in `.env`:**
   - `DATABASE_URL`: Ensure this points to your running PostgreSQL instance.
   - `REDIS_URL`: Ensure this points to your running Redis instance.
   - API Keys: Provide your Google Gemini API key (`GEMINI_API_KEY`) and Sendgrid API Key (`SENDGRID_API_KEY`) if you want AI and email features to work locally.

4. **Initialize the Database:**
   Generate the Prisma client and run migrations against your PostgreSQL database:
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

5. **(Optional) Load Dummy Data (Demo Contract):**

LexSync includes **built-in templates in code**, so you will see templates in the UI without any DB seeding.

If you want a full demo contract (many clauses) in your local database for quicker testing:

1) Start backend + frontend and register a user in the UI first.
2) Then run the seed script from a second backend terminal:

macOS/Linux:
```bash
cd backend
SEED_USER_EMAIL="you@example.com" npm run seed:demo
```

Windows PowerShell:
```powershell
cd backend
$env:SEED_USER_EMAIL="you@example.com"; npm run seed:demo
```

Optional (choose a specific built-in template):

macOS/Linux:
```bash
SEED_USER_EMAIL="you@example.com" SEED_TEMPLATE_TITLE="Mutual Non-Disclosure Agreement (NDA)" npm run seed:demo
```

Windows PowerShell:
```powershell
$env:SEED_USER_EMAIL="you@example.com"; $env:SEED_TEMPLATE_TITLE="Mutual Non-Disclosure Agreement (NDA)"; npm run seed:demo
```

6. **Start the API Server:**
   ```bash
   npm run dev
   ```
   *The backend will now be running on `http://localhost:3000` (or whatever `PORT` you specified in `.env`).*

## Frontend Setup

1. **Open a new terminal window** and navigate to the frontend directory from the root:
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   If your API server is running on a different port, you may need to configure the API URL by creating a `.env` file in the `frontend` directory:
   ```bash
   VITE_API_BASE_URL=http://localhost:3000/api/v1
   ```

4. **Start the Development Server:**
   ```bash
   npm run dev
   ```

## Running the Complete App
Once both the frontend and backend servers are running:
- **Backend API** is accessible at: `http://localhost:3000`
- **Frontend UI** is accessible at: `http://localhost:5173`

You should now be able to open your browser to the frontend URL to start using LexSync!
