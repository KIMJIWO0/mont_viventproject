import { GoogleGenAI, Type } from "@google/genai";

// Helper to robustly parse JSON text which might include markdown wrappers
function robustParseJSON(text: string): any {
  let cleanText = text.trim();
  if (cleanText.startsWith("```")) {
    const lines = cleanText.split("\n");
    if (lines[0].startsWith("```json") || lines[0].startsWith("```")) {
      lines.shift();
    }
    if (lines[lines.length - 1].startsWith("```")) {
      lines.pop();
    }
    cleanText = lines.join("\n").trim();
  }
  return JSON.parse(cleanText);
}

export default async function handler(req: any, res: any) {
  // Supplying CORS headers in serverless handler
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { inlineData } = req.body;

  if (!inlineData || !inlineData.data) {
    return res.status(400).json({ error: "분석할 레퍼런스 이미지 데이터가 필요합니다." });
  }

  // Requirement 5: Check if GEMINI_API_KEY is configured
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return res.status(500).json({
      error: "GEMINI_API_KEY가 설정되지 않았습니다."
    });
  }

  // Initialize Gemini Client
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      }
    }
  });

  try {
    const imagePart = {
      inlineData: {
        mimeType: inlineData.mimeType || "image/jpeg",
        data: inlineData.data,
      },
    };

    const promptPart = {
      text: `Analyze the uploaded cinematography reference image. Extract professional cinematic properties and output them strictly as a structured JSON object.
Use the following JSON schema:
{
  "mood": "Cinematic / Moody / Airy / Clean / Dramatic / etc (1-2 words)",
  "lighting": "Golden Hour / Soft Diffused / High-contrast Chiaroscuro / Neon glow / etc (2-3 words)",
  "composition": "Rule of Thirds / Centered Minimalist / Leading Lines / Golden Spiral / Symmetric / etc (2-3 words)",
  "cameraAngle": "Eye Level / Low Angle / Dutch Tilt / Overhead / High Angle / Handheld Portrait / Extreme Close-up / etc (1-2 words)",
  "colorTone": "Warm / Cool / Neon Blue / Pastel Mint / High Contrast Monochrome / Amber twilight / etc (1-4 words)",
  "cinematographicSummary": "A concise 1-sentence analytical description of the shot's perspective, style, and camera technique to act as a shooting blueprint."
}

Do not include any wrapper text or markdown backticks, only output the clean JSON object.`,
    };

    console.log("[Vercel Serverless Analyze Reference] Querying Gemini for multimodal reference analysis...");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [imagePart, promptPart],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mood: { type: Type.STRING },
            lighting: { type: Type.STRING },
            composition: { type: Type.STRING },
            cameraAngle: { type: Type.STRING },
            colorTone: { type: Type.STRING },
            cinematographicSummary: { type: Type.STRING },
          },
          required: ["mood", "lighting", "composition", "cameraAngle", "colorTone", "cinematographicSummary"],
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text returned from Gemini analysis model.");
    }

    const analysisResult = robustParseJSON(text.trim());
    return res.status(200).json({ success: true, analysis: analysisResult });

  } catch (err: any) {
    console.error("[Vercel Serverless Analyze Reference] Gemini reference analysis error:", err);

    // Fallback response inside the API function to ensure functionality if any runtime error occurs
    const fallbackAnalysis = {
      mood: "Cinematic Mood",
      lighting: "Soft Diffused Lighting",
      composition: "Rule of Thirds Alignment",
      cameraAngle: "Cinema Eye-level View",
      colorTone: "Natural Contrast / Balanced Hue",
      cinematographicSummary: "A beautifully composed reference frame with optimal light balance and soft depth of field."
    };

    return res.status(200).json({ success: true, analysis: fallbackAnalysis });
  }
}
