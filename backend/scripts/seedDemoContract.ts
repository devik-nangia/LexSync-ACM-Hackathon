import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { BUILTIN_TEMPLATES, getTemplateClausesByTitle } from '../src/lib/templateData';
import { hashClauseContent } from '../src/utils/hash';

const prisma = new PrismaClient();

function pickTemplate() {
  const templateId = (process.env.SEED_TEMPLATE_ID || '').trim();
  const templateTitle = (process.env.SEED_TEMPLATE_TITLE || '').trim();

  if (templateId) {
    const byId = BUILTIN_TEMPLATES.find((t) => t.id === templateId);
    if (!byId) {
      throw new Error(`SEED_TEMPLATE_ID not found in built-ins: ${templateId}`);
    }
    return byId;
  }

  if (templateTitle) {
    const byTitle = BUILTIN_TEMPLATES.find((t) => t.title === templateTitle);
    if (!byTitle) {
      throw new Error(`SEED_TEMPLATE_TITLE not found in built-ins: ${templateTitle}`);
    }
    return byTitle;
  }

  if (BUILTIN_TEMPLATES.length === 0) {
    throw new Error('No built-in templates found.');
  }

  return BUILTIN_TEMPLATES[0];
}

async function main() {
  const seedEmail = (process.env.SEED_USER_EMAIL || '').trim();

  const user = seedEmail
    ? await prisma.user.findUnique({ where: { email: seedEmail } })
    : await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } });

  if (!user) {
    throw new Error(
      'No users exist in the database. Register a user in the UI first, then re-run with SEED_USER_EMAIL=you@example.com.'
    );
  }

  const template = pickTemplate();
  const clauses = getTemplateClausesByTitle(template.title);
  if (!clauses.length) {
    throw new Error(`Template has no clauses: ${template.title}`);
  }

  const contractTitle = (process.env.SEED_CONTRACT_TITLE || '').trim() || `Demo — ${template.title}`;

  const created = await prisma.contract.create({
    data: {
      title: contractTitle,
      description: 'Seeded demo contract for local development',
      createdBy: user.id,
      parties: {
        create: {
          userId: user.id,
          branchName: 'main',
          roleInContract: 'moderator',
          status: 'active',
          acceptedAt: new Date(),
        },
      },
    },
  });

  await prisma.$transaction(
    clauses.flatMap((clause, index) => {
      return [
        prisma.clause.create({
          data: {
            contractId: created.id,
            title: clause.title,
            orderIndex: index,
            status: 'untouched',
          },
        }),
      ];
    })
  );

  // Re-fetch clause IDs in order, then insert versions.
  const createdClauses = await prisma.clause.findMany({
    where: { contractId: created.id },
    orderBy: { orderIndex: 'asc' },
  });

  await prisma.$transaction(
    createdClauses.map((clauseRow, index) =>
      prisma.clauseVersion.create({
        data: {
          clauseId: clauseRow.id,
          branchName: 'main',
          versionNumber: 1,
          content: clauses[index].content,
          contentHash: hashClauseContent(clauses[index].content),
          authorId: user.id,
          intentTag: 'other',
          intentNote: 'Seeded demo version',
        },
      })
    )
  );

  console.log('Seeded demo contract');
  console.log('- user:', user.email);
  console.log('- template:', template.title);
  console.log('- contractId:', created.id);
}

main()
  .catch((err) => {
    console.error(String(err?.message || err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
