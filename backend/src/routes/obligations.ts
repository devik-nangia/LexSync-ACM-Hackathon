import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { CreateObligationSchema, UpdateObligationSchema } from '../types/schemas';

export const obligationRouter = Router({ mergeParams: true });
obligationRouter.use(authenticate);

// GET /obligations  (global — all contracts for user)
obligationRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const myContracts = await prisma.contractParty.findMany({
      where: { userId: req.user!.id, status: 'active' },
      select: { contractId: true },
    });
    const contractIds = myContracts.map(p => p.contractId);

    const obligations = await prisma.obligation.findMany({
      where: {
        contractId: { in: contractIds },
        OR: [{ responsiblePartyId: req.user!.id }, { responsiblePartyId: null }],
      },
      include: {
        contract: { select: { id: true, title: true } },
        clause: { select: { id: true, title: true } },
        responsibleParty: { select: { id: true, fullName: true } },
      },
      orderBy: { dueDate: 'asc' },
    });

    res.json({ success: true, data: obligations });
  } catch (err) { next(err); }
});

// GET /contracts/:id/obligations
obligationRouter.get('/:id/obligations', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const obligations = await prisma.obligation.findMany({
      where: { contractId: req.params.id },
      include: {
        clause: { select: { id: true, title: true } },
        responsibleParty: { select: { id: true, fullName: true, email: true } },
        completedByUser: { select: { id: true, fullName: true } },
      },
      orderBy: { dueDate: 'asc' },
    });
    res.json({ success: true, data: obligations });
  } catch (err) { next(err); }
});

// POST /contracts/:id/obligations
obligationRouter.post('/:id/obligations', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = CreateObligationSchema.parse(req.body);
    const obligation = await prisma.obligation.create({
      data: {
        contractId: req.params.id,
        clauseId: body.clause_id,
        description: body.description,
        responsiblePartyId: body.responsible_party_id,
        dueDate: body.due_date ? new Date(body.due_date) : null,
        status: 'upcoming',
        isManual: true,
      },
    });
    res.status(201).json({ success: true, data: obligation });
  } catch (err) { next(err); }
});

// PATCH /contracts/:id/obligations/:oblId
obligationRouter.patch('/:id/obligations/:oblId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const body = UpdateObligationSchema.parse(req.body);
    const isCompleting = body.status === 'completed';

    const obligation = await prisma.obligation.update({
      where: { id: req.params.oblId },
      data: {
        ...(body.description && { description: body.description }),
        ...(body.status && { status: body.status as any }),
        ...(body.due_date !== undefined && { dueDate: body.due_date ? new Date(body.due_date) : null }),
        ...(body.responsible_party_id && { responsiblePartyId: body.responsible_party_id }),
        ...(isCompleting && { completedAt: new Date(), completedBy: req.user!.id }),
      },
    });
    res.json({ success: true, data: obligation });
  } catch (err) { next(err); }
});

// DELETE /contracts/:id/obligations/:oblId
obligationRouter.delete('/:id/obligations/:oblId', requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const obl = await prisma.obligation.findUnique({ where: { id: req.params.oblId } });
    if (!obl) throw createError('Obligation not found', 404);
    if (!obl.isManual) throw createError('Cannot delete AI-extracted obligations', 403);

    await prisma.obligation.delete({ where: { id: req.params.oblId } });
    res.json({ success: true, data: { message: 'Obligation deleted' } });
  } catch (err) { next(err); }
});
