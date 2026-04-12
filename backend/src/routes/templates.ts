import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { CreateTemplateSchema } from '../types/schemas';
import { BUILTIN_TEMPLATES, getBuiltinTemplateById, getTemplateClausesByTitle } from '../lib/templateData';

export const templateRouter = Router();
templateRouter.use(authenticate);

// GET /templates
templateRouter.get('/', async (req: AuthRequest, res, next) => {
  try {
    const templates = await prisma.template.findMany({
      where: {
        OR: [{ isPublic: true }, { createdBy: req.user!.id }],
      },
      include: {
        creator: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: [...BUILTIN_TEMPLATES, ...templates] });
  } catch (err) { next(err); }
});

// POST /templates
templateRouter.post('/', async (req: AuthRequest, res, next) => {
  try {
    const body = CreateTemplateSchema.parse(req.body);
    const template = await prisma.template.create({
      data: {
        title: body.title,
        category: body.category as any,
        createdBy: req.user!.id,
        isPublic: body.is_public ?? false,
      },
    });
    res.status(201).json({ success: true, data: template });
  } catch (err) { next(err); }
});

// GET /templates/:id
templateRouter.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const templateId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    const template = await prisma.template.findUnique({
      where: { id: templateId },
      include: { creator: { select: { id: true, fullName: true } } },
    });
    if (template) {
      if (!template.isPublic && template.createdBy !== req.user!.id) {
        throw createError('Access denied', 403);
      }

      return res.json({ success: true, data: template });
    }

    const builtinTemplate = getBuiltinTemplateById(templateId);
    if (!builtinTemplate) throw createError('Template not found', 404);

    res.json({ success: true, data: builtinTemplate });
  } catch (err) { next(err); }
});

// POST /templates/:id/use  (fork into new contract)
templateRouter.post('/:id/use', async (req: AuthRequest, res, next) => {
  try {
    const templateId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const template = await prisma.template.findUnique({ where: { id: templateId } });
    const builtinTemplate = template ? undefined : getBuiltinTemplateById(templateId);
    const selectedTemplate = template || builtinTemplate;

    if (!selectedTemplate) throw createError('Template not found', 404);
    if (template && !template.isPublic && template.createdBy !== req.user!.id) {
      throw createError('Access denied', 403);
    }

    const { title, description } = req.body;

    const contract = await prisma.contract.create({
      data: {
        title: title || selectedTemplate.title,
        description: description,
        createdBy: req.user!.id,
        ...(template ? { templateId: template.id } : {}),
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
    });

    const templateClauses = getTemplateClausesByTitle(selectedTemplate.title);
    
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

    res.status(201).json({ success: true, data: contract });
  } catch (err) { next(err); }
});

// DELETE /templates/:id
templateRouter.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const templateId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;

    if (getBuiltinTemplateById(templateId)) {
      throw createError('Built-in templates cannot be deleted', 403);
    }

    const template = await prisma.template.findUnique({ where: { id: templateId } });
    if (!template) throw createError('Template not found', 404);
    if (template.createdBy !== req.user!.id) throw createError('Access denied', 403);

    await prisma.template.delete({ where: { id: templateId } });
    res.json({ success: true, data: { message: 'Template deleted' } });
  } catch (err) { next(err); }
});
