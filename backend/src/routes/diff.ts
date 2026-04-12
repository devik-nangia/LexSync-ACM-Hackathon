import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { TextDiffSchema } from '../types/schemas';
import DiffMatchPatch from 'diff-match-patch';

export const diffRouter = Router();
diffRouter.use(authenticate);

// POST /diff/text
diffRouter.post('/text', async (req: AuthRequest, res, next) => {
  try {
    const body = TextDiffSchema.parse(req.body);

    const [vA, vB] = await Promise.all([
      prisma.clauseVersion.findUnique({
        where: { id: body.version_a_id },
        include: { author: { select: { id: true, fullName: true } }, clause: true },
      }),
      prisma.clauseVersion.findUnique({
        where: { id: body.version_b_id },
        include: { author: { select: { id: true, fullName: true } }, clause: true },
      }),
    ]);

    if (!vA || !vB) throw createError('One or both versions not found', 404);

    const dmp = new DiffMatchPatch();
    const diffs = dmp.diff_main(vA.content, vB.content);
    dmp.diff_cleanupSemantic(diffs);

    res.json({
      success: true,
      data: {
        diffs,
        version_a: { id: vA.id, version_number: vA.versionNumber, branch: vA.branchName, author: vA.author, intent_tag: vA.intentTag, intent_note: vA.intentNote, created_at: vA.createdAt },
        version_b: { id: vB.id, version_number: vB.versionNumber, branch: vB.branchName, author: vB.author, intent_tag: vB.intentTag, intent_note: vB.intentNote, created_at: vB.createdAt },
      },
    });
  } catch (err) { next(err); }
});

// POST /diff/semantic  (AI-powered)
diffRouter.post('/semantic', async (req: AuthRequest, res, next) => {
  try {
    const body = TextDiffSchema.parse(req.body);

    const [vA, vB] = await Promise.all([
      prisma.clauseVersion.findUnique({ where: { id: body.version_a_id } }),
      prisma.clauseVersion.findUnique({ where: { id: body.version_b_id } }),
    ]);

    if (!vA || !vB) throw createError('One or both versions not found', 404);

    const { AIService } = await import('../services/aiService');
    const result = await AIService.semanticDiff(vA.content, vB.content, body.version_a_id, body.version_b_id);

    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});
