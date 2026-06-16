import { GoogleGenAI, Type } from "@google/genai";

// A database of Unsplash images curated for cinematic/premium projects
const UNSPLASH_IMAGES = {
  campus: "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=800&q=80",
  library: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80",
  cafe: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80",
  interview: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=800&q=80",
  camera: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
  students: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80",
  vlog: "https://images.unsplash.com/photo-1530026405186-ed1eaae6bbd4?auto=format&fit=crop&w=800&q=80",
  product: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
  presentation: "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80",
  festival: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80",
  nature: "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=800&q=80",
  office: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
  portrait: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
  forest: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80",
  sea: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
  home: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80",
  space: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80",
  cyberpunk: "https://images.unsplash.com/photo-1515621061946-eff1c2a352bd?auto=format&fit=crop&w=800&q=80",
  car: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=800&q=80",
  classroom: "https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?auto=format&fit=crop&w=800&q=80",
};

// Return a realistic Unsplash image URL based on keyword
function getPhotoByKeyword(keyword?: string): string {
  if (!keyword) return UNSPLASH_IMAGES.camera;
  const kw = keyword.toLowerCase();
  
  for (const [key, value] of Object.entries(UNSPLASH_IMAGES)) {
    if (kw.includes(key) || key.includes(kw)) {
      return value;
    }
  }
  return UNSPLASH_IMAGES.camera;
}

// Curated reference specs for fallback image properties
function generateCuratedSpecs(sceneTitle: string, index: number) {
  const titles = sceneTitle.toLowerCase();
  let moodImage = UNSPLASH_IMAGES.camera;
  let cameraRef = "4K 24fps, 50mm, f/1.8 Prime, Eye-Level Shot.";
  let compositionRef = "Rule of Thirds, Center Subject, Depth of Field.";
  let lightingRef = "Soft Natural Side-light.";
  let moodImagePrompt = "Cinematic camera on a tripod in a dimly lit studio environment with blue backlight accents, realistic, 4k resolution";

  if (titles.includes("도입") || titles.includes("intro") || titles.includes("시작")) {
    moodImage = UNSPLASH_IMAGES.campus;
    cameraRef = "4K 60fps, 24mm Wide-angle lens, Slow-moving Gimbal Pan.";
    compositionRef = "Symmetrical Frame, Wide Landscape scale, Cinematic 2.39:1.";
    lightingRef = "Golden Hour Sunlight, warm side-lit ambient flare.";
    moodImagePrompt = "Cinematic slow wide-angle drone landscape pan of a beautiful modern university campus during golden hour sunset, authentic lens flare, photorealistic";
  } else if (titles.includes("인터뷰") || titles.includes("interview") || titles.includes("대화")) {
    moodImage = UNSPLASH_IMAGES.interview;
    cameraRef = "4K 24fps, 85mm Portrait Lens, Medium Close Up.";
    compositionRef = "Over-the-shoulder look, eyeline matching third.";
    lightingRef = "3-Point Studio Setup: Key soft-box, Fill panel, LED Backlight.";
    moodImagePrompt = "Clean studio talkshow interview shot, 3-point professional lighting, over-the-shoulder angle, shallow depth of field";
  } else {
    const keys = Object.keys(UNSPLASH_IMAGES);
    const selectedKey = keys[index % keys.length] as keyof typeof UNSPLASH_IMAGES;
    moodImage = UNSPLASH_IMAGES[selectedKey];
  }

  return { moodImage, cameraRef, compositionRef, lightingRef, moodImagePrompt };
}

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

