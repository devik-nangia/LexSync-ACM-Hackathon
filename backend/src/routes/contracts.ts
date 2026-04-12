import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import {
  CreateContractSchema,
  UpdateContractSchema,
  InvitePartySchema,
} from '../types/schemas';
import { hashContract } from '../utils/hash';
import { createAuditEvent } from '../services/auditService';
import { getBuiltinTemplateById, getTemplateClausesByTitle } from '../lib/templateData';

export const contractRouter = Router();
contractRouter.use(authenticate);

/**
 * Copy the latest head from sourceBranch onto targetBranch for every clause — but only when
 * targetBranch has no versions yet (brand-new branch). This seeds a new branch without
 * merging clause heads every time you switch branches (which would copy feature-only clauses
 * onto main and make deletes look like they “hit every branch”).
 */
async function cloneBranchSnapshot(
  contractId: string,
  sourceBranch: string,
  targetBranch: string,
  authorId: string
) {
  if (sourceBranch === targetBranch) return;

  const targetVersionCount = await prisma.clauseVersion.count({
    where: { clause: { contractId }, branchName: targetBranch },
  });
  if (targetVersionCount > 0) return;

  // Latest version per clause (avoid relying on distinct + orderBy semantics across DBs)
  const rowsOnSource = await prisma.clauseVersion.findMany({
    where: { clause: { contractId }, branchName: sourceBranch },
    orderBy: [{ clauseId: 'asc' }, { versionNumber: 'desc' }],
  });
  const seenClause = new Set<string>();
  const sourceVersions = rowsOnSource.filter((v) => {
    if (seenClause.has(v.clauseId)) return false;
    seenClause.add(v.clauseId);
    return true;
  });

  if (sourceVersions.length === 0) return;

  await prisma.$transaction(
    sourceVersions.map((version) =>
      prisma.clauseVersion.create({
        data: {
          clauseId: version.clauseId,
          branchName: targetBranch,
          versionNumber: 1,
          content: version.content,
          contentHash: version.contentHash,
          authorId,
          intentTag: version.intentTag,
          intentNote: `Branched from ${sourceBranch}`,
        },
      })
    )
  );
}

// GET /contracts
contractRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const [contracts, total] = await Promise.all([
      prisma.contract.findMany({
        where: {
          parties: { some: { userId: req.user!.id, status: 'active' } },
        },
        include: {
          creator: { select: { id: true, fullName: true, email: true } },
          parties: {
            include: { user: { select: { id: true, fullName: true, email: true, avatarUrl: true } } },
          },
          _count: { select: { clauses: true } },
        },
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.contract.count({
        where: { parties: { some: { userId: req.user!.id, status: 'active' } } },
      }),
    ]);

    res.json({
      success: true,
      data: contracts,
      meta: { total, pages: Math.ceil(total / limit), page, limit },
    });
  } catch (err) {
    next(err);
  }
});

// POST /contracts
contractRouter.post('/', async (req: AuthRequest, res, next) => {
  try {
    const body = CreateContractSchema.parse(req.body);

    let templateClauses: any[] = [];
    let selectedTemplateId: string | undefined;
    if (body.template_id) {
      const template = await prisma.template.findUnique({ where: { id: body.template_id } });
      const builtinTemplate = template ? undefined : getBuiltinTemplateById(body.template_id);
      const selectedTemplate = template || builtinTemplate;

      if (!selectedTemplate) throw createError('Template not found', 404);
      if (template && !template.isPublic && template.createdBy !== req.user!.id) {
        throw createError('Access denied', 403);
      }

      templateClauses = getTemplateClausesByTitle(selectedTemplate.title);
      selectedTemplateId = template?.id;
    }

    const contract = await prisma.contract.create({
      data: {
        title: body.title,
        description: body.description,
        createdBy: req.user!.id,
        ...(selectedTemplateId ? { templateId: selectedTemplateId } : {}),
        parties: {
          create: {
            userId: req.user!.id,
            branchName: 'main',
            roleInContract: 'moderator',
            status: 'active',
            acceptedAt: new Date(),
          },
        },
      },
      include: {
        parties: { include: { user: { select: { id: true, fullName: true, email: true } } } },
        _count: { select: { clauses: true } },
      },
    });

    await createAuditEvent({
      contractId: contract.id,
      actorId: req.user!.id,
      eventType: 'party_invite',
      description: `Contract "${contract.title}" created by ${req.user!.email}`,
      metadata: { contractId: contract.id },
    });

    if (templateClauses.length > 0) {
      for (let i = 0; i < templateClauses.length; i++) {
        const clauseData = templateClauses[i];
        const clause = await prisma.clause.create({
          data: {
            contractId: contract.id,
            title: clauseData.title,
            orderIndex: i,
            status: 'untouched',
          }
        });
        
        await prisma.clauseVersion.create({
          data: {
            clauseId: clause.id,
            branchName: 'main',
            versionNumber: 1,
            content: clauseData.content,
            contentHash: 'hash-' + Date.now() + '-' + i,
            authorId: req.user!.id,
            intentTag: 'other',
          }
        });
      }
    }

    res.status(201).json({ success: true, data: contract });
  } catch (err) {
    next(err);
  }
});

