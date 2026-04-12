import { Router } from 'express';
import multer from 'multer';
const pdfParse = require('pdf-parse');
import mammoth from 'mammoth';
import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { prisma } from '../lib/prisma';
import { authenticate, AuthRequest, requireContractAccess } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { createAuditEvent } from '../services/auditService';
import { GoogleGenerativeAI } from '@google/generative-ai';

function stripHtml(html: string) {
  return html
    .replace(/<\/(p|div|h[1-6])>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>?/gm, '')
    .replace(/&nbsp;/ig, ' ')
    .trim();
}

function collapseWhitespace(value: string) {
  return value.replace(/&nbsp;/ig, ' ').replace(/\s+/g, ' ').trim();
}

function stripInlineHtml(value: string) {
  return collapseWhitespace(
    value
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );
}

function sanitizeClauseTitle(title: string) {
  const normalized = collapseWhitespace(title)
    .replace(/^(?:clause|section|article)\s+\d+[a-z]?(?:\s*[-:.)]\s*|\s+)/i, '')
    .replace(/^\d+[a-z]?(?:\s*[-:.)]\s*|\s+)/i, '')
    .replace(/^["']+|["']+$/g, '')
    .trim();

  return normalized;
}

function isGenericClauseTitle(title?: string) {
  if (!title || !collapseWhitespace(title)) return true;

  const normalized = collapseWhitespace(title);
  return /^(?:clause|section|article)\s+\d+[a-z]?(?:[\s:.)-].*)?$/i.test(normalized)
    || /^\d+[a-z]?(?:[\s:.)-].*)?$/.test(normalized);
}

function inferClauseTitleFromContent(content: string) {
  const text = stripInlineHtml(content)
    .replace(/^(?:clause|section|article)\s+\d+[a-z]?(?:\s*[-:.)]\s*|\s+)/i, '')
    .replace(/^\d+[a-z]?(?:\s*[-:.)]\s*|\s+)/i, '')
    .trim();

  if (!text) return '';

  const sentence = text.split(/(?<=[.!?])\s+/)[0]?.trim() || text;
  const trimmedSentence = sentence.replace(/[.,;:]+$/, '').trim();
  const candidate = trimmedSentence.split(/\s+/).slice(0, 6).join(' ').trim();
  return candidate;
}

function normalizeTitleForComparison(title: string) {
  return sanitizeClauseTitle(title).replace(/\s+/g, ' ').toLowerCase();
}

