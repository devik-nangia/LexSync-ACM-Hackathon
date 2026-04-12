import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { createError } from './errorHandler';
import { prisma } from '../lib/prisma';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export async function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw createError('No token provided', 401);
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_ACCESS_SECRET!;
    const payload = jwt.verify(token, secret) as { id: string; email: string; role: string };

    // Verify user still exists
    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) throw createError('User not found', 401);

    req.user = { id: payload.id, email: payload.email, role: payload.role };
    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(createError('Invalid or expired token', 401));
    } else {
      next(err);
    }
  }
}

/** Verify user is a party to a contract */
export async function requireContractAccess(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const contractId = req.params.id || req.params.contractId;
    const userId = req.user!.id;

    const party = await prisma.contractParty.findFirst({
      where: { contractId, userId, status: 'active' },
    });

    if (!party) {
      // Check if user is admin
      if (req.user!.role === 'admin') return next();
      throw createError('Access denied: not a party to this contract', 403);
    }

    next();
  } catch (err) {
    next(err);
  }
}
