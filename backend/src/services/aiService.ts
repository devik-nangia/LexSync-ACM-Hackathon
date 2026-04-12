import { GoogleGenerativeAI } from '@google/generative-ai';
import { prisma } from '../lib/prisma';

const MODEL_NAME = 'gemini-3.1-flash-lite-preview';

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');
  return new GoogleGenerativeAI(apiKey);
}

// Cache for semantic diffs to avoid re-calling Gemini for same version pair
const semanticDiffCache = new Map<string, object>();

export const AIService = {
  async semanticDiff(contentA: string, contentB: string, versionAId: string, versionBId: string) {
    const cacheKey = `${versionAId}:${versionBId}`;
    if (semanticDiffCache.has(cacheKey)) return semanticDiffCache.get(cacheKey);

    const genAI = getClient();
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction:
        'You are a legal analysis assistant. You compare two versions of a contract clause and explain the practical and legal implications of the changes. Be precise, factual, and concise. Return only valid JSON with no preamble or markdown fences.',
    });

    const prompt = `Compare these two versions of a contract clause and identify what changed in legal meaning.

VERSION A (original): ${contentA}

VERSION B (proposed change): ${contentB}

Return JSON exactly in this format:
{
  "summary": "one sentence plain English summary",
  "risk_flags": ["list of risk changes"],
  "timeframe_changes": ["list of any deadline/period changes with calculated impact"],
  "liability_shifts": ["list of any liability changes and direction"],
  "recommendation": "brief recommendation"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const parsed = JSON.parse(text);
    semanticDiffCache.set(cacheKey, parsed);
    return parsed;
  },

  async conflictSuggestion(conflictId: string) {
    const conflict = await prisma.conflict.findUnique({
      where: { id: conflictId },
      include: { versionA: true, versionB: true },
    });
    if (!conflict) throw new Error('Conflict not found');

    // Return cached if already generated
    if (conflict.aiSuggestion) return JSON.parse(conflict.aiSuggestion);

    const genAI = getClient();
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction:
        'You are a legal drafting assistant helping two parties resolve a conflict over contract clause wording. Given both versions and their stated intents, suggest what change is being made in both the versions. Return only valid JSON.',
    });

    const prompt = `Two parties have conflicting versions of a contract clause. Suggest the changes made in both versions.

PARTY A VERSION: ${conflict.versionA.content}
Party A intent: ${conflict.versionA.intentTag}${conflict.versionA.intentNote ? ' - ' + conflict.versionA.intentNote : ''}

PARTY B VERSION: ${conflict.versionB.content}
Party B intent: ${conflict.versionB.intentTag}${conflict.versionB.intentNote ? ' - ' + conflict.versionB.intentNote : ''}

Return JSON exactly in this format:
{
  "suggested_clause": "Party A version explained, Party B version explained",
  "rationale": "Explain how both of them are different"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const parsed = JSON.parse(text);

    // Cache the suggestion in the conflict record
    await prisma.conflict.update({
      where: { id: conflictId },
      data: { aiSuggestion: JSON.stringify(parsed) },
    });

    return parsed;
  },

  async extractObligations(contractId: string) {
    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
      include: {
        clauses: {
          include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
        },
        parties: { include: { user: { select: { fullName: true, email: true } } } },
      },
    });
    if (!contract) throw new Error('Contract not found');

    const contractText = contract.clauses
      .map(c => `CLAUSE: ${c.title}\n${c.versions[0]?.content ?? ''}`)
      .join('\n\n---\n\n');

    const partiesList = contract.parties
      .map(p => `${p.user.fullName} (${p.user.email}) - Branch: ${p.branchName}`)
      .join('\n');

    const genAI = getClient();
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction:
        'You are a legal contract analyst. Extract all obligations, deadlines, and deliverables from a signed contract. Return only valid JSON with no preamble.',
    });

    const prompt = `Extract all obligations from this contract. For each obligation identify who is responsible, what the deadline is, and which clause it comes from.

CONTRACT:
${contractText}

PARTIES:
${partiesList}

Return JSON array exactly in this format:
[{
  "description": "plain English obligation",
  "responsible_party_name": "name or null",
  "due_date": "YYYY-MM-DD or null",
  "source_clause_title": "clause title"
}]`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const obligations = JSON.parse(text);

    // Persist obligations to database
    for (const obl of obligations) {
      const sourceClause = contract.clauses.find(c => c.title === obl.source_clause_title);
      const responsibleParty = contract.parties.find(
        p => p.user.fullName === obl.responsible_party_name || p.user.email === obl.responsible_party_name
      );

      await prisma.obligation.create({
        data: {
          contractId,
          clauseId: sourceClause?.id,
          description: obl.description,
          responsiblePartyId: responsibleParty?.userId,
          dueDate: obl.due_date ? new Date(obl.due_date) : null,
          status: 'upcoming',
          isManual: false,
        },
      });
    }

    return obligations;
  },

  async riskFlags(versionId: string) {
    const version = await prisma.clauseVersion.findUnique({ where: { id: versionId } });
    if (!version) throw new Error('Version not found');

    const genAI = getClient();
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction:
        'You are a legal risk analyst. Identify clauses that shift liability, change timeframes, or alter scope in a contract. Return only valid JSON.',
    });

    const prompt = `Analyze this contract clause for legal risks, liability shifts, and scope changes.

CLAUSE:
${version.content}

Return JSON exactly in this format:
{
  "risk_level": "low | medium | high",
  "risk_flags": ["list of specific risks"],
  "liability_shifts": ["list of liability concerns"],
  "timeframe_risks": ["list of any problematic deadlines or timeframes"],
  "recommendation": "brief recommendation"
}`;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    return JSON.parse(text);
  },
};
