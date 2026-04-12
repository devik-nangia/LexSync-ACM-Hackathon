import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { ConflictSuggestionSchema, ExtractObligationsSchema, RiskFlagsSchema } from '../types/schemas';

export const aiRouter = Router();
aiRouter.use(authenticate);

// POST /ai/conflict-suggestion
aiRouter.post('/conflict-suggestion', async (req: AuthRequest, res, next) => {
  try {
    const body = ConflictSuggestionSchema.parse(req.body);
    const { AIService } = await import('../services/aiService');
    const result = await AIService.conflictSuggestion(body.conflict_id);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

// POST /ai/extract-obligations
aiRouter.post('/extract-obligations', async (req: AuthRequest, res, next) => {
  try {
    const body = ExtractObligationsSchema.parse(req.body);
    const { AIService } = await import('../services/aiService');
    const result = await AIService.extractObligations(body.contract_id);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

// POST /ai/risk-flags
aiRouter.post('/risk-flags', async (req: AuthRequest, res, next) => {
  try {
    const body = RiskFlagsSchema.parse(req.body);
    const { AIService } = await import('../services/aiService');
    const result = await AIService.riskFlags(body.version_id);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});
