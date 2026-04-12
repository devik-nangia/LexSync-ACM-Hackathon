import { GoogleGenerativeAI } from '@google/generative-ai';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite-preview" });

async function run() {
  const prompt = `You are a highly precise legal AI. I am providing you with the native PDF document to visually analyze.
Strictly split the legal text into clauses with the clause title and content. The title should be 'Clause X' where X is the clause number. if the Clause Number isnt there in the text then decide the title based on the content.
Every single character and word of the text should be assigned to a clause.

CRITICAL RULES:
1. DO NOT summarize, paraphrase, or change even a single word. Every single character from the original document must be preserved exactly as it is.
2. The "content" field MUST be formatted as valid HTML. WITHOUT HTML, the rendering system will fail.
3. You MUST wrap EVERY paragraph in <p> tags. Do NOT use standard '\\n' characters for newlines, as the rich-text editor will ignore them.
4. If a word or phrase is BOLD in the original document, you MUST wrap it in <strong> tags. Focus closely on headings and emphasized words.
5. If there are explicit line breaks within a paragraph, use <br>.

EXAMPLE OUTPUT FORMAT:
[
  {
    "title": "Clause 1",
    "content": "<p><strong>RENT LEASE DEED</strong></p><p>THIS DEED OF LEASE IS MADE AND EXECUTED ON THIS FIRST DAY OF...</p>"
  }
]

Return a valid JSON array of objects, where each object has a "title" (string) and "content" (string representing HTML).

Return ONLY the JSON array without any markdown wrapping.`;

  try {
    // Generate a simple dummy PDF in base64. Wait, I will just give a small text prompt instead of a real PDF
    // But we need to see if it follows instructions for HTML formatting. 
    // Let's pass a string matching what PDFParse would have returned and ask it to format!
    
    // Actually, I'll pass a dummy PDF file if available, or just raw text simulating the docx format.
    const fakePDFText = "RENT LEASE DEED\nTHIS DEED OF LEASE IS MADE AND EXECUTED ON THIS FIRST DAY OF MAY...\n\nMrs. RAKSHA KANCHAN, aged about ..... years W/o Chirag D.H.";
    
    // To test Gemini's adherence to HTML formatting, let's use the old text strategy
    const textPrompt = `Here is the extracted text from the document:\n======\n${fakePDFText}\n======`;
    
    const result = await model.generateContent([prompt, textPrompt]);
    let outputText = result.response.text().trim();
    console.log("RAW GEMINI RESPONSE:");
    console.log(outputText);
  } catch (err) {
    console.error(err);
  }
}

run();
