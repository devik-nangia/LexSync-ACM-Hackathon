const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

async function run() {
  const prompt = 'You are a highly precise legal AI. Carefully observe where text is BOLDED in the document and wrap EXACTLY those words in <strong> tags. You MUST wrap EVERY paragraph in <p> tags. Return a valid JSON array of objects, where each object has a "title" (string) and "content" (string representing HTML).';
  try {
     const PDFDocument = require('pdfkit');
     const doc = new PDFDocument();
     let buffers = [];
     doc.on('data', buffers.push.bind(buffers));
     doc.on('end', async () => {
       let pdfData = Buffer.concat(buffers).toString('base64');
       const result = await model.generateContent([prompt, { inlineData: { data: pdfData, mimeType: 'application/pdf' } }]);
       console.log("RESPONSE:", result.response.text());
     });
     doc.font('Helvetica-Bold').text('RENT LEASE DEED');
     doc.font('Helvetica').text('THIS DEED OF LEASE IS MADE AND EXECUTED ON THIS FIRST DAY OF MAY');
     doc.end();
  } catch (e) { console.error(e); }
}
run();
