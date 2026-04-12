const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  await prisma.contractParty.deleteMany({});
  console.log('done');
}
main();
