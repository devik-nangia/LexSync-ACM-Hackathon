# Deploying LexSync (Vercel Frontend + Render Backend)

This guide deploys:
- `frontend/` to Vercel (static Vite build)
- `backend/` to Render (Node/Express + Prisma)

## 1) Prereqs

- A PostgreSQL database (Render Postgres is fine)
- (Optional) Google Gemini API key if you want AI features

## 2) Deploy Backend to Render

### Create the Render service

1. In Render, create a **Web Service** from your GitHub repo.
2. Set **Root Directory**: `backend`
3. Set **Environment**: `Node`
4. Set **Build Command**:
   - `npm install && npm run build`
5. Set **Start Command**:
   - `npm start`

### Configure Render environment variables

Set these in Render -> Environment:

- `NODE_ENV=production`
- `DATABASE_URL=<your postgres connection string>`
- `JWT_ACCESS_SECRET=<long random string>`
- `JWT_ACCESS_EXPIRY=15m` (optional)
- `FRONTEND_URL=<your Vercel production URL>` (example: `https://lexsync.vercel.app`)
  - If you have multiple allowed origins, use `FRONTEND_URLS` as comma-separated values.
- `REFRESH_COOKIE_SAMESITE=none`
- `GEMINI_API_KEY=<optional>`

Notes:
- The backend health check is `GET /health`.
- Auth refresh uses an `httpOnly` cookie. With Vercel + Render on different domains, you need `REFRESH_COOKIE_SAMESITE=none` in production.

### Run Prisma migrations

After the first deploy, run:
- `npx prisma migrate deploy`

How you run it depends on your setup:
- If Render offers a shell/console: run it there in the `backend` working directory.
- Or run it locally with `DATABASE_URL` pointed at the Render database.

## 3) Deploy Frontend to Vercel

1. In Vercel, import the same GitHub repo.
2. Set **Root Directory**: `frontend`
3. Framework preset: **Vite**

### Vercel environment variables

In Vercel -> Project Settings -> Environment Variables:

- `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`

Redeploy after setting env vars.

## 4) Verify End-to-End

1. Open the Vercel site.
2. Register/login.
3. Create a contract, add/edit a clause, confirm saves work.
4. Test refresh token flow:
   - wait for the access token to expire (default 15m) and confirm requests still succeed via `/auth/refresh`.

## 5) Recommended (Custom Domains)

For the smoothest cookie behavior and fewer browser edge cases:
- Frontend: `app.yourdomain.com` (Vercel)
- Backend: `api.yourdomain.com` (Render)

Then set `FRONTEND_URL=https://app.yourdomain.com` in Render.
