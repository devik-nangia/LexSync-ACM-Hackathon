import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
  const t = await prisma.template.findMany();
  console.log(t.map(x => x.title));
}
run();
