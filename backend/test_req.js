const axios = require('axios');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const jwt = require('jsonwebtoken');

require('dotenv').config();

async function run() {
  const user = await prisma.user.findFirst();
  if (!user) return console.log('no user');
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_ACCESS_SECRET);
  
  const contract = await prisma.contract.findFirst({ include: { clauses: true } });

  const payload = {
    operations: [
      {
        id: "123e4567-e89b-12d3-a456-426614174000",
        operation_type: "clause_version_create",
        payload: {
          clause_id: contract.clauses[0].id,
          content: "<p>Hello</p>",
          base_version_id: null,
          intent_tag: "other",
        },
        contract_id: contract.id,
        branch_name: "main",
        created_at: new Date().toISOString(),
        retry_count: 0
      }
    ]
  };

  try {
    const res = await axios.post('http://localhost:3000/api/v1/sync/push', payload, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log(res.status, res.data);
  } catch (e) {
    console.log(e.response?.status, e.response?.data || e.message);
  }
}
run().finally(() => prisma.$disconnect());