function extractLeadingHeading(content: string) {
  const match = content.match(/^\s*<(p|div|h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/i);
  if (!match) return null;

  const tagName = match[1].toLowerCase();
  const innerHtml = match[2];
  const text = stripInlineHtml(innerHtml);
  if (!text) return null;

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const looksStyled = /^h[1-6]$/.test(tagName) || /<(strong|b|em|i)\b/i.test(innerHtml);
  const looksLikeHeading = (looksStyled || wordCount <= 8) && text.length <= 120 && !/[.!?;]$/.test(text);

  if (!looksLikeHeading) return null;

  return {
    text,
    remainingContent: content.slice(match[0].length).trim(),
  };
}

function normalizeImportedClause(item: any, index: number) {
  const originalTitle = typeof item?.title === 'string' ? item.title : '';
  const originalContent = typeof item?.content === 'string' ? item.content.trim() : '';
  const heading = extractLeadingHeading(originalContent);

  let title = sanitizeClauseTitle(originalTitle);
  let content = originalContent;

  if (heading) {
    const headingTitle = sanitizeClauseTitle(heading.text);
    const sameAsHeading = normalizeTitleForComparison(title) === normalizeTitleForComparison(heading.text);

    if ((isGenericClauseTitle(originalTitle) || !title || sameAsHeading) && headingTitle) {
      title = headingTitle;

      if (heading.remainingContent) {
        content = heading.remainingContent;
      }
    }
  }

  if (!title) {
    title = inferClauseTitleFromContent(content) || 'Untitled Clause';
  }

  return {
    title,
    content,
    orderIndex: index,
  };
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite-preview" });

const upload = multer({ storage: multer.memoryStorage() });

export const exportImportRouter = Router();

// POST /contracts/import
exportImportRouter.post('/import', authenticate, upload.single('file'), async (req: AuthRequest, res, next) => {
  try {
    if (!req.file) throw createError('No file uploaded', 400);

    const fileExt = req.file.originalname.split('.').pop()?.toLowerCase();

    let contentParts: any[] = [];

    if (fileExt === 'pdf') {
      contentParts.push({
        inlineData: {
          data: req.file.buffer.toString("base64"),
          mimeType: "application/pdf"
        }
      });
    } else if (fileExt === 'docx') {
      const result = await mammoth.convertToHtml({ buffer: req.file.buffer });
      if (!result.value.trim()) throw createError('No readable text found in the document.', 400);
      contentParts.push(`Here is the structured HTML extracted from the DOCX:\n======\n${result.value.substring(0, 25000)}\n======`);
    } else {
      throw createError('Unsupported file type. Please upload a .pdf or .docx file', 400);
    }

    // Call Gemini to parse
    const prompt = `You are a highly precise legal AI. ${fileExt === 'pdf' ? 'I am providing you with the native PDF document to visually analyze.' : 'I am providing you with the HTML structure of a legal document.'}
Strictly split the legal text into sections with each section being a clause with the clause title and content. The title should be based on the content of that section.
Every single character and word of the text should be assigned to a clause.

CRITICAL RULES:
1. DO NOT summarize, paraphrase, or change even a single word. Every single character from the original document must be preserved exactly as it is.
2. The "content" field MUST be formatted as valid HTML. WITHOUT HTML, the rendering system will fail.
3. You MUST wrap EVERY paragraph in <p> tags. Do NOT use standard '\\n' characters for newlines, as the rich-text editor will ignore them.
4. If a word or phrase is BOLD in the original document, you MUST wrap it in <strong> tags. Focus closely on headings and emphasized words.
5. If there are explicit line breaks within a paragraph, use <br>.
6. Use bold and italic tags wherever suitable to preserve the formatting of the original document.
7. ABSOLUTE RULE: You must map visually distinct lines into separate <p> tags or emit <br> between them. If you output a massive continuous blob of squashed text, you have completely failed. Do not squash "RENT LEASE DEED" and "THIS DEED OF LEASE" into the same sentence if they are on different visual lines.
8. NEVER merge distinctly numbered sections or paragraphs (like "24)", "25)", "1.", "2.") into the same clause object. Every numbered item must be extracted as its own separate JSON clause object with its own title.
9. Examine the document structure critically: if you see a sequence of numbered items, they are distinct clauses. Split them apart!
10. NEVER use placeholder titles like "Clause 1", "Clause 2", or "Section 3" when a meaningful topic heading exists. Prefer semantic titles like "Security Deposit", "Rent", or "Term".
11. If a clause starts with a heading line such as "Security Deposit", put that text in the "title" field and do NOT repeat that heading inside the "content" HTML.

EXAMPLE OUTPUT FORMAT:
[
  {
    "title": "Security Deposit",
    "content": "<p>2) The Second party has paid a sum of Rs.1,00,000/- ...</p>"
  }
]

Return a valid JSON array of objects, where each object has a "title" (string) and "content" (string representing HTML).

Return ONLY the JSON array without any markdown wrapping.`;

    const result = await model.generateContent([prompt, ...contentParts]);
    let outputText = result.response.text().trim();
    let jsonMatch = outputText.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (jsonMatch) {
      outputText = jsonMatch[0];
    }

    let clausesArray: any[];
    try {
      clausesArray = JSON.parse(outputText);
    } catch (e) {
      console.error("AI Output Parsing Failed:", outputText);
      throw createError('Failed to parse document structure via AI. Try a simpler document.', 500);
    }

    // Create the contract
    let contractTitle = req.file.originalname.replace(/\.[^/.]+$/, "");
    if (contractTitle.length > 50) contractTitle = contractTitle.substring(0, 50);

    const contract = await prisma.contract.create({
      data: {
        title: contractTitle,
        description: 'Imported from Document',
        createdBy: req.user!.id,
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

    // Create clauses
    for (let i = 0; i < clausesArray.length; i++) {
      const item = normalizeImportedClause(clausesArray[i], i);
      const clause = await prisma.clause.create({
        data: {
          contractId: contract.id,
          title: item.title,
          orderIndex: item.orderIndex,
          status: 'untouched',
        }
      });

      await prisma.clauseVersion.create({
        data: {
          clauseId: clause.id,
          branchName: 'main',
          versionNumber: 1,
          content: item.content || '',
          contentHash: 'hash-' + Date.now() + '-' + i,
          authorId: req.user!.id,
          intentTag: 'other',
        }
      });
    }

    // Audit log
    await createAuditEvent({
      contractId: contract.id,
      actorId: req.user!.id,
      eventType: 'import' as any,
      description: `${req.user!.email} imported contract document "${req.file.originalname}"`,
      metadata: { originalName: req.file.originalname },
    });

    res.status(201).json({ success: true, data: contract });

  } catch (err) {
    next(err);
  }
});

// GET /contracts/:id/export
exportImportRouter.get('/:id/export', authenticate, requireContractAccess, async (req: AuthRequest, res, next) => {
  try {
    const myParty = await prisma.contractParty.findFirst({
      where: { contractId: req.params.id, userId: req.user!.id, status: 'active' },
    });
    if (!myParty) throw createError('Not a party to this contract', 403);

    const contract = await prisma.contract.findUnique({
      where: { id: req.params.id },
      include: {
        creator: true,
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
      },
      orderBy: [{ clauseId: 'asc' }, { versionNumber: 'desc' }],
      distinct: ['clauseId'],
    });

    const branchVersionByClauseId = new Map(activeBranchVersions.map((version) => [version.clauseId, version]));
    (contract as any).clauses = contract.clauses
      .filter((clause) => branchVersionByClauseId.has(clause.id))
      .map((clause) => ({
        ...clause,
        versions: [branchVersionByClauseId.get(clause.id)],
      }));

    const format = req.query.format === 'pdf' ? 'pdf' : 'docx';

    await createAuditEvent({
      contractId: contract.id,
      actorId: req.user!.id,
      eventType: 'export' as any,
      description: `${req.user!.email} exported contract as ${format.toUpperCase()}`,
      metadata: { format: format as string },
    });

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 50 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${contract.title}.pdf"`);
      doc.pipe(res);

      doc.fontSize(24).font('Helvetica-Bold').text(contract.title, { align: 'center' });
      doc.moveDown();
      if (contract.description) {
        doc.fontSize(12).font('Helvetica-Oblique').text(contract.description, { align: 'center' });
      }
      doc.moveDown(2);

      for (const clause of (contract as any).clauses) {
        doc.fontSize(16).font('Helvetica-Bold').text(clause.title);
        doc.moveDown(0.5);
        if (clause.versions.length > 0) {
          const cleanText = stripHtml(clause.versions[0].content);
          doc.fontSize(12).font('Helvetica').text(cleanText, { align: 'justify' });
        }
        doc.moveDown();
      }

      doc.end();

    } else {
      // DOCX
      const children: any[] = [];

      children.push(new Paragraph({
        text: contract.title,
        heading: HeadingLevel.TITLE,
        alignment: "center"
      }));

      if (contract.description) {
        children.push(new Paragraph({
          children: [new TextRun({ text: contract.description, italics: true })],
          alignment: "center"
        }));
      }

      for (const clause of (contract as any).clauses) {
        children.push(new Paragraph({
          text: clause.title,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 }
        }));

        if (clause.versions.length > 0) {
          const cleanText = stripHtml(clause.versions[0].content);
          const contentText = cleanText.split('\n');
          for (const line of contentText) {
            if (line.trim().length > 0) {
              children.push(new Paragraph({
                text: line.trim(),
                spacing: { after: 120 }
              }));
            }
          }
        }
      }

      const docxDoc = new Document({
        sections: [{ properties: {}, children }]
      });

      const b64string = await Packer.toBase64String(docxDoc);
      const buffer = Buffer.from(b64string, 'base64');

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      res.setHeader('Content-Disposition', `attachment; filename="${contract.title}.docx"`);
      res.send(buffer);
    }

  } catch (err) {
    next(err);
  }
});
