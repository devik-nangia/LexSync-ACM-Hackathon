import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const contracts = await prisma.contract.findMany({
    orderBy: { createdAt: 'desc' },
    take: 1,
    include: {
      clauses: {
        include: { versions: true }
      }
    }
  });
  
  if (contracts.length > 0) {
    console.log("Contract Name:", contracts[0].title);
    console.log("Clause 1 Content:", contracts[0].clauses[0]?.versions[0]?.content.substring(0, 50));
    console.log("Clause 2 Content:", contracts[0].clauses[1]?.versions[0]?.content.substring(0, 50));
  } else {
    console.log("No contracts found.");
  }
}
run();
