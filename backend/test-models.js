const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function run() {
  try {
     console.log("Testing gemini-1.5-flash");
     const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
     const result = await model.generateContent(["Hello"]);
     console.log(result.response.text());
  } catch (e) { console.error("gemini-1.5-flash failed"); }
  
  try {
     console.log("Testing gemini-2.0-flash");
     const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
     const result = await model.generateContent(["Hello"]);
     console.log(result.response.text());
  } catch (e) { console.error("gemini-2.0-flash failed"); }
}
run();
