import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { hashAuditEvent } from '../utils/hash';

export const auditRouter = Router({ mergeParams: true });
auditRouter.use(authenticate);

// GET /contracts/:id/audit
auditRouter.get('/:id/audit', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;
    const eventType = req.query.event_type as string | undefined;
    const actorId = req.query.actor_id as string | undefined;
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;

    const [events, total] = await Promise.all([
      prisma.auditEvent.findMany({
        where: {
          contractId: req.params.id,
          ...(eventType && { eventType: eventType as any }),
          ...(actorId && { actorId }),
          ...(from || to ? {
            createdAt: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          } : {}),
        },
        include: {
          actor: { select: { id: true, fullName: true, role: true, avatarUrl: true } },
          clause: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.auditEvent.count({ where: { contractId: req.params.id } }),
    ]);

    res.json({
      success: true,
      data: events,
      meta: { total, pages: Math.ceil(total / limit), page, limit },
    });
  } catch (err) { next(err); }
});

// GET /contracts/:id/audit/verify
auditRouter.get('/:id/audit/verify', requireContractAccess, async (_req: AuthRequest, res, next) => {
  try {
    const events = await prisma.auditEvent.findMany({
      where: { contractId: _req.params.id },
      orderBy: { createdAt: 'asc' },
    });

    let valid = true;
    let firstFailAt: number | null = null;
    const verifiedCount = { passed: 0, failed: 0 };

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const recomputed = hashAuditEvent({
        eventType: ev.eventType,
        actorId: ev.actorId,
        contractId: ev.contractId,
        clauseId: ev.clauseId,
        timestamp: ev.createdAt.toISOString(),
        metadata: ev.metadata as object,
        previousHash: ev.previousHash,
      });

      if (recomputed !== ev.eventHash) {
        valid = false;
        firstFailAt = i;
        verifiedCount.failed++;
      } else {
        verifiedCount.passed++;
      }
    }

    res.json({
      success: true,
      data: {
        valid,
        total_events: events.length,
        verified: verifiedCount.passed,
        failed: verifiedCount.failed,
        first_failure_index: firstFailAt,
        message: valid
          ? `All ${events.length} records verified successfully`
          : `Integrity failure detected at record ${firstFailAt}`,
      },
    });
  } catch (err) { next(err); }
});
