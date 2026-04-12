import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { CreateClauseSchema, UpdateClauseSchema, CreateVersionSchema } from '../types/schemas';
import { hashClauseContent } from '../utils/hash';
import { createAuditEvent } from '../services/auditService';

export const clauseRouter = Router({ mergeParams: true });
clauseRouter.use(authenticate);

// GET /contracts/:id/clauses
clauseRouter.get('/:id/clauses', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const clauses = await prisma.clause.findMany({
      where: { contractId: req.params.id },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
          include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
        },
        _count: { select: { versions: true, comments: true } },
      },
      orderBy: { orderIndex: 'asc' },
    });

    res.json({ success: true, data: clauses });
  } catch (err) {
    next(err);
  }
});

// POST /contracts/:id/clauses
clauseRouter.post('/:id/clauses', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = CreateClauseSchema.parse(req.body);

    // Get my branch name
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Not a party to this contract', 403);

    // Get next order index
    const lastClause = await prisma.clause.findFirst({
      where: { contractId: req.params.id },
      orderBy: { orderIndex: 'desc' },
    });
    const orderIndex = (lastClause?.orderIndex ?? -1) + 1;

    const contentHash = hashClauseContent(body.content);

    const clause = await prisma.clause.create({
      data: {
        contractId: req.params.id,
        title: body.title,
        orderIndex,
        status: 'in_progress',
        versions: {
          create: {
            branchName: myParty.branchName,
            versionNumber: 1,
            content: body.content,
            contentHash,
            authorId: req.user!.id,
            intentTag: body.intent_tag as any,
            intentNote: body.intent_note,
          },
        },
      },
      include: {
        versions: { include: { author: { select: { id: true, fullName: true } } } },
      },
    });

    await createAuditEvent({
      contractId: req.params.id,
      clauseId: clause.id,
      actorId: req.user!.id,
      eventType: 'clause_edit',
      description: `Clause "${clause.title}" created by ${req.user!.email}`,
      metadata: { clauseId: clause.id, versionNumber: 1, intentTag: body.intent_tag },
    });

    res.status(201).json({ success: true, data: clause });
  } catch (err) {
    next(err);
  }
});

// GET /contracts/:id/clauses/:clauseId
clauseRouter.get('/:id/clauses/:clauseId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const clause = await prisma.clause.findFirst({
      where: { id: req.params.clauseId, contractId: req.params.id },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
          include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
        },
      },
    });
    if (!clause) throw createError('Clause not found', 404);
    res.json({ success: true, data: clause });
  } catch (err) {
    next(err);
  }
});

// PATCH /contracts/:id/clauses/:clauseId
clauseRouter.patch('/:id/clauses/:clauseId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = UpdateClauseSchema.parse(req.body);
    const clause = await prisma.clause.update({
      where: { id: req.params.clauseId },
      data: {
        ...(body.title && { title: body.title }),
        ...(body.order_index !== undefined && { orderIndex: body.order_index }),
        ...(body.status && { status: body.status as any }),
      },
    });
    res.json({ success: true, data: clause });
  } catch (err) {
    next(err);
  }
});

