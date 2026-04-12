import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth';
import { contractRouter } from './routes/contracts';
import { exportImportRouter } from './routes/exportImport';
import { clauseRouter } from './routes/clauses';
import { diffRouter } from './routes/diff';
import { aiRouter } from './routes/ai';
import { syncRouter } from './routes/sync';
import { auditRouter } from './routes/audit';
import { obligationRouter } from './routes/obligations';
import { mergeRequestRouter } from './routes/mergeRequests';
import { templateRouter } from './routes/templates';

const app = express();
const PORT = process.env.PORT || 3000;

// Render (and most PaaS) sit behind a proxy/load balancer. Trusting the proxy
// ensures Express uses the correct protocol/IP information.
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security middleware
app.use(helmet());

function parseAllowedOrigins() {
  const raw = [
    process.env.FRONTEND_URL,
    process.env.FRONTEND_URLS,
    process.env.CORS_ORIGINS,
  ]
    .filter(Boolean)
    .join(',');

  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

const allowedOrigins = new Set(parseAllowedOrigins());
const allowAnyVercelApp = (process.env.ALLOW_VERCEL_APP_ORIGINS || '').toLowerCase() === 'true';

function isAllowedOrigin(origin: string | undefined) {
  if (!origin) return true; // non-browser clients (curl/postman)
  if (origin.startsWith('http://localhost:')) return true;
  if (allowedOrigins.has(origin)) return true;
  if (allowAnyVercelApp) {
    try {
      const url = new URL(origin);
      if (url.hostname.endsWith('.vercel.app')) return true;
    } catch {
      // ignore invalid origin
    }
  }
  return false;
}

app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) callback(null, true);
    else callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Logging
app.use(morgan('combined', {
  stream: { write: (message) => logger.http(message.trim()) },
}));

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { success: false, error: 'Too many requests, please try again later.' },
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { success: false, error: 'Too many requests, please try again later.' },
});

if (process.env.NODE_ENV !== 'development') {
  app.use('/api/v1/auth', authLimiter);
  app.use('/api/v1', generalLimiter);
}

// Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/contracts', exportImportRouter);
app.use('/api/v1/contracts', contractRouter);
app.use('/api/v1/contracts', clauseRouter);
app.use('/api/v1/contracts', mergeRequestRouter);
app.use('/api/v1/contracts', auditRouter);
app.use('/api/v1/contracts', obligationRouter);
app.use('/api/v1/diff', diffRouter);
app.use('/api/v1/ai', aiRouter);
app.use('/api/v1/sync', syncRouter);
app.use('/api/v1/obligations', obligationRouter);
app.use('/api/v1/templates', templateRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

// Error handler (must be last)
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`LexSync API running on http://localhost:${PORT}`);
});

export default app;
