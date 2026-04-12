import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { SyncPushSchema } from '../types/schemas';
import { hashClauseContent } from '../utils/hash';
import { createAuditEvent } from '../services/auditService';
import { cloneBranchSnapshot } from '../services/branchSnapshot';

export const syncRouter = Router();
syncRouter.use(authenticate);

// POST /sync/push
syncRouter.post('/push', async (req: AuthRequest, res, next) => {
  try {
    const body = SyncPushSchema.parse(req.body);
    const results: any[] = [];
    const collisions: any[] = [];
    const tempClauseIdMap = new Map<string, string>();

    // New branch + offline clause_create / version_create: seed heads from the party's server branch.
    // Handling base_version_id mismatch caused by cloning is done inside the clause_version_create check.
    const createBranchKeys = new Set<string>();
    for (const op of body.operations) {
      const b = (op.branch_name || '').trim();
      if ((op.operation_type === 'clause_create' || op.operation_type === 'clause_version_create' || op.operation_type === 'clause_delete') && op.contract_id && b) {
        createBranchKeys.add(`${op.contract_id}::${b}`);
      }
    }

    for (const key of createBranchKeys) {
      const [contractId, targetBranch] = key.split('::') as [string, string];
      if (!contractId || !targetBranch) continue;

      const myParty = await prisma.contractParty.findFirst({
        where: { contractId, userId: req.user!.id, status: 'active' },
      });
      const sourceBranch = myParty?.branchName?.trim();
      if (!sourceBranch || targetBranch === sourceBranch) continue;

      const existing = await prisma.clauseVersion.count({
        where: { clause: { contractId }, branchName: targetBranch },
      });
      if (existing === 0) {
        await cloneBranchSnapshot(contractId, sourceBranch, targetBranch, req.user!.id);
      }
    }

    for (const op of body.operations) {
      try {
        if (op.operation_type === 'clause_create') {
          const payload = op.payload as any;

          const lastClause = await prisma.clause.findFirst({
            where: { contractId: op.contract_id },
            orderBy: { orderIndex: 'desc' },
          });

          const clause = await prisma.clause.create({
            data: {
              contractId: op.contract_id,
              title: payload.title,
              orderIndex: (lastClause?.orderIndex ?? -1) + 1,
              status: 'in_progress',
            },
          });

          const version = await prisma.clauseVersion.create({
            data: {
              clauseId: clause.id,
              branchName: op.branch_name,
              versionNumber: 1,
              content: payload.content,
              contentHash: hashClauseContent(payload.content),
              authorId: req.user!.id,
              intentTag: payload.intent_tag,
              intentNote: payload.intent_note,
              isOfflineCommit: true,
              offlineCreatedAt: new Date(op.created_at),
              syncedAt: new Date(),
            },
          });

          await createAuditEvent({
            contractId: op.contract_id,
            clauseId: clause.id,
            actorId: req.user!.id,
            eventType: 'clause_edit',
            description: `Offline clause "${payload.title}" synced`,
            metadata: { clauseId: clause.id, versionId: version.id, isOfflineCommit: true },
          });

          if (payload.clause_id) {
            tempClauseIdMap.set(payload.clause_id, clause.id);
          }

          results.push({ operation_id: op.id, status: 'synced', data: { clause, version } });

        } else if (op.operation_type === 'clause_version_create') {
          const payload = op.payload as any;
          const resolvedClauseId = tempClauseIdMap.get(payload.clause_id) || payload.clause_id;

          // Check for collision: does a newer version exist on same branch since base?
          const latestVersion = await prisma.clauseVersion.findFirst({
            where: { clauseId: resolvedClauseId, branchName: op.branch_name },
            orderBy: { versionNumber: 'desc' },
          });

          if (latestVersion && payload.base_version_id && latestVersion.id !== payload.base_version_id) {
            let isClonedBase = false;
            
            if (latestVersion.versionNumber === 1) {
               // Check if the offline base_version_id is actually the branch source we just cloned
               const offlineBaseVersion = await prisma.clauseVersion.findUnique({
                 where: { id: payload.base_version_id }
               });
               if (offlineBaseVersion && offlineBaseVersion.contentHash === latestVersion.contentHash) {
                   isClonedBase = true;
               }
            }

            if (!isClonedBase) {
              // Collision detected
              collisions.push({ operation_id: op.id, conflict_version: latestVersion });
              continue;
            }
          }

          const versionNumber = (latestVersion?.versionNumber ?? 0) + 1;
          const contentHash = hashClauseContent(payload.content);

          const version = await prisma.clauseVersion.create({
            data: {
              clauseId: resolvedClauseId,
              branchName: op.branch_name,
              versionNumber,
              content: payload.content,
              contentHash,
              authorId: req.user!.id,
              intentTag: payload.intent_tag,
              intentNote: payload.intent_note,
              isOfflineCommit: true,
              offlineCreatedAt: new Date(op.created_at),
              syncedAt: new Date(),
            },
          });

          await createAuditEvent({
            contractId: op.contract_id,
            clauseId: resolvedClauseId,
            actorId: req.user!.id,
            eventType: 'clause_edit',
            description: `Offline version synced (v${versionNumber})`,
            metadata: { versionId: version.id, isOfflineCommit: true },
          });

          results.push({ operation_id: op.id, status: 'synced', data: version });

        } else if (op.operation_type === 'clause_delete') {
          const payload = op.payload as { clause_id?: string };
          const branchName = op.branch_name;
          const resolvedClauseId = tempClauseIdMap.get(payload.clause_id || '') || payload.clause_id;

          if (!resolvedClauseId || !branchName) {
            results.push({ operation_id: op.id, status: 'failed', error: 'clause_delete missing clause_id or branch' });
            continue;
          }

          const clause = await prisma.clause.findFirst({
            where: { id: resolvedClauseId, contractId: op.contract_id },
            select: { id: true, title: true },
          });

          if (!clause) {
            results.push({ operation_id: op.id, status: 'synced', data: { message: 'Clause already removed' } });
            continue;
          }

          const versionsOnBranch = await prisma.clauseVersion.findMany({
            where: { clauseId: clause.id, branchName },
            select: { id: true },
          });

          if (versionsOnBranch.length === 0) {
            results.push({ operation_id: op.id, status: 'synced', data: { message: 'No version on branch' } });
            continue;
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
            if (conflictCount > 0) blockers.push(`${conflictCount} conflict${conflictCount === 1 ? '' : 's'}`);
            if (obligationCount > 0) blockers.push(`${obligationCount} obligation${obligationCount === 1 ? '' : 's'}`);
            if (auditEventCount > 0) blockers.push(`${auditEventCount} audit entr${auditEventCount === 1 ? 'y' : 'ies'}`);

            if (blockers.length > 0) {
              results.push({
                operation_id: op.id,
                status: 'failed',
                error: `Cannot fully delete clause while referenced by ${blockers.join(', ')}`,
              });
              continue;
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
            await createAuditEvent({
              contractId: op.contract_id,
              clauseId: clause.id,
              actorId: req.user!.id,
              eventType: 'clause_edit',
              description: `Offline sync: removed clause "${clause.title}" from branch "${branchName}"`,
              metadata: { clauseId: clause.id, branchName, isOfflineCommit: true },
            });
            results.push({
              operation_id: op.id,
              status: 'synced',
              data: { removedFromBranchOnly: true, branchName },
            });
          } else {
            await createAuditEvent({
              contractId: op.contract_id,
              clauseId: clause.id,
              actorId: req.user!.id,
              eventType: 'clause_edit',
              description: `Offline sync: deleted clause "${clause.title}"`,
              metadata: { clauseId: clause.id, isOfflineCommit: true },
            });
            await prisma.clause.delete({ where: { id: clause.id } });
            results.push({
              operation_id: op.id,
              status: 'synced',
              data: { removedFromBranchOnly: false },
            });
          }

        } else if (op.operation_type === 'clause_agree') {
          const payload = op.payload as any;
          const resolvedClauseId = tempClauseIdMap.get(payload.clause_id) || payload.clause_id;
          const myParty = await prisma.contractParty.findFirst({
            where: { contractId: op.contract_id, userId: req.user!.id, status: 'active' },
          });
          if (myParty) {
            const clause = await prisma.clause.findUnique({ where: { id: resolvedClauseId } });
            if (clause && !clause.agreedByPartyIds.includes(myParty.id)) {
              await prisma.clause.update({
                where: { id: resolvedClauseId },
                data: { agreedByPartyIds: [...clause.agreedByPartyIds, myParty.id] },
              });
            }
          }
          results.push({ operation_id: op.id, status: 'synced' });

        } else {
          results.push({ operation_id: op.id, status: 'skipped', reason: 'unsupported_operation_type' });
        }
      } catch (opErr: any) {
        results.push({ operation_id: op.id, status: 'failed', error: opErr.message });
      }
    }

    if (collisions.length > 0) {
      res.status(409).json({
        success: false,
        error: 'Collision detected',
        data: { results, collisions },
      });
    } else {
      res.json({ success: true, data: { results } });
    }
  } catch (err) { next(err); }
});

// GET /sync/pull
syncRouter.get('/pull', async (req: AuthRequest, res, next) => {
  try {
    const since = req.query.since as string;
    const contractIds = req.query.contract_ids ? 
      (req.query.contract_ids as string).split(',') : [];

    const sinceDate = since ? new Date(since) : new Date(Date.now() - 24 * 60 * 60 * 1000);

    // Get all accessible contracts for user
    const accessibleContracts = await prisma.contractParty.findMany({
      where: {
        userId: req.user!.id,
        status: 'active',
        ...(contractIds.length > 0 && { contractId: { in: contractIds } }),
      },
      select: { contractId: true },
    });
    const cids = accessibleContracts.map(p => p.contractId);

    const [newVersions, newConflicts, resolvedConflicts, auditEvents] = await Promise.all([
      prisma.clauseVersion.findMany({
        where: {
          clause: { contractId: { in: cids } },
          createdAt: { gt: sinceDate },
        },
        include: {
          author: { select: { id: true, fullName: true } },
          clause: { select: { id: true, title: true, contractId: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.conflict.findMany({
        where: {
          mergeRequest: { contractId: { in: cids } },
          status: 'open',
        },
        include: {
          clause: true,
          versionA: { include: { author: { select: { id: true, fullName: true } } } },
          versionB: { include: { author: { select: { id: true, fullName: true } } } },
        },
      }),
      prisma.conflict.findMany({
        where: {
          mergeRequest: { contractId: { in: cids } },
          status: 'resolved',
          resolvedAt: { gt: sinceDate },
        },
      }),
      prisma.auditEvent.findMany({
        where: { contractId: { in: cids }, createdAt: { gt: sinceDate } },
        orderBy: { createdAt: 'asc' },
        take: 100,
      }),
    ]);

    res.json({
      success: true,
      data: {
        new_versions: newVersions,
        new_conflicts: newConflicts,
        resolved_conflicts: resolvedConflicts,
        audit_events: auditEvents,
        synced_at: new Date().toISOString(),
      },
    });
  } catch (err) { next(err); }
});

// GET /sync/status
syncRouter.get('/status', async (req: AuthRequest, res, next) => {
  try {
    res.json({
      success: true,
      data: { status: 'online', user_id: req.user!.id, server_time: new Date().toISOString() },
    });
  } catch (err) { next(err); }
});

// POST /sync/resolve-collision
syncRouter.post('/resolve-collision', async (req: AuthRequest, res, next) => {
  try {
    const { operation_id, resolution } = req.body;
    // Placeholder — real implementation would re-apply operations with forced resolution
    res.json({ success: true, data: { operation_id, resolution, status: 'acknowledged' } });
  } catch (err) { next(err); }
});
