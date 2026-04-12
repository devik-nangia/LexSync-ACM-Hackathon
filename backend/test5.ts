import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const contract = await prisma.contract.findFirst({
    orderBy: { createdAt: 'desc' },
  });
  
  const clauses = await prisma.clause.findMany({
    where: { contractId: contract.id },
    orderBy: { orderIndex: 'asc' }
  });

  console.log("Creating new version for Clause 0...");
  await prisma.clauseVersion.create({
    data: {
      clauseId: clauses[0].id,
      branchName: 'main',
      versionNumber: 99,
      content: 'HELLO WORLD FROM NEW VERSION',
      contentHash: '123',
      authorId: contract.createdBy,
      intentTag: 'other'
    }
  });

  const contractFetched = await prisma.contract.findUnique({
    where: { id: contract.id },
    include: {
      clauses: {
        orderBy: { orderIndex: 'asc' },
        include: {
          versions: {
            orderBy: { versionNumber: 'desc' },
            take: 1,
          },
        },
      },
    },
  });
  
  console.log("C1 v content:", contractFetched.clauses[0].versions[0]?.content.substring(0, 30));
  console.log("C2 v content:", contractFetched.clauses[1].versions[0]?.content.substring(0, 30));
  console.log("C3 v content:", contractFetched.clauses[2].versions[0]?.content.substring(0, 30));
}
run();
