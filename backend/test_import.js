require('dotenv').config();
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');
const FormData = require('form-data');
const axios = require('axios');

async function run() {
  const prisma = new PrismaClient();
  const user = await prisma.user.findFirst();
  
  if (!user) {
    console.log("NO USER FOUND IN DB");
    return;
  }
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_ACCESS_SECRET
  );
  
  const form = new FormData();
  form.append('file', fs.createReadStream('test2.docx'), 'test2.docx');
  
  try {
    const res = await axios.post('http://localhost:3000/api/v1/contracts/import', form, {
      headers: {
        'Authorization': 'Bearer ' + token,
        ...form.getHeaders()
      }
    });
    console.log('STATUS:', res.status);
    console.log('DATA:', res.data);
  } catch(e) {
    console.log('AXIOS ERROR:', e.response?.status, e.response?.data || e.message);
  }
}
run();
