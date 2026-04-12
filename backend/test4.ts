import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const contract = await prisma.contract.findFirst({
    orderBy: { createdAt: 'desc' },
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
  
  if (contract) {
    console.log("C1 vlen:", contract.clauses[0].versions.length);
    console.log("C1 v content:", contract.clauses[0].versions[0]?.content.substring(0, 30));
    console.log("C2 vlen:", contract.clauses[1].versions.length);
    console.log("C2 v content:", contract.clauses[1].versions[0]?.content.substring(0, 30));
  }
}
run();
