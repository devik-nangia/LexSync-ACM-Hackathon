import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { CreateMergeRequestSchema, UpdateMergeRequestSchema, ResolveConflictSchema } from '../types/schemas';
import { createAuditEvent } from '../services/auditService';

export const mergeRequestRouter = Router({ mergeParams: true });
mergeRequestRouter.use(authenticate);

// GET /contracts/:id/merge-requests
mergeRequestRouter.get('/:id/merge-requests', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const mrs = await prisma.mergeRequest.findMany({
      where: { contractId: req.params.id },
      include: {
        submitter: { select: { id: true, fullName: true, email: true } },
        _count: { select: { conflicts: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: mrs });
  } catch (err) { next(err); }
});

// POST /contracts/:id/merge-requests
mergeRequestRouter.post('/:id/merge-requests', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = CreateMergeRequestSchema.parse(req.body);

    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Not a party', 403);
    if (
      body.from_branch !== myParty.branchName &&
      body.to_branch !== myParty.branchName &&
      myParty.roleInContract !== 'moderator'
    ) {
      throw createError('You must be a moderator or actively on one of the involved branches to create a merge request', 403);
    }

    const mr = await prisma.mergeRequest.create({
      data: {
        contractId: req.params.id,
        title: body.title,
        fromBranch: body.from_branch,
        toBranch: body.to_branch,
        submittedBy: req.user!.id,
      },
      include: { submitter: { select: { id: true, fullName: true, email: true } } },
    });

    // Detect conflicts: clauses that differ between from_branch and to_branch
    const clauses = await prisma.clause.findMany({ 
      where: { 
        contractId: req.params.id,
        ...(body.clause_id && { id: body.clause_id }),
      } 
    });
    for (const clause of clauses) {
      const [vA, vB] = await Promise.all([
        prisma.clauseVersion.findFirst({
          where: { clauseId: clause.id, branchName: body.from_branch },
          orderBy: { versionNumber: 'desc' },
        }),
        prisma.clauseVersion.findFirst({
          where: { clauseId: clause.id, branchName: body.to_branch },
          orderBy: { versionNumber: 'desc' },
        }),
      ]);

      if (vA && vB && vA.contentHash !== vB.contentHash) {
        await prisma.conflict.create({
          data: {
            mergeRequestId: mr.id,
            clauseId: clause.id,
            versionAId: vA.id,
            versionBId: vB.id,
          },
        });
        await prisma.clause.update({ where: { id: clause.id }, data: { status: 'conflict' } });
      }
    }

    await createAuditEvent({
      contractId: req.params.id,
      actorId: req.user!.id,
      eventType: 'merge_submit',
      description: `${req.user!.email} submitted merge request "${body.title}" from ${body.from_branch} → ${body.to_branch}`,
      metadata: { mergeRequestId: mr.id },
    });

    res.status(201).json({ success: true, data: mr });
  } catch (err) { next(err); }
});

// GET /contracts/:id/merge-requests/:mrId
mergeRequestRouter.get('/:id/merge-requests/:mrId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const mr = await prisma.mergeRequest.findUnique({
      where: { id: req.params.mrId },
      include: {
        submitter: { select: { id: true, fullName: true, email: true } },
        conflicts: {
          include: {
            clause: true,
            versionA: { include: { author: { select: { id: true, fullName: true } } } },
            versionB: { include: { author: { select: { id: true, fullName: true } } } },
          },
        },
      },
    });
    if (!mr) throw createError('Merge request not found', 404);
    res.json({ success: true, data: mr });
  } catch (err) { next(err); }
});