// DELETE /contracts/:id/clauses/:clauseId
// Removes all versions of this clause on the caller's current branch only. Other branches keep
// their versions. The Clause row is deleted only when no versions remain (subject to blockers).
clauseRouter.delete('/:id/clauses/:clauseId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const clause = await prisma.clause.findFirst({
      where: { id: req.params.clauseId, contractId: req.params.id },
      select: { id: true, title: true },
    });
    if (!clause) throw createError('Clause not found', 404);

    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Active party record not found', 404);

    const branchName = myParty.branchName;

    const versionsOnBranch = await prisma.clauseVersion.findMany({
      where: { clauseId: clause.id, branchName },
      select: { id: true },
    });

    if (versionsOnBranch.length === 0) {
      throw createError('This clause has no version on your current branch', 404);
    }

    const versionIds = versionsOnBranch.map((v) => v.id);
    const totalVersionRows = await prisma.clauseVersion.count({ where: { clauseId: clause.id } });
    const willRemoveAllVersions = versionIds.length === totalVersionRows;

    if (willRemoveAllVersions) {
      const [conflictCount, obligationCount, auditEventCount] = await prisma.$transaction([
        prisma.conflict.count({ where: { clauseId: clause.id } }),
        prisma.obligation.count({ where: { clauseId: clause.id } }),
        prisma.auditEvent.count({ where: { clauseId: clause.id } }),
      ]);

      const blockers: string[] = [];
      if (conflictCount > 0) {
        blockers.push(`${conflictCount} conflict${conflictCount === 1 ? '' : 's'}`);
      }
      if (obligationCount > 0) {
        blockers.push(`${obligationCount} obligation${obligationCount === 1 ? '' : 's'}`);
      }
      if (auditEventCount > 0) {
        blockers.push(`${auditEventCount} audit entr${auditEventCount === 1 ? 'y' : 'ies'}`);
      }

      if (blockers.length > 0) {
        throw createError(
          `This clause cannot be fully deleted yet because it is still referenced by ${blockers.join(', ')}. Remove or resolve those references first.`,
          409
        );
      }
    }

    await prisma.$transaction([
      prisma.conflict.deleteMany({
        where: {
          OR: [{ versionAId: { in: versionIds } }, { versionBId: { in: versionIds } }],
        },
      }),
      prisma.comment.deleteMany({
        where: { clauseVersionId: { in: versionIds } },
      }),
      prisma.clauseVersion.deleteMany({
        where: { clauseId: clause.id, branchName },
      }),
    ]);

    const remainingVersions = await prisma.clauseVersion.count({
      where: { clauseId: clause.id },
    });

    if (remainingVersions > 0) {
      res.json({
        success: true,
        data: {
          message: 'Clause removed from this branch',
          removedFromBranchOnly: true,
          branchName,
        },
      });
      return;
    }

    await prisma.clause.delete({ where: { id: req.params.clauseId } });
    res.json({
      success: true,
      data: { message: 'Clause deleted', removedFromBranchOnly: false },
    });
  } catch (err) {
    next(err);
  }
});

// POST /contracts/:id/clauses/:clauseId/versions
clauseRouter.post('/:id/clauses/:clauseId/versions', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = CreateVersionSchema.parse(req.body);

    // Get my branch
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Not a party to this contract', 403);

    // Enforce branch ownership
    if (myParty.roleInContract !== 'moderator') {
      if (body.branch_name !== myParty.branchName) {
        throw createError('You can only create versions on your active working branch.', 403);
      }
    }

    // Get next version number for this clause+branch
    const lastVersion = await prisma.clauseVersion.findFirst({
      where: { clauseId: req.params.clauseId, branchName: body.branch_name },
      orderBy: { versionNumber: 'desc' },
    });
    const versionNumber = (lastVersion?.versionNumber ?? 0) + 1;

    const contentHash = hashClauseContent(body.content);

    const version = await prisma.clauseVersion.create({
      data: {
        clauseId: req.params.clauseId,
        branchName: body.branch_name,
        versionNumber,
        content: body.content,
        contentHash,
        authorId: req.user!.id,
        intentTag: body.intent_tag as any,
        intentNote: body.intent_note,
        isOfflineCommit: body.is_offline_commit ?? false,
        offlineCreatedAt: body.offline_created_at ? new Date(body.offline_created_at) : null,
        syncedAt: body.is_offline_commit ? new Date() : null,
      },
      include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
    });

    // Update clause status
    await prisma.clause.update({
      where: { id: req.params.clauseId },
      data: { status: 'in_progress', agreedByPartyIds: [] },
    });

    await createAuditEvent({
      contractId: req.params.id,
      clauseId: req.params.clauseId,
      actorId: req.user!.id,
      eventType: 'clause_edit',
      description: `Version ${versionNumber} of clause saved by ${req.user!.email} on branch "${body.branch_name}"`,
      metadata: { versionId: version.id, versionNumber, intentTag: body.intent_tag, isOffline: body.is_offline_commit },
    });

    res.status(201).json({ success: true, data: version });
  } catch (err) {
    next(err);
  }
});