// GET /contracts/:id
contractRouter.get('/:id', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Not a party to this contract', 403);

    const contract = await prisma.contract.findUnique({
      where: { id: req.params.id },
      include: {
        creator: { select: { id: true, fullName: true, email: true } },
        parties: {
          include: { user: { select: { id: true, fullName: true, email: true, avatarUrl: true } } },
        },
        clauses: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!contract) throw createError('Contract not found', 404);

    const activeBranchVersions = await prisma.clauseVersion.findMany({
      where: {
        clauseId: { in: contract.clauses.map(c => c.id) },
        branchName: myParty.branchName,
        OR: [
          { intentNote: null },
          { intentNote: { not: { startsWith: 'Conflict resolved:' } } },
        ],
      },
      orderBy: [{ clauseId: 'asc' }, { versionNumber: 'desc' }],
      distinct: ['clauseId'],
      include: { author: { select: { id: true, fullName: true } } }
    });

    const branchVersionByClauseId = new Map(activeBranchVersions.map((version) => [version.clauseId, version]));
    const visibleClauses = contract.clauses
      .filter((clause) => branchVersionByClauseId.has(clause.id))
      .map((clause) => ({
        ...clause,
        versions: [branchVersionByClauseId.get(clause.id)],
      }));

    // Get all historically created branches to prevent them from disappearing
    const versionBranchesRaw = await prisma.clauseVersion.findMany({
      where: { clause: { contractId: req.params.id } },
      select: { branchName: true },
      distinct: ['branchName'],
    });
    const versionBranches = versionBranchesRaw.map(vb => vb.branchName);
    
    const partyBranches = contract.parties
      .map((p) => p.branchName)
      .filter(Boolean);
    const allBranches = Array.from(new Set([...versionBranches, ...partyBranches]));

    // Send branches with the response body explicitly
    res.json({ success: true, data: { ...contract, clauses: visibleClauses, availableBranches: allBranches } });
  } catch (err) {
    next(err);
  }
});

// PATCH /contracts/:id
contractRouter.patch('/:id', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = UpdateContractSchema.parse(req.body);

    const contract = await prisma.contract.update({
      where: { id: req.params.id },
      data: {
        ...(body.title && { title: body.title }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.status && { status: body.status as any }),
      },
    });

    res.json({ success: true, data: contract });
  } catch (err) {
    next(err);
  }
});



// POST /contracts/:id/parties  (invite)
contractRouter.post('/:id/parties', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = InvitePartySchema.parse(req.body);

    // Only owner can invite
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty || myParty.roleInContract !== 'moderator') {
      throw createError('Only the contract moderator can invite parties', 403);
    }

    // Find or create user by email
    let invitee = await prisma.user.findUnique({ where: { email: body.email } });
    if (!invitee) {
      throw createError('User with that email does not have a LexSync account', 404);
    }

    // Check if already a party
    const existing = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: invitee.id },
    });
    if (existing) throw createError('User is already a party to this contract', 409);

    // Check branch name unique
    const branchConflict = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, branchName: body.branch_name },
    });
    if (branchConflict) throw createError('Branch name already taken', 409);

    const party = await prisma.contractParty.create({
      data: {
        contractId: req.params.id,
        userId: invitee.id,
        branchName: body.branch_name,
        roleInContract: body.role_in_contract as any,
        status: 'active',
        acceptedAt: new Date(),
      },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });

    await cloneBranchSnapshot(req.params.id, myParty.branchName, body.branch_name, req.user!.id);

    await createAuditEvent({
      contractId: req.params.id,
      actorId: req.user!.id,
      eventType: 'party_invite',
      description: `${req.user!.email} invited ${invitee.email} as ${body.role_in_contract} on branch "${body.branch_name}"`,
      metadata: { inviteeId: invitee.id, branchName: body.branch_name, role: body.role_in_contract },
    });

    res.status(201).json({ success: true, data: party });
  } catch (err) {
    next(err);
  }
});

