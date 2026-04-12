# LexSync Setup Guide

This guide will walk you through setting up LexSync from scratch on your local machine. The project is divided into a frontend (React/Vite) and a backend (Node.js/Express/Prisma).

## Prerequisites

Before you begin, ensure you have the following installed on your machine:
- **Node.js**: v18 or higher (v20+ recommended)
- **PostgreSQL**: v14 or higher (Running locally or via Docker)
- **Redis**: v6 or higher (Running locally or via Docker)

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

5. **Start the API Server:**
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