// Serverless / API Route handler for Vercel and Express
export default async function handler(req: any, res: any) {
  // Supplying CORS headers in serverless handler just in case
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { description, inlineData, lang = "ko", projectContext = null, isRegenerate = false, previousOutput = null } = req.body;

  // Ensure either description or image data can initiate completions
  if ((!description || !description.trim()) && (!inlineData || !inlineData.data)) {
    return res.status(400).json({
      error: "장면 시각 설명 또는 분석할 이미지 데이터가 필요합니다."
    });
  }

  const isEn = lang === "en";

  // Requirement 8: Check if process.env.GEMINI_API_KEY is missing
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
    // 1. Multimodal reference image mode
    if (inlineData && inlineData.data) {
      console.log("[Vercel Serverless Complete Scene] Processing reference image multimodal flow...");
      const imagePart = {
        inlineData: {
          mimeType: inlineData.mimeType || "image/jpeg",
          data: inlineData.data,
        },
      };

      const promptPart = {
        text: `Analyze the provided cinematography reference image. Based on the visual content, characters, environment, action, lighting, composition, and emotional tone of the image, perform a deep visual style analysis and design/generate a complete video scene planning structure.
You must output a strictly structured JSON object.

The scene planning fields must match this specification:
- title: A creative, cinematic, and punchy title for this scene.
- description: A detailed, clear visual description of the scene's contents (장면 시각 설명) translating style parameters from the image.
- duration: A realistic estimate of scene duration e.g. "0:10", "0:15", "0:20", "0:30", etc.
- purpose: The core creative or storytelling/marketing purpose of this scene influenced by the image's emotional tone.
- framing: Specific camera framing, lens choice, and camera angle that match or perfectly complement the reference image (e.g. Medium Closeup with 50mm lens and soft bokeh).
- guide: Step-by-step production shooting tips and lighting guidelines matching the visual look of the image.
- script: A highly matching, clean, single-sentence voiceover narration or character dialogue that fits the scene's visual content perfectly. No paragraph divisions, exactly one elegant sentence.

You must also perform style analysis to output these fields:
- mood: Emotional atmosphere/vibe of the image (분위기).
- colorTone: Color palette, grading, warmth vs. cool tone (색감).
- lighting: Lighting style, key light direction, hardness, mood (조명).
- composition: Framing rules used, visual balance, subject alignment (구도).
- cameraAngle: Lens perspective, altitude, tilt (카메라 앵글).
- shootingStyle: Recommended camera body/lens style or movement pattern (촬영 스타일).
- recommendedDirection: Recommendation on how to sequence, direct, or use this visual style in the final video (추천 장면 방향).

Output must be fully detailed and perfectly match the following schema:
{
  "title": "Scene Name",
  "description": "Visual scene description",
  "duration": "0:15",
  "purpose": "Aesthetic or message intent",
  "framing": "Camera framing",
  "guide": "Detailed camera setup",
  "script": "Voice narration text as a single elegant sentence",
  "mood": "Atmosphere description",
  "colorTone": "Color/Color grading description",
  "lighting": "Lighting setup and features",
  "composition": "Visual framing/composition rules",
  "cameraAngle": "Camera angle or lens tilt",
  "shootingStyle": "Filming style/camera movement tips",
  "recommendedDirection": "Suggested direction advice"
}

Write all strings in the output JSON strictly in the language: ${isEn ? "English" : "Korean"}. Ensure correct spelling. No markdown formatting.`,
      };

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [imagePart, promptPart],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              duration: { type: Type.STRING },
              purpose: { type: Type.STRING },
              framing: { type: Type.STRING },
              guide: { type: Type.STRING },
              script: { type: Type.STRING },
              mood: { type: Type.STRING },
              colorTone: { type: Type.STRING },
              lighting: { type: Type.STRING },
              composition: { type: Type.STRING },
              cameraAngle: { type: Type.STRING },
              shootingStyle: { type: Type.STRING },
              recommendedDirection: { type: Type.STRING },
            },
            required: ["title", "description", "duration", "purpose", "framing", "guide", "script", "mood", "colorTone", "lighting", "composition", "cameraAngle", "shootingStyle", "recommendedDirection"],
          },
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error("No response text from Gemini multimodal api.");
      }

      const parsedData = robustParseJSON(text.trim());
      if (parsedData.script) {
        parsedData.script = parsedData.script.replace(/\n+/g, " ").replace(/\s\s+/g, " ").trim();
      }

      const curated = generateCuratedSpecs(parsedData.title, Math.floor(Math.random() * 10));

      let imageUrl = inlineData.data;
      if (!imageUrl.startsWith("data:")) {
        imageUrl = `data:${inlineData.mimeType || "image/jpeg"};base64,${imageUrl}`;
      }

      const finalScene = {
        ...parsedData,
        moodImage: imageUrl,
        moodImagePrompt: "Reference image uploaded by user",
        cameraRef: curated.cameraRef,
        compositionRef: curated.compositionRef,
        lightingRef: curated.lightingRef,
      };

      return res.status(200).json(finalScene);
    }

    // 2. Text description based auto-completions
    let contextStr = "";
    if (projectContext) {
      contextStr = `\n[Surrounding Project Video Context]
- Project Title: ${projectContext.title || ""}
- Core Goals: ${projectContext.goals || ""}
- Viewers / Target Audience: ${projectContext.target || ""}
- Concept & Mood Style: ${projectContext.style || ""}
- Core Story Idea: ${projectContext.idea || ""}`;
    }

    let regenerateInstruction = "";
    if (isRegenerate && previousOutput) {
      regenerateInstruction = `\n[IMPORTANT: REGENERATION REQUEST]
The user is requesting a RE-GENERATION of the scene's supporting details.
To keep the content unique, you MUST write the fields "purpose", "framing", "guide", and "script" differently from the previous output:
- Previous core purpose: ${previousOutput.purpose || "N/A"}
- Previous camera framing: ${previousOutput.framing || "N/A"}
- Previous production guide: ${previousOutput.guide || "N/A"}
- Previous narration / dialogue script: ${previousOutput.script || "N/A"}
Ensure you provide a fresh, alternative creative take on these fields while strictly adhering to the user's visual scene description.`;
    }

    const systemPromptMessage = `You are "MONT", an elite cinematic AI supervisor that converts a camera-ready screen description into a comprehensive filming blueprint.
The user provides a "Visual Scene Description" (장면 시각 설명) and surrounding project metadata.

CRITICAL RULES & ANCHORS (PROHIBITIONS):
1. ALWAYS generate content strictly and ONLY derived from the current "Visual Scene Description": "${description}".
2. STRICTLY PROHIBITED FROM USING GENERAL TEMPLATES. Never introduce unrelated objects, props, or routines (e.g. absolutely DO NOT suggest morning routines, waking up, drinking from coffee cups, stainless steel tumblers, smart desks, or plastic cups unless specifically requested inside the scene description).
3. Do NOT copy the user's scene description text directly.
4. QUALITY CODES FOR ALL OUTPUT FIELDS:
   - "title": A short, punchy, elegant title summarizing this specific camera scene.
   - "duration": A realistic, professional duration estimate suitable for the scene (e.g., "0:10", "0:15", "0:20", "0:30").
   - "purpose" (핵심 연출 목적): Explain WHY this scene is necessary for the story's emotional flow, visual motif, or thematic progression. Do not copy the scene description; explain its strategic inner purpose.
   - "framing" (권장 카메라 구도): Specify an exact camera lens focal distance (e.g., 35mm Prime, 50mm f/1.4, 85mm Portrait, or 24mm Wide), recommend professional framing size (e.g., Extreme Close-up, Bust Shot, Medium Long Shot), and camera movement (e.g., subtle slider track, lock on tripod, low angle tilt up, hand-held jitter).
   - "guide" (프로덕션 촬영 가이드): Give practical production steps. Recommend precise light setups (e.g., low-angle side lighting, soft high-key diffuser, dramatic warm back rims), actor blocking, horizontal/vertical framing cues, and camera safety warnings.
   - "script" (나레이션 / 캐릭터 대사): Write exactly ONE short, emotionally resonating narration line or spoken dialogue that aligns beautifully with the mood. Do not repeat or describe the scene itself; write the actual spoken word or voiceover script.
   - "moodImagePrompt": A professional widescreen 16:9 cinematic photography prompt in English detailing colors, textures, and lens depth to generate matching artwork. Always write this strictly in English.
   - "moodImageSearchKeyword": Select the single most relevant curated keyword from: 'campus', 'library', 'cafe', 'interview', 'camera', 'students', 'vlog', 'product', 'presentation', 'festival', 'nature'.

All string values in the output must be written in: ${isEn ? "English" : "Korean"}. Output MUST be clean, valid JSON, with absolutely no markdown wrapping (do not wrap with \`\`\`json or backticks). Ensure it is parsed successfully.`;

    const contentsPrompt = `Analyze and complete the cinematic specifications for this Visual Scene Description:
"${description}"
${contextStr}
${regenerateInstruction}`;

    console.log(`[Vercel Serverless Complete Scene] Querying Gemini for: "${description?.substring(0, 50)}..."`);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: systemPromptMessage,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            duration: { type: Type.STRING },
            purpose: { type: Type.STRING },
            framing: { type: Type.STRING },
            guide: { type: Type.STRING },
            script: { type: Type.STRING },
            moodImagePrompt: { type: Type.STRING },
            moodImageSearchKeyword: { type: Type.STRING },
          },
          required: ["title", "duration", "purpose", "framing", "guide", "script", "moodImagePrompt", "moodImageSearchKeyword"],
        },
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No response content from Gemini API.");
    }

    const parsedData = robustParseJSON(responseText.trim());
    const curated = generateCuratedSpecs(parsedData.title || description || "", Math.floor(Math.random() * 10));
    const searchImg = parsedData.moodImageSearchKeyword ? getPhotoByKeyword(parsedData.moodImageSearchKeyword) : curated.moodImage;

    const finalScene = {
      title: parsedData.title || (isEn ? "Untitled Scene" : "제목 없음"),
      duration: parsedData.duration || "0:15",
      purpose: parsedData.purpose || "",
      framing: parsedData.framing || "",
      guide: parsedData.guide || "",
      script: parsedData.script || "",
      moodImagePrompt: parsedData.moodImagePrompt || curated.moodImagePrompt || `Cinematic: ${description}`,
      moodImageSearchKeyword: parsedData.moodImageSearchKeyword || "camera",
      moodImage: searchImg || curated.moodImage,
      cameraRef: curated.cameraRef,
      compositionRef: curated.compositionRef,
      lightingRef: curated.lightingRef,
      description: description || "",
    };

    return res.status(200).json(finalScene);

  } catch (err: any) {
    console.error("[Vercel Serverless Complete Scene] Gemini Generation error:", err);

    // Multimodal image-based fallback
    if (inlineData && inlineData.data) {
      const title = isEn ? "Reference-Based Concept Scene" : "레퍼런스 이미지 기반 기획 장면";
      const desc = isEn 
        ? "A conceptual plan designed precisely matching the mood and aesthetic quality of the uploaded image."
        : "업로드된 촬영 레퍼런스의 조명, 구도, 인물 무드를 충실히 배정한 기획 장면입니다.";
      
      const curated = generateCuratedSpecs(title, 0);
      let imageUrl = inlineData.data;
      if (!imageUrl.startsWith("data:")) {
        imageUrl = `data:${inlineData.mimeType || "image/jpeg"};base64,${imageUrl}`;
      }

      const fallbackScene = {
        title,
        description: desc,
        duration: "0:15",
        purpose: isEn ? "Provide complete visual coherence to ensure a premium film quality." : "시각적인 일치감을 전해주어 완성도 높은 오프닝 전달하기.",
        framing: isEn ? "50mm Prime Lens, Medium Shot" : "50mm Prime Lens, 미디엄 숏",
        guide: isEn ? "Place soft warm fill lighting 45-degrees left to replicate the uploaded reference lighting setup." : "업로드된 레퍼런스 이미지의 따스한 자연광 무드에 맞게 따스한 조명을 좌측 45도에 배치하세요.",
        script: isEn ? "In this singular frame of motion, our daily stories find their perfect visual balance." : "여전히 소중하게 빛나고 있는 우리의 하루는, 이곳에서 비로소 완성도 깊게 채워집니다.",
        moodImage: imageUrl,
        moodImagePrompt: "Reference image uploaded by user",
        cameraRef: curated.cameraRef,
        compositionRef: curated.compositionRef,
        lightingRef: curated.lightingRef,
        mood: isEn ? "Warm romantic mood" : "쓸쓸함 속에 따스함이 느껴지는 멜로 감성",
        colorTone: isEn ? "Warm amber and cool contrast" : "앰버 투와일라잇의 따뜻한 오렌지/옐로우 대비 차가운 섀도우",
        lighting: isEn ? "Natural natural backlit filter" : "자연광 중심의 하드백라이트와 부드러운 전면 필라이트",
        composition: isEn ? "Asymmetrical balance" : "우측 삼분할 구도에 놓인 인물 포커스와 비대칭 균형",
        cameraAngle: isEn ? "Eye-level perspective" : "친근하고 편안한 50mm 눈높이 아이레벨 숏",
        shootingStyle: isEn ? "Static tripod lockoff" : "삼각대 미세 팬 혹은 완만한 정적 고정 숏",
        recommendedDirection: isEn ? "Utilize this color profile for emotional moments." : "인물이 과거를 추상하거나 사유하는 정적인 순간에 이 조명과 레이아웃을 매치하세요."
      };
      return res.status(200).json(fallbackScene);
    }

    // Text description-based fallback
    const textDesc = description || "";
    const index = Math.floor(Math.random() * 10);
    const title = isEn
      ? `Scene Summary: ${textDesc.substring(0, 20)}...`
      : `장면 기획: ${textDesc.substring(0, 15)}...`;

    let focalPoint = isEn ? "subject" : "피사체";
    if (/(그녀|여성|여자|배우|인물|woman|girl|actor|person)/i.test(textDesc)) {
      focalPoint = isEn ? "character" : "인물";
    } else if (/(그|남성|남자|man|boy)/i.test(textDesc)) {
      focalPoint = isEn ? "character" : "인물";
    } else if (/(컴퓨터|모니터|노트북|화면에|screen|laptop|computer)/i.test(textDesc)) {
      focalPoint = isEn ? "digital system" : "디지털 화면";
    }

    let framingStyle = isEn
      ? "50mm Prime lens, stable eye-level Medium Shot emphasizing the visual details."
      : "50mm 프라임 렌즈, 디테일을 차분하고 진솔하게 집약하는 아이레벨 미디엄 숏(Medium Shot).";
    
    if (/(클로즈|얼굴|가까이|눈빛|표정|눈물|closeup|close up|face|eye|expression|emotion)/i.test(textDesc)) {
      framingStyle = isEn
        ? "85mm Portrait prime lens, close-up centering micro-expressions and personal gaze."
        : "85mm 포트레이트 프라임 렌즈, 안면 표정과 미학적 시선을 섬세히 집조하는 클로즈업 숏(Close-Up Shot).";
    } else if (/(풍경|풀샷|전경|바다|하늘|넓은|자연|외경|wide|landscape|exterior|scenery|sky|sea|nature)/i.test(textDesc)) {
      framingStyle = isEn
        ? "24mm Cine Wide lens, wide scenic mapping displaying the environmental scales."
        : "24mm 와이드 시네 렌즈, 화각 상의 기하학적 깊이감과 압도적인 배경 환경을 포진하는 익스트림 와이드 숏(Wide Shot).";
    }

    const purpose = isEn
      ? `To establish a deep visual tone portraying '${textDesc.substring(0, 35)}...', enhancing atmospheric resonance and building the scene's natural climax.`
      : `장면 설명 '${textDesc.substring(0, 25)}...' 속 상징적 가치와 감상적 무드를 한 차원 제고하여 시청자의 적극적인 몰입과 서사적 공조를 끌어냅니다.`;

    const guide = isEn
      ? `Set camera stable on fluid-head slider. Distribute smooth diffused soft keylight from the side, adding warm rim lighting behind the ${focalPoint} to isolate depth.`
      : `카메라를 헤비 삼각대에 결착하여 안정된 그라운드를 다지고, 피사체의 비스듬한 측면에서 소프트박스 키라이트를 조사하며 조도 비율을 차분하게 조화시켜 촬영하세요.`;

    const script = isEn
      ? "In the quiet depth of this frame, we discover the real voice starting to speak."
      : "조용히 멎어버린 순간의 끝에서, 마주하고 싶었던 진짜 이야기가 비로소 시작됩니다.";

    const curated = generateCuratedSpecs(title, index);

    const fallbackScene = {
      title,
      duration: "0:15",
      purpose,
      framing: framingStyle,
      guide,
      script,
      moodImagePrompt: `Cinematic movie scene, natural lighting, highly realistic: ${textDesc}`,
      moodImageSearchKeyword: "camera",
      moodImage: curated.moodImage,
      cameraRef: curated.cameraRef,
      compositionRef: curated.compositionRef,
      lightingRef: curated.lightingRef,
      description: textDesc,
    };

    return res.status(200).json(fallbackScene);
  }
}
