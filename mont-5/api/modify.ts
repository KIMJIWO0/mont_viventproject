import { GoogleGenAI } from "@google/genai";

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

// Serverless / API Route handler for Vercel
export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { project, command, lang = "ko", focusedSceneId } = req.body;

  if (!project || !command) {
    return res.status(400).json({ error: "Project and Command are requested." });
  }

  const isEn = lang === "en";
  const apiKey = process.env.GEMINI_API_KEY;

  try {
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      throw new Error("Gemini API key is not configured.");
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });

    let activeSceneInfo = "";
    if (focusedSceneId !== undefined && focusedSceneId !== null) {
      activeSceneInfo = `\nActive Scene Selected by the user in the UI: Scene ID ${focusedSceneId}. If the user request (Feedback Command) mentions "이 장면" (this scene), "current scene", "다시 생성" (regenerate scene), "다시 구상" (re-write/re-imagine scene), or implicitly refers to regenerating / modifying the selected scene, please apply the modifications specifically to the scene with id: ${focusedSceneId}.`;
    }

    const systemPromptMessage = `You are "MONT", an expert cinematic assistant from Apple and Notion.
You will modify an existing Video Project data based on the user's specific request.
Modify only the parts requested while preserving the other parts. Update the script, descriptions, guides, styles or durations to match the feedback command.${activeSceneInfo}

Feedback Command requested: "${command}"

CRITICAL RULES FOR SCENE FIELDS (VIOLATIONS WILL RUIN THE PROJECT):
- DO NOT start any generated scene field (purpose, framing, guide, script) by copying, quoting, repeating, or paraphrasing its "description" field.
- DO NOT repeat or quote any words directly from the scene description or state the obvious visual actions.
- Write as an elite director, cinematographer, and writer. Provide actual creative/production insights, not flat summaries.

Output must be fully detailed and perfectly match the following schema:
{
  "title": "A highly punchy final title for the video plan",
  "goals": "Practical and inspiring video objectives",
  "target": "Specific audience target definition",
  "duration": "Estimated movie duration",
  "style": "Cinematic visual design style",
  "idea": "Brief abstract synopsis of the creative flow",
  "scenes": [
    {
      "id": 1,
      "title": "Scene Name",
      "description": "Visual scene description",
      "duration": "0:15",
      "purpose": "Creative/storytelling purpose. Why the scene exists in the story (its narrative purpose/emotional intent). NEVER repeat or quote the description.",
      "framing": "Camera framing and setup. Suggest specific shot size, lens choices (e.g., 50mm, 24mm Anamorphic), and compositions. NEVER copy or quote the description.",
      "guide": "Detailed camera & production setup. Provide practical filming instructions: lighting temperature/source, positioning. NEVER quote or paraphrase the description.",
      "script": "Voice narration text as a single elegant sentence. DO NOT paraphrase the description.",
      "moodImageSearchKeyword": "English keyword: 'campus', 'library', 'cafe', 'interview', 'camera', 'students', 'vlog', 'product', 'presentation', 'festival', 'nature'"
    }
  ]
}

Write all strings in the output JSON strictly in the language: ${isEn ? "English" : "Korean"}. Ensure correct spelling. No markdown formatting.`;

    const contentsPrompt = `Current Video Plan Project:
${JSON.stringify({
      title: project.title,
      goals: project.goals,
      target: project.target,
      duration: project.duration,
      style: project.style,
      idea: project.idea,
      scenes: project.scenes.map((s: any) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        duration: s.duration,
        purpose: s.purpose,
        framing: s.framing,
        guide: s.guide,
        script: s.script,
      }))
    })}

Apply the following Modification Command: "${command}"
Re-write and output the modified structures in ${isEn ? "English" : "Korean"}.`;

    console.log(`[Vercel API modify] Modifying project style using command: ${command}`);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: systemPromptMessage,
        responseMimeType: "application/json",
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response text from Gemini API.");
    }

    const parsedData = robustParseJSON(text.trim());

    parsedData.scenes = parsedData.scenes.map((scene: any, index: number) => {
      const curated = generateCuratedSpecs(scene.title, index + 1);
      const searchImg = scene.moodImageSearchKeyword ? getPhotoByKeyword(scene.moodImageSearchKeyword) : curated.moodImage;
      const originalScene = project.scenes.find((s: any) => s.id === scene.id) || {};

      let cleanScript = scene.script || "";
      cleanScript = cleanScript.replace(/\n+/g, " ").replace(/\s\s+/g, " ").trim();

      return {
        ...scene,
        script: cleanScript,
        moodImage: searchImg || originalScene.moodImage || curated.moodImage,
        cameraRef: originalScene.cameraRef || curated.cameraRef,
        compositionRef: originalScene.compositionRef || curated.compositionRef,
        lightingRef: originalScene.lightingRef || curated.lightingRef,
      };
    });

    parsedData.id = project.id;
    parsedData.lastEdited = new Date().toISOString().split("T")[0];
    parsedData.thumbnail = parsedData.scenes[0]?.moodImage || project.thumbnail;

    return res.status(200).json(parsedData);

  } catch (error: any) {
    console.warn("Modification executing in smart storyboard simulator mode due to error:", error);

    const cmd = command.toLowerCase();
    const targetId = focusedSceneId ? Number(focusedSceneId) : 1;

    const modifiedScenes = project.scenes.map((scene: any) => {
      let duration = scene.duration;
      let title = scene.title;
      let description = scene.description;
      let script = scene.script;
      let guide = scene.guide;

      if (cmd.includes("짧게") || cmd.includes("short") || cmd.includes("줄여")) {
        if (scene.id === targetId) {
          duration = "0:10";
          title = isEn ? "Condensed Visual Segment" : "단시간 압축 오프닝";
          description += isEn ? " (Optimized to be shorter, fast pacing cuts)" : " (도입 비디오 트롤수를 줄여 임팩트 있게 10초 단축)";
        }
      } else if (cmd.includes("감성") || cmd.includes("emotion") || cmd.includes("atmosphere") || cmd.includes("오렌지") || cmd.includes("vibes")) {
        if (scene.id === targetId) {
          guide += isEn ? " Use ultra-cozy background warm bokeh and cinematic orange light." : " 풍부한 빛망울(오렌지 보케)과 고요한 실내 분위기를 중점 배정.";
          script = isEn ? "A single droplet of amber light tells the story of our golden hours..." : "오렌지빛 따스한 림라이트가, 우리의 소중한 하루 일과를 부드럽게 감쌉니다...";
        }
      } else if (cmd.includes("인터뷰") || cmd.includes("interview") || cmd.includes("대화")) {
        if (scene.id === targetId) {
          title += isEn ? " (Dialogue Adjusted)" : " (인터뷰 볼륨 보강)";
          script += isEn ? " It is really a matter of detailed execution." : " 실질적으로 우리가 캠퍼스에서 배운 배려의 대답이라 확신합니다.";
        }
      } else if (cmd.includes("다시") || cmd.includes("재생성") || cmd.includes("regenerate") || cmd.includes("recreate") || cmd.includes("구상")) {
        if (scene.id === targetId) {
          title = isEn ? "01. Re-imagined Scene Setup" : "새롭게 재구성한 촬영 장면";
          description = isEn 
            ? "Re-imagined cinematic visuals matching the director's request. Warm colors, aesthetic depth, and high-contrast camera sweep." 
            : `새롭게 기획된 장면 설명: 역동적인 카메라 무브먼트와 피사체 중심의 따스한 자연광이 인물을 포화하는 매력적인 연출.`;
          script = isEn
            ? "A renewed story starts right here, capturing the raw visual detail."
            : "여전히 반짝이는 순간을 포착하듯, 우리의 소중한 이야기는 이제 훨씬 더 매력적으로 표현됩니다.";
          guide = isEn
            ? "Adjust focal length to 50mm, capture close-up details with soft key lights."
            : "카메라 조리개를 개방(F1.8)하고 따스한 골든아워 자연광을 역광으로 강조하여 감수성을 보강하세요.";
        }
      }

      return {
        ...scene,
        duration,
        title,
        description,
        script,
        guide,
      };
    });

    if (cmd.includes("추가") || cmd.includes("add") || cmd.includes("new scene")) {
      const newId = modifiedScenes.length + 1;
      const addedScene = {
        id: newId,
        title: isEn ? `Scene ${newId}: Additional Highlight` : `Scene ${newId}: 추가 기획 파트`,
        description: isEn ? `A custom requested scene targeting: "${command}" with pristine close-up shots.` : `피드백 요청 사항인 "${command}"을 적극 반영해 배치한 정교한 리액션 장면.`,
        duration: "0:20",
        purpose: isEn ? "Enhance story density and support audience engagement." : "이야기의 정보 전착성을 단단히 밀착시키고 지루함을 보강.",
        framing: "Close-up Portrait Lens Match.",
        guide: isEn ? "Soft lights from 45-degree angles, natural environment background blur." : "인물 좌우에 대각 반사판 장비 배치, 자연스러운 아웃포커싱 연출.",
        script: isEn ? "This is how we sculpt creative thoughts into living plans." : "여기가 바로 우리의 아이디어가 마침내 살아서 움직이기 시작하는 기회입니다.",
        ...generateCuratedSpecs("인터뷰", newId)
      };
      modifiedScenes.push(addedScene);
    }

    const modifiedProject = {
      ...project,
      scenes: modifiedScenes,
      lastEdited: new Date().toISOString().split("T")[0],
    };

    return res.status(200).json(modifiedProject);
  }
}
