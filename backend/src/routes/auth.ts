import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import {
  RegisterSchema,
  LoginSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from '../types/schemas';

export const authRouter = Router();

function isProd() {
  return process.env.NODE_ENV === 'production';
}

function getRefreshCookieSameSite(): 'strict' | 'lax' | 'none' {
  const configured = (process.env.REFRESH_COOKIE_SAMESITE || '').toLowerCase();
  if (configured === 'strict' || configured === 'lax' || configured === 'none') return configured as any;

  // Default that works for Vercel (frontend) + Render (backend) deployments:
  // the refresh token cookie must be sent in a third-party context.
  return isProd() ? 'none' : 'lax';
}

// POST /auth/register
authRouter.post('/register', async (req, res, next) => {
  try {
    const body = RegisterSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw createError('Email already in use', 409);

    const passwordHash = await bcrypt.hash(body.password, 12);

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        fullName: body.full_name,
        role: body.role as any,
      },
    });

    res.status(201).json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        role: user.role,
        created_at: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/login
authRouter.post('/login', async (req, res, next) => {
  try {
    const body = LoginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user) throw createError('Invalid email or password', 401);

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) throw createError('Invalid email or password', 401);

    // Update last seen
    await prisma.user.update({
      where: { id: user.id },
      data: { lastSeenAt: new Date() },
    });

    // Generate tokens
    const accessToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: (process.env.JWT_ACCESS_EXPIRY || '15m') as any }
    );

    const refreshTokenValue = uuidv4();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshTokenValue,
        expiresAt,
      },
    });

    // Set refresh token in httpOnly cookie
    res.cookie('refreshToken', refreshTokenValue, {
      httpOnly: true,
      secure: isProd(),
      sameSite: getRefreshCookieSameSite(),
      expires: expiresAt,
      path: '/api/v1/auth',
    });

    res.json({
      success: true,
      data: {
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.fullName,
          role: user.role,
          avatar_url: user.avatarUrl,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/refresh
authRouter.post('/refresh', async (req, res, next) => {
  try {
    const refreshTokenValue = req.cookies.refreshToken;
    if (!refreshTokenValue) throw createError('No refresh token', 401);

    const stored = await prisma.refreshToken.findUnique({
      where: { token: refreshTokenValue },
      include: { user: true },
    });

    if (!stored || stored.expiresAt < new Date()) {
      throw createError('Invalid or expired refresh token', 401);
    }

    const accessToken = jwt.sign(
      { id: stored.user.id, email: stored.user.email, role: stored.user.role },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: (process.env.JWT_ACCESS_EXPIRY || '15m') as any }
    );

    res.json({
      success: true,
      data: { accessToken },
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/logout
authRouter.post('/logout', async (req, res, next) => {
  try {
    const refreshTokenValue = req.cookies.refreshToken;
    if (refreshTokenValue) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshTokenValue } });
    }
    res.clearCookie('refreshToken', { path: '/api/v1/auth' });
    res.json({ success: true, data: { message: 'Logged out successfully' } });
  } catch (err) {
    next(err);
  }
});

// POST /auth/forgot-password
authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    ForgotPasswordSchema.parse(req.body);
    // In production, send email. For now, just return success to prevent email enumeration.
    res.json({
      success: true,
      data: { message: 'If that email exists, a reset link has been sent.' },
    });
  } catch (err) {
    next(err);
  }
});

// POST /auth/reset-password
authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const body = ResetPasswordSchema.parse(req.body);
    // Token validation would go here
    // For now return placeholder
    void body;
    res.json({ success: true, data: { message: 'Password reset successfully' } });
  } catch (err) {
    next(err);
  }
});

// GET /auth/me
authRouter.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id }
    });

    if (!user) throw createError('User not found', 404);

    res.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        role: user.role,
        avatar_url: user.avatarUrl,
        created_at: user.createdAt,
        last_seen_at: user.lastSeenAt,
      }
    });
  } catch (err) {
    next(err);
  }
});