// GET /contracts/:id/clauses/:clauseId/versions
clauseRouter.get('/:id/clauses/:clauseId/versions', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const branch = req.query.branch as string | undefined;

    const versions = await prisma.clauseVersion.findMany({
      where: {
        clauseId: req.params.clauseId,
        ...(branch && { branchName: branch }),
        OR: [
          { intentNote: null },
          { intentNote: { not: { startsWith: 'Conflict resolved:' } } },
        ],
      },
      include: { author: { select: { id: true, fullName: true, avatarUrl: true } } },
      orderBy: { versionNumber: 'desc' },
    });

    res.json({ success: true, data: versions });
  } catch (err) {
    next(err);
  }
});

// POST /contracts/:id/clauses/:clauseId/versions/:versionId/restore
clauseRouter.post(
  '/:id/clauses/:clauseId/versions/:versionId/restore',
  requireContractAccess,
  async (req: AuthRequest, res, next) => {
    try {
      const original = await prisma.clauseVersion.findUnique({ where: { id: req.params.versionId } });
      if (!original) throw createError('Version not found', 404);

      const myParty = await prisma.contractParty.findFirst({
        where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
      });
      if (!myParty) throw createError('Not a party', 403);

      const lastVersion = await prisma.clauseVersion.findFirst({
        where: { clauseId: req.params.clauseId, branchName: myParty.branchName },
        orderBy: { versionNumber: 'desc' },
      });
      const versionNumber = (lastVersion?.versionNumber ?? 0) + 1;

      const restored = await prisma.clauseVersion.create({
        data: {
          clauseId: req.params.clauseId,
          branchName: myParty.branchName,
          versionNumber,
          content: original.content,
          contentHash: original.contentHash,
          authorId: req.user!.id,
          intentTag: 'other',
          intentNote: `Restored from version ${original.versionNumber}`,
        },
      });

      await createAuditEvent({
        contractId: req.params.id,
        clauseId: req.params.clauseId,
        actorId: req.user!.id,
        eventType: 'version_restore',
        description: `Version ${original.versionNumber} restored by ${req.user!.email}`,
        metadata: { restoredVersionId: original.id, newVersionId: restored.id },
      });

      res.json({ success: true, data: restored });
    } catch (err) {
      next(err);
    }
  }
);

// POST /contracts/:id/clauses/:clauseId/agree
clauseRouter.post('/:id/clauses/:clauseId/agree', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Not a party', 403);

    const clause = await prisma.clause.findUnique({ where: { id: req.params.clauseId } });
    if (!clause) throw createError('Clause not found', 404);

    const alreadyAgreed = clause.agreedByPartyIds.includes(myParty.id);
    if (alreadyAgreed) throw createError('You have already agreed to this clause', 400);

    const newAgreedByPartyIds = [...clause.agreedByPartyIds, myParty.id];

    // Get total active parties count
    const totalParties = await prisma.contractParty.count({
      where: { contractId: req.params.id, status: 'active' },
    });
    const allAgreed = newAgreedByPartyIds.length >= totalParties;

    const updated = await prisma.clause.update({
      where: { id: req.params.clauseId },
      data: {
        agreedByPartyIds: newAgreedByPartyIds,
        status: allAgreed ? 'agreed' : 'in_progress',
        agreedAt: allAgreed ? new Date() : null,
      },
    });

    await createAuditEvent({
      contractId: req.params.id,
      clauseId: req.params.clauseId,
      actorId: req.user!.id,
      eventType: 'clause_agree',
      description: `${req.user!.email} agreed to clause "${clause.title}"`,
      metadata: { partyId: myParty.id, allAgreed },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});