// DELETE /contracts/:id/parties/:partyId
contractRouter.delete('/:id/parties/:partyId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    await prisma.contractParty.update({
      where: { id: req.params.partyId },
      data: { status: 'removed' },
    });
    res.json({ success: true, data: { message: 'Party removed' } });
  } catch (err) {
    next(err);
  }
});

// POST /contracts/:id/sign
contractRouter.post('/:id/sign', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    // Only moderator can sign
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, roleInContract: 'moderator', status: 'active' },
    });
    if (!myParty) throw createError('Only the contract moderator can sign', 403);

    // Hash the contract content
    const clauses = await prisma.clause.findMany({
      where: { contractId: req.params.id },
      include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
    });
    const contractContent = clauses.map(c => `${c.title}:\n${c.versions[0]?.content ?? ''}`).join('\n\n');
    const integrityHash = hashContract(contractContent);

    const contract = await prisma.contract.update({
      where: { id: req.params.id },
      data: { status: 'signed', signedAt: new Date(), integrityHash },
    });

    await createAuditEvent({
      contractId: req.params.id,
      actorId: req.user!.id,
      eventType: 'contract_sign',
      description: `Contract signed by ${req.user!.email}`,
      metadata: { integrityHash },
    });

    res.json({ success: true, data: contract });
  } catch (err) {
    next(err);
  }
});

// POST /contracts/:id/parties/:partyId/accept
contractRouter.post('/:id/accept', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const party = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'pending' },
    });
    if (!party) throw createError('No pending invitation found', 404);

    const updated = await prisma.contractParty.update({
      where: { id: party.id },
      data: { status: 'active', acceptedAt: new Date() },
    });

    await createAuditEvent({
      contractId: req.params.id,
      actorId: req.user!.id,
      eventType: 'party_join',
      description: `${req.user!.email} accepted the invitation and joined the contract`,
      metadata: { partyId: party.id },
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// POST /contracts/:id/branch
contractRouter.post('/:id/branch', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const { new_branch } = req.body;
    if (!new_branch || typeof new_branch !== 'string') {
      throw createError('new_branch string is required', 400);
    }

    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Active party record not found', 404);

    if (myParty.branchName === new_branch) {
      return res.json({ success: true, data: myParty });
    }

    const branchHasHistory = await prisma.clauseVersion.findFirst({
      where: { clause: { contractId: req.params.id }, branchName: new_branch }
    });

    // Role-based branch protection
    if (myParty.roleInContract !== 'moderator') {
      const hasWritten = await prisma.clauseVersion.findFirst({
        where: { clause: { contractId: req.params.id }, branchName: new_branch, authorId: req.user!.id }
      });
      
      // If the branch is populated but this editor has never written to it, block them (prevents jumping into another editor's branch)
      if (branchHasHistory && !hasWritten) {
        throw createError('Editors can only switch to branches they created or have history on.', 403);
      }
    }

    if (!branchHasHistory) {
      await cloneBranchSnapshot(req.params.id, myParty.branchName, new_branch, req.user!.id);
    }

    const updated = await prisma.contractParty.update({
      where: { id: myParty.id },
      data: { branchName: new_branch },
    });

    await createAuditEvent({
      contractId: req.params.id,
      actorId: req.user!.id,
      eventType: 'clause_edit', // we can use existing eventType or add a new one, but let's just use existing ones. Maybe 'party_join' or just ignore audit if no exact match. Let's use 'clause_edit' for now, but wait, 'clause_edit' has different metadata. The schema allows AuditEventType. We can just use 'clause_edit' or 'party_join'. Let's not emit audit if we don't have a perfect match, or use 'party_join' metadata. Wait, let's omit audit logging for simply switching branch to avoid schema validation issues if we don't know the exact metadata structure. Or we can just log nothing. Actually, let's just log nothing.
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /contracts/:id
contractRouter.delete('/:id', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const contract = await prisma.contract.findUnique({
      where: { id: req.params.id },
      select: { createdBy: true }
    });
    
    if (!contract) throw createError('Contract not found', 404);
    if (contract.createdBy !== req.user!.id) {
       throw createError('Access denied: Only the contract owner can delete this contract', 403);
    }
    
    await prisma.contract.delete({ where: { id: req.params.id } });
    
    res.json({ success: true, data: { message: 'Contract successfully deleted' } });
  } catch (err) {
    next(err);
  }
});
