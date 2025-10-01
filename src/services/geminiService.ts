// src/services/geminiService.ts
export async function callGemini(prompt: string): Promise<any> {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY not set");
  throw new Error("Gemini integration placeholder — implement per vendor API");
}