// PATCH /contracts/:id/merge-requests/:mrId  (approve/reject)
mergeRequestRouter.patch('/:id/merge-requests/:mrId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = UpdateMergeRequestSchema.parse(req.body);

    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty || myParty.roleInContract !== 'moderator') {
      throw createError('Only moderators can update merge requests', 403);
    }

    const existingMr = await prisma.mergeRequest.findUnique({
      where: { id: req.params.mrId },
    });
    if (!existingMr) throw createError('Merge request not found', 404);

    if (body.status === 'approved' || body.status === 'merged') {
      const openConflicts = await prisma.conflict.count({
        where: { mergeRequestId: req.params.mrId, status: 'open' },
      });
      if (openConflicts > 0) throw createError(`Cannot approve: ${openConflicts} conflict(s) still unresolved`, 400);
    }

    if (body.status === 'merged') {
      const conflicts = await prisma.conflict.findMany({
        where: { mergeRequestId: req.params.mrId },
        select: { clauseId: true, resolutionContent: true, resolutionType: true, status: true },
      });
      const conflictsByClauseId = new Map(conflicts.map((conflict) => [conflict.clauseId, conflict]));

      const clauses = await prisma.clause.findMany({
        where: { contractId: req.params.id },
        select: { id: true },
      });

      for (const clause of clauses) {
        const [fromVersion, toVersion] = await Promise.all([
          prisma.clauseVersion.findFirst({
            where: {
              clauseId: clause.id,
              branchName: existingMr.fromBranch,
              OR: [
                { intentNote: null },
                { intentNote: { not: { startsWith: 'Conflict resolved:' } } },
              ],
            },
            orderBy: { versionNumber: 'desc' },
          }),
          prisma.clauseVersion.findFirst({
            where: {
              clauseId: clause.id,
              branchName: existingMr.toBranch,
              OR: [
                { intentNote: null },
                { intentNote: { not: { startsWith: 'Conflict resolved:' } } },
              ],
            },
            orderBy: { versionNumber: 'desc' },
          }),
        ]);

        const resolvedConflict = conflictsByClauseId.get(clause.id);
        const resolutionContent = resolvedConflict?.resolutionContent;

        let contentToMerge = fromVersion?.content;
        let intentTag = fromVersion?.intentTag;
        let intentNote = `Merged from ${existingMr.fromBranch} via merge request "${existingMr.title}"`;

        if (resolvedConflict) {
          if (resolvedConflict.status !== 'resolved' || !resolutionContent) {
            throw createError(`Conflict for clause ${clause.id} must be resolved before merge`, 400);
          }
          contentToMerge = resolutionContent;
          intentTag = 'other';
          intentNote = `Merged resolved conflict from ${existingMr.fromBranch} via merge request "${existingMr.title}" using ${resolvedConflict.resolutionType}`;
        }

        if (!contentToMerge) continue;

        const { hashClauseContent } = await import('../utils/hash');
        const mergedContentHash = hashClauseContent(contentToMerge);
        if (toVersion && toVersion.contentHash === mergedContentHash) continue;

        const nextVersionNumber = (toVersion?.versionNumber ?? 0) + 1;

        await prisma.clauseVersion.create({
          data: {
            clauseId: clause.id,
            branchName: existingMr.toBranch,
            versionNumber: nextVersionNumber,
            content: contentToMerge,
            contentHash: mergedContentHash,
            authorId: req.user!.id,
            intentTag: intentTag || 'other',
            intentNote,
          },
        });

        await prisma.clause.update({
          where: { id: clause.id },
          data: { status: 'in_progress', agreedByPartyIds: [] },
        });
      }
    }

    const mr = await prisma.mergeRequest.update({
      where: { id: req.params.mrId },
      data: {
        status: body.status as any,
        resolvedAt: ['approved', 'rejected', 'merged'].includes(body.status) ? new Date() : undefined,
      },
    });

    const eventType = (body.status === 'approved' || body.status === 'merged')
      ? 'merge_approve'
      : body.status === 'rejected'
        ? 'merge_reject'
        : 'merge_submit';
    await createAuditEvent({
      contractId: req.params.id,
      actorId: req.user!.id,
      eventType: eventType as any,
      description: `Merge request ${body.status} by ${req.user!.email}`,
      metadata: { mergeRequestId: mr.id, status: body.status },
    });

    res.json({ success: true, data: mr });
  } catch (err) { next(err); }
});

// GET /contracts/:id/merge-requests/:mrId/conflicts
mergeRequestRouter.get('/:id/merge-requests/:mrId/conflicts', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const conflicts = await prisma.conflict.findMany({
      where: { mergeRequestId: req.params.mrId },
      include: {
        clause: true,
        versionA: { include: { author: { select: { id: true, fullName: true } } } },
        versionB: { include: { author: { select: { id: true, fullName: true } } } },
        resolver: { select: { id: true, fullName: true } },
      },
    });
    res.json({ success: true, data: conflicts });
  } catch (err) { next(err); }
});

// POST /contracts/:id/merge-requests/:mrId/conflicts/:conflictId/resolve
mergeRequestRouter.post(
  '/:id/merge-requests/:mrId/conflicts/:conflictId/resolve',
  requireContractAccess,
  async (req: AuthRequest, res, next) => {
    try {
      const body = ResolveConflictSchema.parse(req.body);

      const conflict = await prisma.conflict.findUnique({
        where: { id: req.params.conflictId },
        include: { versionA: true, versionB: true, clause: true },
      });
      if (!conflict) throw createError('Conflict not found', 404);
      if (conflict.status === 'resolved') throw createError('Conflict already resolved', 400);

      let resolvedContent = body.resolution_content;
      if (body.resolution_type === 'accept_a') resolvedContent = conflict.versionA.content;
      if (body.resolution_type === 'accept_b') resolvedContent = conflict.versionB.content;
      if (body.resolution_type === 'ai_suggestion') resolvedContent = conflict.aiSuggestion ?? '';

      if (!resolvedContent) throw createError('Resolution content required', 400);

      const mr = await prisma.mergeRequest.findUnique({ where: { id: req.params.mrId } });
      if (!mr) throw createError('Merge request not found', 404);

      await prisma.clauseVersion.deleteMany({
        where: {
          clauseId: conflict.clauseId,
          branchName: mr.toBranch,
          intentNote: { startsWith: 'Conflict resolved:' },
        },
      });

      const updated = await prisma.conflict.update({
        where: { id: req.params.conflictId },
        data: {
          status: 'resolved',
          resolutionType: body.resolution_type as any,
          resolutionContent: resolvedContent,
          resolvedBy: req.user!.id,
          resolvedAt: new Date(),
        },
      });

      await createAuditEvent({
        contractId: req.params.id,
        clauseId: conflict.clauseId,
        actorId: req.user!.id,
        eventType: 'conflict_resolve',
        description: `Conflict resolved by ${req.user!.email} using "${body.resolution_type}"`,
        metadata: { conflictId: conflict.id, resolutionType: body.resolution_type },
      });

      res.json({ success: true, data: updated });
    } catch (err) { next(err); }
  }
);
