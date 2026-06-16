import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Video,
  Film,
  BookOpen,
  FolderOpen,
  TrendingUp,
  Layout,
  Layers,
  ArrowRight,
  Clock,
  Compass,
  Camera,
  User,
  Globe,
  Sliders,
  Sparkles,
  Check,
  Plus,
  Trash,
  SlidersHorizontal,
  ChevronRight,
  HelpCircle,
  FileVideo,
  Database,
  CloudUpload,
  Layers2,
  Lock,
  CreditCard,
  Phone,
  ChevronLeft,
  ShieldCheck,
  RotateCw,
  AlertCircle
} from "lucide-react";
import { TRANSLATIONS } from "./data";
import { Scene, VideoProject, Template } from "./types";
import { STATIC_TEMPLATES } from "./templates";

export default function App() {
  const [lang, setLang] = useState<"ko" | "en">("ko");
  const [view, setView] = useState<
    "landing" | "signup" | "login" | "dashboard" | "new-project" | "workspace" | "templates" | "archive" | "pricing" | "checkout"
  >("landing");

  const [user, setUser] = useState<{ name: string } | null>(null);

  // Student discount modal states
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [studentSchool, setStudentSchool] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [studentVerified, setStudentVerified] = useState(false);
  const [showStudentSuccessState, setShowStudentSuccessState] = useState(false);

  
  // Checkout & Payment states
  const [selectedPlan, setSelectedPlan] = useState<{
    id: "free" | "normal" | "pro";
    name: string;
    price: string;
    period: string;
  } | null>(null);
  const [checkoutName, setCheckoutName] = useState("");
  const [checkoutPhone, setCheckoutPhone] = useState("");
  const [checkoutCardNumber, setCheckoutCardNumber] = useState("");
  const [checkoutExpiry, setCheckoutExpiry] = useState("");
  const [checkoutCvc, setCheckoutCvc] = useState("");
  const [checkoutCountry, setCheckoutCountry] = useState("ko");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [templates, setTemplates] = useState<Template[]>(STATIC_TEMPLATES);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [focusedSceneId, setFocusedSceneId] = useState<number | null>(null);

  // Form states for New Project
  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjGoals, setNewProjGoals] = useState("");
  const [newProjTarget, setNewProjTarget] = useState("");
  const [newProjDuration, setNewProjDuration] = useState("");
  const [newProjStyle, setNewProjStyle] = useState("");
  const [newProjIdea, setNewProjIdea] = useState("");
  const [uploadedMockImage, setUploadedMockImage] = useState<string | null>(null);

  // Real File Upload & Reference Image Analysis States
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sceneFileInputRef = useRef<HTMLInputElement>(null);
  // Track the last generated/loaded visual prompt of each scene to stay strictly synchronized & avoid redundant/infinite loops
  const lastTriggeredPromptRef = useRef<Record<string, string>>({});
  const [uploadedRefFileRaw, setUploadedRefFileRaw] = useState<string | null>(null); // base64 string
  const [isDraggingScene, setIsDraggingScene] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileSize, setUploadedFileSize] = useState<string | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [uploadedImageAnalysis, setUploadedImageAnalysis] = useState<{
    mood: string;
    lighting: string;
    composition: string;
    cameraAngle: string;
    colorTone: string;
    cinematographicSummary: string;
  } | null>(null);
  const [referenceAnalysisError, setReferenceAnalysisError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Helper to compress images on the client side before uploading to prevent Vercel body-size limits (4.5MB)
  const compressImage = (file: File, maxWidth = 1024, maxHeight = 1024): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL("image/jpeg", 0.85);
            resolve(compressed);
          } else {
            resolve(e.target?.result as string);
          }
        };
        img.onerror = () => reject(new Error("Failed to load image for compression"));
        img.src = e.target?.result as string;
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  // File upload logic
  const handleRefFileUpload = async (file: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      alert(lang === "ko" 
        ? "올바른 이미지 형식을 선택해주세요 (JPG, JPEG, PNG, WEBP 지원)." 
        : "Please select a valid image file (JPG, JPEG, PNG, WEBP are supported)."
      );
      return;
    }

    const sizeInKB = (file.size / 1024).toFixed(1);
    const sizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
      : `${sizeInKB} KB`;

    setUploadedFileName(file.name);
    setUploadedFileSize(sizeStr);
    setIsAnalyzingImage(true);
    setUploadedImageAnalysis(null);
    setReferenceAnalysisError(null);

    try {
      // Compress the image on client-side to ensure Vercel body-size compliance and optimal model inference speeds
      const compressedBase64 = await compressImage(file, 1024, 1024);
      setUploadedRefFileRaw(compressedBase64);
      setUploadedMockImage(compressedBase64);

      const rawBase64Data = compressedBase64.split(",")[1];
      const res = await fetch("/api/analyze-reference", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inlineData: {
            data: rawBase64Data,
            mimeType: "image/jpeg"
          }
        })
      });

      if (res.ok) {
        const payload = await res.json();
        if (payload.success && payload.analysis) {
          setUploadedImageAnalysis(payload.analysis);
          setReferenceAnalysisError(null);
        } else if (payload.error) {
          setReferenceAnalysisError(payload.error);
          setUploadedImageAnalysis(null);
        } else {
          setReferenceAnalysisError(lang === "ko" ? "분석 중 예기치 않은 오류가 발생했습니다." : "An unexpected error occurred during analysis.");
          setUploadedImageAnalysis(null);
        }
      } else {
        let errorMsg = lang === "ko" ? "이미지 분석에 실패했습니다." : "Failed to analyze image.";
        try {
          const errData = await res.json();
          if (errData && errData.error) {
            errorMsg = errData.error;
          }
        } catch {}
        setReferenceAnalysisError(errorMsg);
        setUploadedImageAnalysis(null);
      }
    } catch (err: any) {
      console.error("Auto cinematic image analysis experienced an issue:", err);
      setReferenceAnalysisError(err.message || (lang === "ko" ? "레퍼런스 이미지 분석 중 오류가 발생했습니다." : "An error occurred during reference image analysis."));
      setUploadedImageAnalysis(null);
    } finally {
      setIsAnalyzingImage(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleRefFileUpload(e.dataTransfer.files[0]);
    }
  };

  const clearUploadedFile = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setUploadedRefFileRaw(null);
    setUploadedMockImage(null);
    setUploadedFileName(null);
    setUploadedFileSize(null);
    setUploadedImageAnalysis(null);
    setReferenceAnalysisError(null);
    setIsAnalyzingImage(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSceneRefFileUpload = async (file: File) => {
    if (!activeProject || focusedSceneId === null) return;
    const currentScene = activeProject.scenes.find((s) => s.id === focusedSceneId);
    if (!currentScene) return;

    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      alert(lang === "ko" 
        ? "올바른 이미지 형식을 선택해주세요 (JPG, JPEG, PNG, WEBP 지원)." 
        : "Please select a valid image file (JPG, JPEG, PNG, WEBP are supported)."
      );
      return;
    }

    setIsGeneratingImage(true);
    setImageGenError(null);
    setErrorLogs(null);

    try {
      // Compress the image on client-side to ensure Vercel body-size compliance and optimal model inference speeds
      const compressedBase64 = await compressImage(file, 1024, 1024);
      const rawBase64Data = compressedBase64.split(",")[1];
      
      const res = await fetch("/api/complete-scene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inlineData: {
            data: rawBase64Data,
            mimeType: "image/jpeg"
          },
          lang
        })
      });

      if (!res.ok) {
        throw new Error(lang === "ko" ? "레퍼런스 이미지 분석 및 기획 생성에 실패했습니다." : "Failed to analyze reference image and plan scene.");
      }

      const payload = await res.json();
      if (payload) {
        const updatedScenes = activeProject.scenes.map((s) => {
          if (s.id === focusedSceneId) {
            return {
              ...s,
              title: payload.title || s.title,
              description: payload.description || s.description,
              duration: payload.duration || s.duration,
              purpose: payload.purpose || s.purpose,
              framing: payload.framing || s.framing,
              guide: payload.guide || s.guide,
              script: payload.script || s.script,
              moodImage: compressedBase64,
              moodImagePrompt: "Uploaded Reference Image",
              cameraRef: payload.cameraRef || s.cameraRef,
              compositionRef: payload.compositionRef || s.compositionRef,
              lightingRef: payload.lightingRef || s.lightingRef,
              mood: payload.mood || "",
              colorTone: payload.colorTone || "",
              lighting: payload.lighting || "",
              composition: payload.composition || "",
              cameraAngle: payload.cameraAngle || "",
              shootingStyle: payload.shootingStyle || "",
              recommendedDirection: payload.recommendedDirection || "",
            };
          }
          return s;
        });

        setProjects((prev) =>
          prev.map((p) => (p.id === activeProject.id ? { ...p, scenes: updatedScenes } : p))
        );
      }
    } catch (err: any) {
      console.error("Ref image scene planning failed:", err);
      setImageGenError(err.message || "Failed to analyze reference image.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Onboarding parameters
  const [signupName, setSignupName] = useState("");
  const [signupId, setSignupId] = useState("");
  const [signupPw, setSignupPw] = useState("");
  const [loginId, setLoginId] = useState("");
  const [loginPw, setLoginPw] = useState("");

  // AI execution parameters
  const [commandText, setCommandText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isModifying, setIsModifying] = useState(false);
  const [isCompletingScene, setIsCompletingScene] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageGenRetryAttempt, setImageGenRetryAttempt] = useState(0);
  const [imageGenError, setImageGenError] = useState<string | null>(null);
  const [errorLogs, setErrorLogs] = useState<string | null>(null);

  useEffect(() => {
    setImageGenError(null);
  }, [focusedSceneId]);

  // Active dictionary
  const t = TRANSLATIONS[lang];

  // Fetch templates and projects on mount and language switch
  useEffect(() => {
    async function loadData() {
      try {
        const templatesRes = await fetch(`/api/templates?lang=${lang}`);
        if (templatesRes.ok) {
          const tData = await templatesRes.json();
          setTemplates(tData);
        }

        const projectsRes = await fetch(`/api/projects?lang=${lang}`);
        if (projectsRes.ok) {
          const pData = await projectsRes.json();
          setProjects(pData);
        }
      } catch (err) {
        console.warn("Could not fetch pre-loaded data from server, falling back to local fallback templates...", err);
      }
    }
    loadData();
  }, [lang]);

  // Set default active project and focused scene if a project is loaded
  const activeProject = projects.find((p) => p.id === activeProjectId) || null;

  useEffect(() => {
    if (activeProject && activeProject.scenes.length > 0) {
      if (focusedSceneId === null || !activeProject.scenes.some((s) => s.id === focusedSceneId)) {
        setFocusedSceneId(activeProject.scenes[0].id);
      }
    } else {
      setFocusedSceneId(null);
    }
  }, [activeProjectId, activeProject]);

  useEffect(() => {
    if (view === "checkout" && user && !checkoutName) {
      setCheckoutName(user.name);
    }
  }, [view, user]);

  const focusedScene = activeProject?.scenes.find((s) => s.id === focusedSceneId) || null;

  const isImageGenerated = !!focusedScene?.moodImage && (focusedScene.moodImage.startsWith("data:") || focusedScene.moodImage.startsWith("https://") || focusedScene.moodImage.startsWith("http://"));
  const currentReferencePrompt = focusedScene ? (focusedScene.moodImagePrompt || "").trim() : "";
  const isImageOutdated = isImageGenerated && !!focusedScene?.moodImagePromptUsed && (currentReferencePrompt !== (focusedScene?.moodImagePromptUsed || "").trim());

  // Sign up flow
  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName.trim()) return;
    setUser({ name: signupName });
    setView("dashboard");
  };

  // Checkout helper formatters
  const handleCardNumberChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 16);
    const formatted = cleaned.match(/.{1,4}/g)?.join(" ") || cleaned;
    setCheckoutCardNumber(formatted);
  };

  const handleExpiryChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 4);
    if (cleaned.length >= 3) {
      setCheckoutExpiry(cleaned.slice(0, 2) + "/" + cleaned.slice(2));
    } else {
      setCheckoutExpiry(cleaned);
    }
  };

  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "").slice(0, 11);
    if (cleaned.length > 7) {
      setCheckoutPhone(cleaned.slice(0, 3) + "-" + cleaned.slice(3, 7) + "-" + cleaned.slice(7));
    } else if (cleaned.length > 3) {
      setCheckoutPhone(cleaned.slice(0, 3) + "-" + cleaned.slice(3));
    } else {
      setCheckoutPhone(cleaned);
    }
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutName.trim()) {
      alert(lang === "ko" ? "이름을 입력해주세요." : "Please enter your name.");
      return;
    }
    if (!checkoutPhone.trim()) {
      alert(lang === "ko" ? "전화번호를 입력해주세요." : "Please enter your phone number.");
      return;
    }
    if (checkoutCardNumber.replace(/\s/g, "").length < 16) {
      alert(lang === "ko" ? "올바른 16자리 카드 번호를 입력해주세요." : "Please enter a valid 16-digit card number.");
      return;
    }
    if (!checkoutExpiry.includes("/")) {
      alert(lang === "ko" ? "카드 만기일을 입력해주세요 (MM/YY)." : "Please enter expiry date (MM/YY).");
      return;
    }
    if (checkoutCvc.length < 3) {
      alert(lang === "ko" ? "CVC 번호 3자리를 입력해주세요." : "Please enter 3-digit CVC number.");
      return;
    }

    setIsProcessingPayment(true);
    setTimeout(() => {
      setIsProcessingPayment(false);
      setShowPaymentSuccess(true);
      if (!user) {
        setUser({ name: checkoutName });
      }
    }, 1800);
  };

  // Login flow
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUser({ name: signupName || "김지우" });
    setView("dashboard");
  };

  // Create from custom planning form via Backend Gemini or Fallback Simulator
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjTitle.trim() || !newProjIdea.trim()) return;

    setIsGenerating(true);
    setErrorLogs(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newProjTitle,
          goals: newProjGoals,
          target: newProjTarget,
          duration: newProjDuration,
          style: newProjStyle,
          idea: newProjIdea,
          lang,
          referenceAnalysis: uploadedImageAnalysis,
        }),
      });

      if (!response.ok) {
        throw new Error("Generation request returned an issue.");
      }

      const newProj: VideoProject = await response.json();
      if (uploadedMockImage) {
        newProj.thumbnail = uploadedMockImage;
        if (newProj.scenes.length > 0) {
          newProj.scenes[0].moodImage = uploadedMockImage;
        }
        newProj.referenceImage = uploadedMockImage;
        newProj.referenceAnalysis = uploadedImageAnalysis || undefined;
      }

      setProjects((prev) => [newProj, ...prev]);
      setActiveProjectId(newProj.id);
      
      // Reset form
      setNewProjTitle("");
      setNewProjGoals("");
      setNewProjTarget("");
      setNewProjDuration("");
      setNewProjStyle("");
      setNewProjIdea("");
      setUploadedMockImage(null);
      setUploadedRefFileRaw(null);
      setUploadedFileName(null);
      setUploadedFileSize(null);
      setUploadedImageAnalysis(null);

      setView("workspace");
    } catch (err: any) {
      setErrorLogs(err.message || "Failed to generate video plan script.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Custom modification suggestion via prompt
  const handleModificationCommand = async (customCommand?: string) => {
    const cmd = customCommand || commandText;
    if (!cmd.trim() || !activeProject) return;

    setIsModifying(true);
    setErrorLogs(null);

    try {
      const response = await fetch("/api/modify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: activeProject,
          command: cmd,
          lang,
          focusedSceneId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to process script modifications.");
      }

      const updatedProject: VideoProject = await response.json();
      setProjects((prev) =>
        prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
      );
      setCommandText("");
    } catch (err: any) {
      setErrorLogs(err.message || "Could not apply script modifications.");
    } finally {
      setIsModifying(false);
    }
  };

  // Complete the remaining fields of the focused scene from scene description
  const handleAutoCompleteScene = async (isRegenerate = false) => {
    if (!activeProject || focusedSceneId === null) return;
    const currentScene = activeProject.scenes.find((s) => s.id === focusedSceneId);
    if (!currentScene || !currentScene.description.trim()) {
      alert(lang === "ko" ? "장면 시각 설명칸을 비워둘 수 없습니다." : "Visual scene description should not be empty.");
      return;
    }

    setIsCompletingScene(true);
    setErrorLogs(null);

    try {
      const response = await fetch("/api/complete-scene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: currentScene.description,
          lang,
          isRegenerate,
          previousOutput: isRegenerate ? {
            purpose: currentScene.purpose || "",
            framing: currentScene.framing || "",
            guide: currentScene.guide || "",
            script: currentScene.script || ""
          } : null,
          projectContext: {
            title: activeProject.title,
            goals: activeProject.goals,
            target: activeProject.target,
            style: activeProject.style,
            idea: activeProject.idea
          }
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to auto-complete scene details.");
      }

      const completedSceneDetails = await response.json();
      
      if (!completedSceneDetails) {
        throw new Error("No autocomplete details returned.");
      }
      
      const updatedScenes = activeProject.scenes.map((s) => {
        if (s.id === focusedSceneId) {
          const rawScript = completedSceneDetails.script || s.script || "";
          return {
            ...s,
            purpose: completedSceneDetails.purpose || s.purpose || "",
            framing: completedSceneDetails.framing || s.framing || "",
            guide: completedSceneDetails.guide || s.guide || "",
            script: rawScript.replace(/\n+/g, " ").replace(/\s\s+/g, " ").trim(),
          };
        }
        return s;
      });

      setProjects((prev) =>
        prev.map((p) => (p.id === activeProject.id ? { ...p, scenes: updatedScenes } : p))
      );

    } catch (err: any) {
      console.error("[ERROR] auto-complete failed:", err);
      setErrorLogs(err.message || "Failed to complete scene details.");
      alert(lang === "ko" 
        ? "자동 완성에 실패했습니다. 다시 시도해주세요." 
        : "Auto-completion failed. Please try again."
      );
    } finally {
      setIsCompletingScene(false);
    }
  };

  // Duplicate a template to create a new project
  const handleDuplicateTemplate = (template: Template) => {
    const uniqueId = "proj_" + Math.random().toString(36).substr(2, 9);
    const dateStr = new Date().toISOString().split("T")[0];

    const copiedProject: VideoProject = {
      id: uniqueId,
      title: lang === "ko" ? template.title : template.titleEn,
      goals: lang === "ko" ? template.description : template.descriptionEn,
      target: lang === "ko" ? "선택된 템플릿 타겟층" : "Selected Template Target Audience",
      duration: template.duration,
      style: lang === "ko" ? template.category : template.categoryEn,
      idea: lang === "ko" ? template.description : template.descriptionEn,
      scenes: lang === "ko" ? template.scenes : template.scenesEn,
      lastEdited: dateStr,
      thumbnail: template.thumbnail,
    };

    setProjects((prev) => [copiedProject, ...prev]);
    setActiveProjectId(copiedProject.id);
    setView("workspace");
  };

  // Update active scene parameter directly (editable working notebook)
  const updateActiveSceneField = (field: keyof Scene, value: string) => {
    if (!activeProject || focusedSceneId === null) return;

    const updatedScenes = activeProject.scenes.map((s) => {
      if (s.id === focusedSceneId) {
        return { ...s, [field]: value };
      }
      return s;
    });

    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? { ...p, scenes: updatedScenes } : p))
    );
  };

  // Add a blank scene manually inside Workspace Left Panel
  const handleAddSceneManually = () => {
    if (!activeProject) return;
    const nextId = activeProject.scenes.length > 0 ? Math.max(...activeProject.scenes.map((s) => s.id)) + 1 : 1;
    const newSceneInstance: Scene = {
      id: nextId,
      title: lang === "ko" ? `씬 ${nextId}: 새로운 촬영 파트` : `Scene ${nextId}: New Shooting Seg`,
      description: lang === "ko" ? "이 장면에 노출될 시각 정보나 행동 컷을 묘사하세요." : "Describe the visual narrative or character action.",
      duration: "0:15",
      purpose: lang === "ko" ? "장면의 연출 목적" : "Core objective of this scene",
      framing: lang === "ko" ? "권장 각도 (예: 미디엄 접사)" : "Recommended framing style",
      guide: lang === "ko" ? "조명, 장소 등 프로덕션 지침" : "Production and camera gear setups",
      script: lang === "ko" ? "나레이션 문구나 더빙 대사" : "Voice narration script",
      moodImage: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
      cameraRef: "4K 24fps, Prime 35mm lens.",
      compositionRef: "Centered balance with negative margins.",
      lightingRef: "Soft white fill panel."
    };

    const updated = [...activeProject.scenes, newSceneInstance];
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? { ...p, scenes: updated } : p))
    );
    setFocusedSceneId(nextId);
  };

  // Delete scene from current project
  const handleDeleteScene = (sceneId: number) => {
    if (!activeProject) return;
    const updated = activeProject.scenes.filter((s) => s.id !== sceneId);
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? { ...p, scenes: updated } : p))
    );
    if (focusedSceneId === sceneId) {
      setFocusedSceneId(updated[0]?.id || null);
    }
  };

  // Mock File Upload Simulator
  const triggerMockUpload = () => {
    // Array of beautiful alternative stock camera setups
    const mockRefsList = [
      "https://images.unsplash.com/photo-1516216628859-9bccecad13fc?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1512486130939-2c4f79935e4f?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80",
    ];
    const picked = mockRefsList[Math.floor(Math.random() * mockRefsList.length)];
    setUploadedMockImage(picked);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#111111] text-[#E5E5E5] font-sans antialiased selection:bg-[#60A5FA]/30 selection:text-white">
      
      {/* 1. TOP HEADER NAVIGATION */}
      <header className="sticky top-0 z-40 w-full border-b border-[#2A2A2A] bg-[#111111]/85 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <button
            onClick={() => setView("landing")}
            className="flex items-center gap-2 font-mono text-xl tracking-widest text-[#FFFFFF] font-extrabold hover:opacity-80 transition-all cursor-pointer"
            id="header-logo"
            style={{ fontFamily: "'Space Grotesk', system-ui" }}
          >
            <span className="h-6 w-1 bg-[#60A5FA] rounded-full inline-block"></span>
            {t.logo}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400">
            <button
              onClick={() => setView("templates")}
              className={`hover:text-white transition-all cursor-pointer ${
                view === "templates" ? "text-white underline underline-offset-4 decoration-[#60A5FA]" : ""
              }`}
              id="nav-templates"
            >
              {t.templates}
            </button>
            <button
              onClick={() => setView("archive")}
              className={`hover:text-white transition-all cursor-pointer ${
                view === "archive" ? "text-white underline underline-offset-4 decoration-[#60A5FA]" : ""
              }`}
              id="nav-archive"
            >
              {t.archive}
            </button>
            <button
              onClick={() => setView("pricing")}
              className={`hover:text-white transition-all cursor-pointer ${
                view === "pricing" ? "text-white underline underline-offset-4 decoration-[#60A5FA]" : ""
              }`}
              id="nav-pricing"
            >
              {t.pricing}
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {/* Language Switch Button */}
          <button
            onClick={() => setLang((prev) => (prev === "ko" ? "en" : "ko"))}
            className="flex items-center gap-2 border border-[#2A2A2A] hover:bg-[#1A1A1A] transition-all px-3 py-1.5 rounded-md text-xs font-mono tracking-wider cursor-pointer text-gray-300"
            id="lang-switch-btn"
          >
            <Globe className="h-3 w-3 text-[#60A5FA]" />
            {lang === "ko" ? "ENGLISH" : "한국어"}
          </button>

          {/* User Section / Auth States */}
          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-block text-xs text-gray-400 font-mono">
                {user.name && user.name === "김지우" && lang === "ko"
                  ? "김지우님의 Workspace"
                  : user.name + t.welcomeSuffix}
              </span>
              <button
                onClick={() => setView("dashboard")}
                className="bg-[#222222] text-[#FFFFFF] hover:bg-[#333333] transition-all px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer"
                id="header-workspace-btn"
              >
                Dashboard
              </button>
              <button
                onClick={() => {
                  setUser(null);
                  setView("landing");
                }}
                className="text-xs text-gray-500 hover:text-white transition-all"
                id="header-logout-btn"
              >
                {t.logout}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setView("login")}
                className="text-gray-400 hover:text-white text-xs px-3 py-1.5 font-medium cursor-pointer"
                id="header-login-btn"
              >
                {t.login}
              </button>
              <button
                onClick={() => setView("signup")}
                className="bg-white text-black hover:bg-gray-200 transition-all font-semibold text-xs px-3 py-1.5 rounded-sm flex items-center gap-1.5 cursor-pointer"
                id="header-signup-btn"
              >
                {t.signup}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* CORE VIEW SCREEN SWITCHER */}
      <main className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          
          {/* ==================== 1. LANDING PAGE ==================== */}
          {view === "landing" && (
            <motion.div
              key="landing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col space-y-24 pb-20"
            >
              {/* HERO SECTION */}
              <section className="max-w-4xl mx-auto text-center px-6 pt-20 space-y-6">
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                  className="inline-flex items-center gap-2 bg-[#1A1A1A] border border-[#2A2A2A] rounded-full px-4 py-1.5 text-xs text-gray-300 font-mono"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#60A5FA]" />
                  <span>Notion for Video Planning • MONT Prototype</span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.4 }}
                  className="text-3xl md:text-5xl lg:text-[44px] font-extrabold tracking-tight text-white leading-tight"
                  style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
                >
                  {t.heroTitle}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="max-w-xl mx-auto text-md md:text-lg text-gray-400 font-normal leading-relaxed"
                >
                  {t.heroSubtitle}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.4, duration: 0.4 }}
                  className="flex flex-wrap items-center justify-center gap-3 pt-4"
                >
                  <button
                    onClick={() => {
                      if (user) setView("dashboard");
                      else setView("signup");
                    }}
                    className="bg-[#60A5FA] text-[#0A0A0A] hover:bg-[#60A5FA]/90 transition-all font-bold px-6 py-3 rounded-sm flex items-center gap-2 cursor-pointer"
                    id="hero-start-free-btn"
                  >
                    {t.startFree}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      // Navigate to first default project workspace directly
                      if (projects.length > 0) {
                        setActiveProjectId(projects[0].id);
                        setView("workspace");
                      } else {
                        setView("templates");
                      }
                    }}
                    className="border border-[#2D2D2D] text-gray-300 hover:text-white hover:bg-[#1C1C1C] transition-all px-6 py-3 rounded-sm text-sm font-semibold cursor-pointer"
                    id="hero-watch-demo-btn"
                  >
                    {t.watchDemo}
                  </button>
                </motion.div>
              </section>

              {/* REALISTIC WORKSPACE PREVIEW (THREE-PANEL) */}
              <section className="max-w-7xl mx-auto w-full px-6">
                <div className="text-center space-y-2 mb-8">
                  <h2 className="text-sm font-semibold tracking-wider text-[#60A5FA] uppercase font-mono">
                    {t.previewTitle}
                  </h2>
                  <p className="text-xs text-gray-500 font-mono">
                    Workspace Interactive Model (No-code structure view)
                  </p>
                </div>

                <div className="border border-[#252525] rounded-lg bg-[#141414] shadow-2xl overflow-hidden relative">
                  {/* Mock Window Top Bar */}
                  <div className="bg-[#1C1C1C] border-b border-[#252525] px-4 py-3 flex items-center justify-between text-xs text-gray-400 font-mono">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/40 inline-block"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/40 inline-block"></span>
                      <span className="w-2.5 h-2.5 rounded-full bg-green-500/40 inline-block"></span>
                      <span className="ml-2 text-gray-500 select-none">|</span>
                      <span className="text-white font-semibold">
                        {lang === "ko" ? "캠퍼스 인터뷰 기획서.mont" : "Campus Interview Specs.mont"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[#60A5FA]">● Active Planning Scene</span>
                      <span className="text-gray-600">|</span>
                      <span>Notion Mode</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-12 min-h-[420px] text-xs">
                    {/* Panel 1: Scene List (20%) */}
                    <div className="col-span-3 border-r border-[#222222] bg-[#111111]/50 p-4 space-y-4">
                      <div>
                        <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                          Scenario Structure
                        </p>
                        <h4 className="text-xs font-extrabold text-white mt-1">
                          {lang === "ko" ? "캠퍼스 메이커 투어" : "Campus Creator Tour"}
                        </h4>
                      </div>

                      <div className="space-y-1.5">
                        <div className="p-2 rounded bg-[#1C1C1C] border border-[#2A2A2A] text-white flex items-center justify-between">
                          <span className="truncate">01. {lang === "ko" ? "도입: 메이커스페이스" : "Intro: Makerspace"}</span>
                          <span className="text-[9px] bg-[#60A5FA]/20 text-[#60A5FA] px-1 rounded">Focused</span>
                        </div>
                        <div className="p-2 rounded hover:bg-[#181818] text-gray-500 flex items-center justify-between transition-all select-none">
                          <span className="truncate">02. {lang === "ko" ? "창작 열기와 장비 접사" : "Tech Gear Closeups"}</span>
                        </div>
                        <div className="p-2 rounded hover:bg-[#181818] text-gray-500 flex items-center justify-between transition-all select-none">
                          <span className="truncate">03. {lang === "ko" ? "선배 수석기 기획 인터뷰" : "Lead Designer Interview"}</span>
                        </div>
                      </div>

                      <button className="w-full text-left py-2 px-3 border border-dashed border-[#2F2F2F] text-gray-500 rounded hover:text-white hover:border-white transition-all select-none">
                        + Add Scene
                      </button>
                    </div>

                    {/* Panel 2: Planning Area (55%) */}
                    <div className="col-span-6 bg-[#141414] p-5 space-y-4 overflow-y-auto max-h-[460px]">
                      <div className="border-b border-[#222222] pb-3">
                        <span className="text-[10px] bg-gray-800 text-gray-300 font-mono px-2 py-0.5 rounded">
                          Scene 1 Specs
                        </span>
                        <h3 className="text-base font-bold text-white mt-1">
                          {lang === "ko" ? "메커스 테마 인트로" : "Makers Theme Intro"}
                        </h3>
                      </div>

                      <div className="space-y-3 font-sans">
                        <div>
                          <label className="text-[10px] text-gray-500 font-mono uppercase">
                            Visual Scene Description (영상 설명)
                          </label>
                          <p className="text-gray-300 mt-1 leading-relaxed bg-[#191919] p-2.5 rounded border border-[#222222]">
                            {lang === "ko"
                              ? "학교 상상관 메이커스튜디오 로비, 대형 포스터 뒤편에서 카메라가 크리에이터 동아리 학생의 옆얼굴 쪽으로 로우 앵글 트래킹 기법 진행."
                              : "Makerspace Studio lobby. Camera tracks low beside a design student reading circuit blueprints on custom light tables."}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] text-gray-500 font-mono">ESTIMATED DURATION</label>
                            <p className="text-white font-mono mt-0.5">0:15 sec</p>
                          </div>
                          <div>
                            <label className="text-[10px] text-gray-500 font-mono">SHOOTING PURPOSE</label>
                            <p className="text-white mt-0.5">{lang === "ko" ? "브랜드 가치 첫인상 각인" : "Verify initial studio focus"}</p>
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] text-gray-500 font-mono uppercase">Script / Narration (대사 및 나레이션)</label>
                          <p className="text-gray-300 font-sans italic p-2 rounded border border-[#222222] bg-[#111111]/40 border-l-[#60A5FA] border-l-2 text-xs md:text-[11px] leading-relaxed">
                            "{lang === "ko"
                              ? "단 일 초의 가벼운 아이디어도, 가공 가능한 리얼 시나리오로 만들어지는 그 시작점."
                              : "Even a fleeting, single-line idea can construct a highly polished production scene blueprint."}"
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Panel 3: Reference Area (25%) */}
                    <div className="col-span-3 border-l border-[#222222] bg-[#111111]/50 p-4 space-y-4">
                      <p className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                        Cinematic Reference
                      </p>

                      <div className="space-y-3">
                        <div className="rounded-md overflow-hidden border border-[#2A2A2A] h-28 relative">
                          <img
                            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=400&q=80"
                            alt="Reference"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute bottom-2 left-2 bg-black/70 px-1.5 py-0.5 rounded text-[8px] font-mono text-[#60A5FA]">
                            Unsplash Light Map
                          </div>
                        </div>

                        <div className="space-y-2 text-[10px] font-mono text-gray-400">
                          <div>
                            <span className="text-white block font-sans">Camera Focus</span>
                            <span>4K 24fps, Prime 35mm lens.</span>
                          </div>
                          <div>
                            <span className="text-white block font-sans">Lighting Color</span>
                            <span>Golden Hour warm orange.</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* THREE FEATURES SECTION */}
              <section className="max-w-7xl mx-auto px-6 w-full space-y-12">
                <div className="text-center space-y-3">
                  <h2 className="text-3xl font-extrabold text-[#FFFFFF]" style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
                    {t.featuresTitle}
                  </h2>
                  <p className="max-w-xl mx-auto text-sm text-gray-400">
                    {t.featuresSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Feature 1 */}
                  <div className="bg-[#161616] border border-[#252525] p-6 space-y-4 hover:border-[#60A5FA]/40 transition-all rounded-sm">
                    <div className="h-10 w-10 rounded bg-[#60A5FA]/10 flex items-center justify-center text-[#60A5FA]">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{t.feat1Title}</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">{t.feat1Desc}</p>
                  </div>

                  {/* Feature 2 */}
                  <div className="bg-[#161616] border border-[#252525] p-6 space-y-4 hover:border-[#60A5FA]/40 transition-all rounded-sm">
                    <div className="h-10 w-10 rounded bg-[#60A5FA]/10 flex items-center justify-center text-[#60A5FA]">
                      <Film className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{t.feat2Title}</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">{t.feat2Desc}</p>
                  </div>

                  {/* Feature 3 */}
                  <div className="bg-[#161616] border border-[#252525] p-6 space-y-4 hover:border-[#60A5FA]/40 transition-all rounded-sm">
                    <div className="h-10 w-10 rounded bg-[#60A5FA]/10 flex items-center justify-center text-[#60A5FA]">
                      <Camera className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-white">{t.feat3Title}</h3>
                    <p className="text-xs text-gray-400 leading-relaxed">{t.feat3Desc}</p>
                  </div>
                </div>
              </section>

              {/* WORKFLOW ROADMAP */}
              <section className="bg-[#151515] py-20 border-y border-[#202020] w-full">
                <div className="max-w-7xl mx-auto px-6 space-y-12">
                  <div className="text-center space-y-3">
                    <h2 className="text-2xl md:text-3xl font-extrabold text-white">
                      {t.workflowTitle}
                    </h2>
                    <p className="text-xs text-gray-400 font-mono">
                      {t.workflowSubtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
                    {/* Step 1 */}
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className="h-12 w-12 rounded-full border-2 border-[#60A5FA] bg-[#111111] flex items-center justify-center text-white font-mono font-bold text-sm">
                        01
                      </div>
                      <h4 className="text-base font-bold text-white">{t.step1}</h4>
                      <p className="max-w-xs text-xs text-gray-400 leading-relaxed">{t.step1Desc}</p>
                    </div>

                    {/* Step 2 */}
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className="h-12 w-12 rounded-full border-2 border-[#2A2A2A] bg-[#111111] flex items-center justify-center text-white font-mono font-bold text-sm">
                        02
                      </div>
                      <h4 className="text-base font-bold text-white">{t.step2}</h4>
                      <p className="max-w-xs text-xs text-gray-400 leading-relaxed">{t.step2Desc}</p>
                    </div>

                    {/* Step 3 */}
                    <div className="flex flex-col items-center text-center space-y-3">
                      <div className="h-12 w-12 rounded-full border-2 border-[#2A2A2A] bg-[#111111] flex items-center justify-center text-white font-mono font-bold text-sm">
                        03
                      </div>
                      <h4 className="text-base font-bold text-white">{t.step3}</h4>
                      <p className="max-w-xs text-xs text-gray-400 leading-relaxed">{t.step3Desc}</p>
                    </div>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {/* ==================== 2. SIGN UP PAGE ==================== */}
          {view === "signup" && (
            <motion.div
              key="signup"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-md mx-auto w-full px-6 py-24 flex-1 flex flex-col justify-center"
            >
              <div className="border border-[#2D2D2D] bg-[#151515] p-8 rounded shadow-xl space-y-6">
                <div className="space-y-2 text-center">
                  <h2 className="text-2xl font-extrabold text-white" style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
                    {t.signupTitle}
                  </h2>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {t.signupSubtitle}
                  </p>
                </div>

                <form onSubmit={handleSignUpSubmit} className="space-y-4">
                  <div className="space-y-1.5Fixed">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.nameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t.namePlaceholder}
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                      id="signup-name-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.idLabel}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t.idPlaceholder}
                      value={signupId}
                      onChange={(e) => setSignupId(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                      id="signup-id-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.pwLabel}
                    </label>
                    <input
                      type="password"
                      required
                      placeholder={t.pwPlaceholder}
                      value={signupPw}
                      onChange={(e) => setSignupPw(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                      id="signup-pw-input"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#60A5FA] text-black font-extrabold py-2.5 rounded hover:bg-[#60A5FA]/90 transition-all text-sm cursor-pointer"
                    id="signup-submit-btn"
                  >
                    {t.signup}
                  </button>
                </form>

                <div className="text-center">
                  <button
                    onClick={() => setView("login")}
                    className="text-xs text-gray-400 hover:text-white transition-all underline cursor-pointer"
                  >
                    {lang === "ko" ? "이미 계정이 있으신가요? 로그인하기" : "Already registered? Login here"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== 3. LOGIN PAGE ==================== */}
          {view === "login" && (
            <motion.div
              key="login"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-md mx-auto w-full px-6 py-24 flex-1 flex flex-col justify-center"
            >
              <div className="border border-[#2D2D2D] bg-[#151515] p-8 rounded shadow-xl space-y-6">
                <div className="space-y-2 text-center">
                  <h2 className="text-2xl font-extrabold text-white" style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
                    {t.loginTitle}
                  </h2>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    {t.loginSubtitle}
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.idLabel}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={t.idPlaceholder}
                      value={loginId}
                      onChange={(e) => setLoginId(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                      id="login-id-input"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.pwLabel}
                    </label>
                    <input
                      type="password"
                      required
                      placeholder={t.pwPlaceholder}
                      value={loginPw}
                      onChange={(e) => setLoginPw(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                      id="login-pw-input"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-[#60A5FA] text-black font-extrabold py-2.5 rounded hover:bg-[#60A5FA]/90 transition-all text-sm cursor-pointer"
                    id="login-submit-btn"
                  >
                    {t.login}
                  </button>
                </form>

                <div className="text-center">
                  <button
                    onClick={() => setView("signup")}
                    className="text-xs text-gray-400 hover:text-white transition-all underline cursor-pointer"
                  >
                    {lang === "ko" ? "아직 계정이 없으신가요? 회원가입하기" : "No account? Register here"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== 4. DASHBOARD ==================== */}
          {view === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-7xl mx-auto w-full px-6 py-12 space-y-12"
            >
              {/* Workspace Header Panel */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-[#222222] pb-8">
                <div className="space-y-2">
                  <h2 className="text-2xl md:text-3xl font-extrabold text-white flex items-center gap-2">
                    <Layout className="h-6 w-6 text-[#60A5FA]" />
                    {user?.name || "김지우"}{t.welcomeSuffix}
                  </h2>
                  <p className="text-sm text-gray-400">
                    {t.welcomeTipMessage}
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setView("new-project");
                    }}
                    className="bg-[#60A5FA] text-black hover:bg-[#60A5FA]/90 transition-all font-bold text-xs px-4 py-2.5 rounded flex items-center gap-2 cursor-pointer"
                    id="dash-new-project-btn"
                  >
                    <Plus className="h-4 w-4" />
                    {t.newProjectBtn}
                  </button>
                  <button
                    onClick={() => setView("templates")}
                    className="border border-[#2D2D2D] text-gray-300 hover:bg-[#1C1C1C] transition-all px-4 py-2.5 rounded text-xs font-semibold cursor-pointer"
                  >
                    {t.templates}
                  </button>
                </div>
              </div>

              {/* THREE REFINED GRID SECTION: RECENT ARCHIVE / SUGGESTION TEMPLATE / QUICKSTART */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left side: Recent Plans (Archive) - 64% */}
                <div className="lg:col-span-8 space-y-4">
                  <h3 className="text-sm font-semibold tracking-wider text-gray-400 uppercase font-mono flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-[#60A5FA]" />
                    {t.recentProjects}
                  </h3>

                  {projects.length === 0 ? (
                    <div className="border border-dashed border-[#2A2A2A] rounded p-12 text-center text-gray-500 space-y-3">
                      <FileVideo className="h-10 w-10 mx-auto text-gray-600" />
                      <p className="text-xs">보관된 기획 블루프린트가 비어 있습니다.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {projects.slice(0, 4).map((p) => (
                        <div
                          key={p.id}
                          onClick={() => {
                            setActiveProjectId(p.id);
                            setView("workspace");
                          }}
                          className="border border-[#222222] bg-[#161616] rounded overflow-hidden flex flex-col justify-between hover:border-[#60A5FA]/50 transition-all cursor-pointer group"
                        >
                          <div className="h-28 grayscale group-hover:grayscale-0 transition-all duration-300 relative bg-neutral-900">
                            {p.thumbnail ? (
                              <img
                                src={p.thumbnail}
                                alt={p.title}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80";
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-[#202020] text-gray-600">
                                <Film className="h-8 w-8" />
                              </div>
                            )}
                            <div className="absolute top-2 right-2 bg-black/75 rounded text-[9px] font-mono px-1.5 py-0.5 text-gray-300">
                              {p.scenes.length} Scenes
                            </div>
                          </div>

                          <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                            <div className="space-y-1">
                              <h4 className="text-sm font-bold text-white truncate group-hover:text-[#60A5FA] transition-all">{p.title}</h4>
                              <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">
                                {p.goals}
                              </p>
                            </div>

                            <div className="pt-2 border-t border-[#222222] flex items-center justify-between text-[10px] font-mono text-gray-500">
                              <span>
                                {t.lastEditedText}: {p.lastEdited}
                              </span>
                              <span
                                className="text-[#60A5FA] group-hover:underline flex items-center gap-0.5 font-sans font-semibold"
                              >
                                {t.continueBtn}
                                <ChevronRight className="h-3 w-3" />
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right side: Suggested templates - 36% */}
                <div className="lg:col-span-4 space-y-4">
                  <h3 className="text-sm font-semibold tracking-wider text-gray-400 uppercase font-mono flex items-center gap-2">
                    <Compass className="h-4 w-4 text-[#60A5FA]" />
                    {t.recommendedTemplates}
                  </h3>

                  <div className="space-y-3">
                    {templates.slice(0, 3).map((tp) => (
                      <div
                        key={tp.id}
                        onClick={() => handleDuplicateTemplate(tp)}
                        className="bg-[#151515] border border-[#232323] hover:border-[#60A5FA]/50 rounded p-4 flex items-center gap-3 cursor-pointer transition-all"
                      >
                        <div className="h-12 w-12 rounded overflow-hidden flex-shrink-0 bg-neutral-900">
                          <img
                            src={tp.thumbnail}
                            alt={tp.title}
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80";
                            }}
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] text-[#60A5FA] bg-[#60A5FA]/10 px-1 rounded font-mono">
                              {lang === "ko" ? tp.category : tp.categoryEn}
                            </span>
                            <span className="text-[9px] text-gray-500">{tp.duration}</span>
                          </div>
                          <h4 className="text-xs font-bold text-white truncate">
                            {lang === "ko" ? tp.title : tp.titleEn}
                          </h4>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pricing Discount Flag */}
                  <div className="border border-spaced border-[#2A2A2A] bg-[#131313] p-4 rounded text-center space-y-1 text-xs">
                    <span className="bg-[#60A5FA]/20 text-[#60A5FA] font-mono text-[9px] tracking-widest px-2 py-0.5 rounded font-extrabold uppercase">
                      STUDENT BENEFIT
                    </span>
                    <p className="text-white font-bold pt-1">
                      {lang === "ko" ? "학생 증명 시 Normal 요금제 50% 즉시 감면" : "Connect with student ID for 50% discount"}
                    </p>
                    <button
                      onClick={() => setView("pricing")}
                      className="text-[#60A5FA] font-semibold text-[10px] block mx-auto hover:underline"
                    >
                      {lang === "ko" ? "요금제 보러 가기" : "Browse pricing charts"} →
                    </button>
                  </div>
                </div>

              </div>
            </motion.div>
          )}

          {/* ==================== 5. NEW PROJECT VIEW ==================== */}
          {view === "new-project" && (
            <motion.div
              key="new-project"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-3xl mx-auto w-full px-6 py-12"
            >
              <div className="border border-[#2B2B2B] bg-[#141414] p-8 rounded shadow-2xl space-y-6">
                <div className="border-b border-[#2A2A2A] pb-4 space-y-1">
                  <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-[#60A5FA]" />
                    {t.newProjectHead}
                  </h2>
                  <p className="text-xs text-gray-400">
                    {t.newProjectSub}
                  </p>
                </div>

                {errorLogs && (
                  <div className="bg-red-500/10 border border-red-500/30 rounded p-3 text-xs text-red-400 font-mono">
                    Warning: {errorLogs}
                  </div>
                )}

                <form onSubmit={handleCreateProject} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Project Title */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                        {t.projTitle} *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={t.projTitlePlaceholder}
                        value={newProjTitle}
                        onChange={(e) => setNewProjTitle(e.target.value)}
                        className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                        id="new-proj-title"
                      />
                    </div>

                    {/* Movie Duration */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                        {t.projDuration}
                      </label>
                      <input
                        type="text"
                        placeholder={t.projDurationPlaceholder}
                        value={newProjDuration}
                        onChange={(e) => setNewProjDuration(e.target.value)}
                        className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                        id="new-proj-duration"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Target audience */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                        {t.projTarget}
                      </label>
                      <input
                        type="text"
                        placeholder={t.projTargetPlaceholder}
                        value={newProjTarget}
                        onChange={(e) => setNewProjTarget(e.target.value)}
                        className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                        id="new-proj-target"
                      />
                    </div>

                    {/* Styling preferences */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                        {t.projStyle}
                      </label>
                      <input
                        type="text"
                        placeholder={t.projStylePlaceholder}
                        value={newProjStyle}
                        onChange={(e) => setNewProjStyle(e.target.value)}
                        className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                        id="new-proj-style"
                      />
                    </div>
                  </div>

                  {/* Directing goals */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.projGoals}
                    </label>
                    <input
                      type="text"
                      placeholder={t.projGoalsPlaceholder}
                      value={newProjGoals}
                      onChange={(e) => setNewProjGoals(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all"
                      id="new-proj-goals"
                    />
                  </div>

                  {/* Big Video Idea */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block">
                      {t.projIdea} *
                    </label>
                    <textarea
                      rows={4}
                      required
                      placeholder={t.projIdeaPlaceholder}
                      value={newProjIdea}
                      onChange={(e) => setNewProjIdea(e.target.value)}
                      className="w-full bg-[#111111] border border-[#2D2D2D] rounded px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#60A5FA] transition-all leading-relaxed resize-none"
                      id="new-proj-idea"
                    />
                  </div>

                  {/* Real Drag and Drop File Upload Component */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-gray-400 block font-semibold">
                      {lang === "ko" ? "레퍼런스 스타일 업로드 (선택)" : "Reference Style Upload (Optional)"}
                    </label>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/png, image/jpg, image/jpeg, image/webp"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleRefFileUpload(e.target.files[0]);
                        }
                      }}
                    />
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => {
                        if (!isAnalyzingImage && !uploadedRefFileRaw) {
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`border-2 border-dashed rounded-lg p-5 text-center transition-all min-h-[120px] flex flex-col items-center justify-center space-y-2 select-none ${
                        isDragging 
                          ? "border-[#60A5FA] bg-[#60A5FA]/5" 
                          : uploadedRefFileRaw 
                            ? "border-[#2D2D2D] bg-[#0c0c0c]/40" 
                            : "border-[#2E2E2E] hover:border-[#60A5FA] hover:bg-[#1A1A1A] cursor-pointer"
                      }`}
                    >
                      {isAnalyzingImage ? (
                        /* Uploading State */
                        <div className="flex flex-col items-center justify-center space-y-2.5 py-4">
                          <div className="animate-spin h-6 w-6 border-2 border-t-transparent border-[#60A5FA] rounded-full" />
                          <p className="text-xs font-semibold text-[#60A5FA] font-mono tracking-wider">
                            {lang === "ko" ? "업로드 중..." : "Uploading & Analyzing..."}
                          </p>
                          <p className="text-[10px] text-gray-500 font-sans">
                            {lang === "ko" ? "Gemini가 시네마틱 무드 및 앵글을 해독하고 있습니다" : "Gemini is deciphering cinematic mood & angles..."}
                          </p>
                        </div>
                      ) : uploadedRefFileRaw ? (
                        /* Completed State with Preview */
                        <div className="w-full text-left space-y-3.5">
                          <div className="flex items-start gap-4">
                            <div className="relative h-16 w-24 rounded border border-[#2F2F2F] overflow-hidden shrink-0 bg-black">
                              <img
                                src={uploadedRefFileRaw}
                                alt="Reference preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                              <p className="text-xs text-white font-semibold font-mono truncate">
                                {uploadedFileName}
                              </p>
                              <p className="text-[10px] text-gray-500 font-mono">
                                {uploadedFileSize}
                              </p>
                              <button
                                type="button"
                                onClick={clearUploadedFile}
                                className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer font-sans"
                              >
                                <Trash className="h-3 w-3" />
                                {lang === "ko" ? "이미지 제거" : "Remove"}
                              </button>
                            </div>
                          </div>

                          {/* Analysis Side Panel under Upload Area */}
                          {uploadedImageAnalysis && !referenceAnalysisError && (
                            <div className="bg-[#1C1C1C] border border-[#2B2B2B] rounded-md p-3 space-y-2 font-mono text-[11px] text-gray-300">
                              <div className="flex items-center gap-1.5 text-[#60A5FA] border-b border-[#282828] pb-1.5 font-bold text-[10px]">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>{lang === "ko" ? "AI 구도 정보 자동 분석 완료" : "AI Cinematic Visual Analysis Profile"}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                <div>
                                  <span className="text-gray-500 text-[10px]">{lang === "ko" ? "무드" : "Mood"}:</span>
                                  <span className="text-white block font-sans font-medium truncate">{uploadedImageAnalysis.mood}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500 text-[10px]">{lang === "ko" ? "조명" : "Lighting"}:</span>
                                  <span className="text-white block font-sans font-medium truncate">{uploadedImageAnalysis.lighting}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500 text-[10px]">{lang === "ko" ? "구도" : "Composition"}:</span>
                                  <span className="text-white block font-sans font-medium truncate">{uploadedImageAnalysis.composition}</span>
                                </div>
                                <div>
                                  <span className="text-gray-500 text-[10px]">{lang === "ko" ? "카메라 앵글" : "Camera Angle"}:</span>
                                  <span className="text-white block font-sans font-medium truncate">{uploadedImageAnalysis.cameraAngle}</span>
                                </div>
                                <div className="col-span-2 mt-1">
                                  <span className="text-gray-500 text-[10px]">{lang === "ko" ? "색감" : "Color Tone"}:</span>
                                  <span className="text-white block font-sans font-medium truncate">{uploadedImageAnalysis.colorTone}</span>
                                </div>
                              </div>
                              <div className="pt-1.5 border-t border-[#252525] text-[10px] text-gray-400 font-sans italic leading-relaxed">
                                {uploadedImageAnalysis.cinematographicSummary}
                              </div>
                            </div>
                          )}

                          {/* Failure State Panel */}
                          {referenceAnalysisError && !uploadedImageAnalysis && (
                            <div className="bg-[#1C1111] border border-[#442222] rounded-md p-3 space-y-2 font-mono text-[11px] text-red-300">
                              <div className="flex items-center gap-1.5 text-red-400 border-b border-[#2D1616] pb-1.5 font-bold text-[10px]">
                                <AlertCircle className="h-3.5 w-3.5" />
                                <span>{lang === "ko" ? "분석 실패" : "Analysis Failed"}</span>
                              </div>
                              <div className="text-[11px] text-red-200 leading-relaxed font-sans">
                                {referenceAnalysisError}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Empty State */
                        <div className="flex flex-col items-center justify-center space-y-1.5 py-4">
                          <CloudUpload className="h-6 w-6 text-gray-500" />
                          <p className="text-xs text-gray-300 font-extrabold font-sans">
                            {lang === "ko" ? "레퍼런스 이미지를 업로드하세요" : "Upload Cinematic Reference Image"}
                          </p>
                          <p className="text-[10px] text-gray-500">
                            {lang === "ko" ? "클릭하거나 이미지를 여기 드래그앤드롭 하세요" : "Click or drag/drop your image here"}
                          </p>
                          <p className="text-[9px] text-[#60A5FA] font-mono uppercase tracking-widest pt-1">
                            JPG • PNG • WEBP
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Trigger Action */}
                  <div className="pt-4 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setView("dashboard")}
                      className="border border-[#2C2C2C] hover:bg-[#1C1C1C] text-gray-400 hover:text-white text-xs px-4 py-2.5 rounded font-semibold cursor-pointer"
                    >
                      {lang === "ko" ? "취소" : "Cancel"}
                    </button>
                    <button
                      type="submit"
                      disabled={isGenerating}
                      className="bg-[#60A5FA] disabled:bg-[#60A5FA]/50 text-black px-6 py-2.5 rounded text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all"
                      id="new-proj-generate-submit"
                    >
                      {isGenerating ? (
                        <>
                          <div className="animate-spin h-3.5 w-3.5 border-2 border-black border-t-transparent rounded-full" />
                          {t.generatingBtn}
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          {t.generateBtn}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* ==================== 6. WORKSPACE VIEW (THE CORE FEATURE) ==================== */}
          {view === "workspace" && (
            <motion.div
              key="workspace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col min-h-[calc(100vh-73px)] relative"
            >
              {/* If no active project, show empty block */}
              {!activeProject ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-12 space-y-3">
                  <Film className="h-12 w-12 text-gray-700" />
                  <p className="text-sm text-gray-400">활성화된 프로젝트가 없습니다.</p>
                  <button
                    onClick={() => setView("templates")}
                    className="bg-[#60A5FA] text-black font-extrabold py-1.5 px-3 rounded text-xs"
                  >
                    템플릿 보러 가기
                  </button>
                </div>
              ) : (
                <div className="flex-1 grid grid-cols-12 overflow-hidden">
                  
                  {/* LEFT PANEL (20%): Scene List */}
                  <aside className="col-span-12 lg:col-span-2 border-r border-[#242424] bg-[#111111]/80 p-5 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      {/* Project Header Spec */}
                      <div className="border-b border-[#252525] pb-3 space-y-1">
                        <span className="text-[9px] uppercase tracking-widest text-[#60A5FA] font-mono leading-none">
                          PLANNING SCENE_SHEET
                        </span>
                        <h3 className="text-sm font-extrabold text-white truncate max-w-full">
                          {activeProject.title}
                        </h3>
                        <p className="text-[10px] text-gray-500 font-mono truncate">
                          Last mod: {activeProject.lastEdited}
                        </p>
                      </div>

                      {/* Scene Lists */}
                      <div className="space-y-1">
                        <p className="text-[10px] font-mono text-gray-500 tracking-wider font-semibold uppercase px-1">
                          {t.sceneList}
                        </p>

                        <div className="space-y-1 pt-1.5 overflow-y-auto max-h-[400px]">
                          {activeProject.scenes.map((s, index) => {
                            const isFocused = s.id === focusedSceneId;
                            return (
                              <button
                                key={s.id}
                                onClick={() => setFocusedSceneId(s.id)}
                                className={`w-full text-left p-2.5 rounded text-xs flex items-center justify-between group transition-all cursor-pointer ${
                                  isFocused
                                    ? "bg-[#1C1C1C] border border-[#2C2C2C] text-white font-semibold"
                                    : "text-gray-500 hover:text-white hover:bg-[#151515]"
                                }`}
                              >
                                <span className="truncate flex-1">
                                  {index + 1}. {s.title}
                                </span>
                                <span className="text-[9px] text-gray-400 font-mono pl-1 shrink-0">
                                  {s.duration}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Manual scene adding */}
                      <button
                        onClick={handleAddSceneManually}
                        className="w-full py-2 border border-dashed border-[#2C2C2C] text-gray-500 hover:text-white hover:border-[#60A5FA] cursor-pointer rounded text-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t.addSceneBtn}
                      </button>
                    </div>

                    <div className="border-t border-[#252525] pt-4 flex flex-col gap-2">
                      <button
                        onClick={() => setView("dashboard")}
                        className="w-full py-1.5 bg-[#202020] hover:bg-[#2A2A2A] transition-all text-white font-semibold rounded text-[11px]"
                      >
                        ← Dashboard
                      </button>
                    </div>
                  </aside>

                  {/* CENTER PANEL (55%): Planning Area */}
                  <section className="col-span-12 lg:col-span-7 bg-[#151515] p-6 lg:p-8 flex flex-col justify-between border-r border-[#242424] space-y-6">
                    <div className="space-y-6 overflow-y-auto max-h-[calc(100vh-210px)] pr-2">
                      
                      {/* Active Scene Focus */}
                      {!focusedScene ? (
                        <div className="h-full flex flex-col items-center justify-center text-center py-20 text-gray-500 space-y-2">
                          <Compass className="h-10 w-10 text-gray-700 animate-pulse" />
                          <p className="text-xs">상상력을 기재하기 위해 왼쪽에서 실체 씬을 선택해주세요.</p>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          
                          {/* Title and duration editor */}
                          <div className="border-b border-[#252525] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex-1">
                              <span className="text-[10px] text-[#60A5FA] font-mono tracking-widest uppercase">
                                ACTIVE PLOT COMPOSITION
                              </span>
                              <input
                                type="text"
                                value={focusedScene.title}
                                onChange={(e) => updateActiveSceneField("title", e.target.value)}
                                className="w-full bg-transparent border-none text-xl font-extrabold text-white mt-1 p-0 focus:outline-none focus:ring-0"
                              />
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-gray-500 font-mono tracking-wider">LENGTH:</span>
                              <input
                                type="text"
                                value={focusedScene.duration}
                                onChange={(e) => updateActiveSceneField("duration", e.target.value)}
                                className="w-16 bg-[#111111] border border-[#2D2D2D] rounded px-2 py-1 text-center text-xs font-mono text-[#60A5FA] focus:outline-none focus:border-[#60A5FA]"
                              />
                              <button
                                onClick={() => handleDeleteScene(focusedScene.id)}
                                className="text-gray-500 hover:text-red-400 p-2 border border-[#2C2C2C] rounded hover:border-red-400/30 hover:bg-red-500/10 transition-all cursor-pointer"
                                title="Delete Scene"
                              >
                                <Trash className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Editable Core Fields Grid */}
                          <div className="space-y-4 font-sans text-xs">
                            
                            {/* Visual scene description */}
                            <div className="space-y-2">
                              <label className="text-[10px] font-mono text-gray-400 uppercase block">
                                {t.sceneDescLabel} (장면 시각 설명)
                              </label>
                              <textarea
                                rows={2}
                                value={focusedScene.description}
                                onChange={(e) => updateActiveSceneField("description", e.target.value)}
                                className="w-full bg-[#111111] border border-[#2A2A2A] rounded p-3 text-[#EFEFEF] leading-relaxed focus:outline-none focus:border-[#60A5FA] resize-none"
                              />

                              {/* Core MVP Action row: "확인" and "다시 생성" */}
                              <div className="flex gap-2.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleAutoCompleteScene(false)}
                                  disabled={isCompletingScene}
                                  className="flex-grow py-2.5 bg-[#60A5FA] hover:bg-[#60A5FA]/90 text-black text-xs font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md font-sans"
                                >
                                  {isCompletingScene ? (
                                    <>
                                      <div className="animate-spin h-3.5 w-3.5 border-2 border-black border-t-transparent rounded-full" />
                                      {lang === "ko" ? "완성 중..." : "Completing..."}
                                    </>
                                  ) : (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-black" />
                                      {lang === "ko" ? "확인" : "Confirm"}
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAutoCompleteScene(true)}
                                  disabled={isCompletingScene}
                                  className="flex-grow py-2.5 bg-[#202020] border border-[#2D2D2D] hover:bg-[#2C2C2C] text-white text-xs font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-sm font-sans"
                                >
                                  {isCompletingScene ? (
                                    <>
                                      <div className="animate-spin h-3.5 w-3.5 border-2 border-white/50 border-t-transparent rounded-full" />
                                      {lang === "ko" ? "다시 생성 중..." : "Regenerating..."}
                                    </>
                                  ) : (
                                    <>
                                      <RotateCw className="h-3.5 w-3.5 text-white" />
                                      {lang === "ko" ? "다시 생성" : "Regenerate"}
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Double grid: purpose and framing */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-[10px] font-mono text-gray-400 block">
                                  {t.scenePurposeLabel}
                                </label>
                                <input
                                  type="text"
                                  value={focusedScene.purpose}
                                  onChange={(e) => updateActiveSceneField("purpose", e.target.value)}
                                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded p-2.5 text-xs text-[#EFEFEF] focus:outline-none focus:border-[#60A5FA]"
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="text-[10px] font-mono text-gray-400 block">
                                  {t.sceneFramingLabel}
                                </label>
                                <input
                                  type="text"
                                  value={focusedScene.framing}
                                  onChange={(e) => updateActiveSceneField("framing", e.target.value)}
                                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded p-2.5 text-xs text-[#EFEFEF] focus:outline-none focus:border-[#60A5FA]"
                                />
                              </div>
                            </div>

                            {/* Camera guidelines */}
                            <div className="space-y-2">
                              <label className="text-[10px] font-mono text-gray-400 block">
                                {t.sceneGuideLabel}
                              </label>
                              <input
                                type="text"
                                value={focusedScene.guide || ""}
                                onChange={(e) => updateActiveSceneField("guide", e.target.value)}
                                className="w-full bg-[#111111] border border-[#2A2A2A] rounded p-2.5 text-xs text-[#EFEFEF] focus:outline-none focus:border-[#60A5FA]"
                              />
                            </div>

                            {/* Dialogue & Narration */}
                            <div className="space-y-2">
                              <label className="text-[10px] font-mono text-gray-400 uppercase block">
                                {t.sceneScriptLabel} (대사 혹은 나레이션)
                              </label>
                              <textarea
                                rows={2}
                                value={focusedScene.script}
                                onChange={(e) => updateActiveSceneField("script", e.target.value)}
                                className="w-full bg-[#111111] border border-[#2A2A2A] rounded p-3 text-[#EFEFEF] font-serif tracking-wide text-xs md:text-[11px] italic border-l-[#60A5FA] border-l-2 leading-relaxed focus:outline-none focus:border-[#60A5FA] resize-none"
                              />
                            </div>

                          </div>

                        </div>
                      )}

                    </div>
                  </section>

                  {/* RIGHT PANEL (25%): Reference Area */}
                  <aside className="col-span-12 lg:col-span-3 bg-[#111111] p-5 space-y-5 overflow-y-auto max-h-[calc(100vh-73px)]">
                    <div className="border-b border-[#222222] pb-3 space-y-1">
                      <h3 className="text-sm uppercase font-extrabold text-white tracking-tight font-sans">
                        {lang === "ko" ? "레퍼런스 분석" : "Reference Analysis"}
                      </h3>
                      <p className="text-[10px] text-gray-400 font-sans leading-normal">
                        {lang === "ko" 
                          ? "업로드한 이미지의 분위기와 촬영 스타일을 분석합니다." 
                          : "Analyzes the mood and shooting style of the uploaded image."}
                      </p>
                    </div>

                    {activeProject?.referenceAnalysis && (
                      <div className="bg-[#1e293b]/50 border border-[#334155] rounded-lg p-3.5 space-y-3 font-sans">
                        <div className="flex items-center gap-1.5 border-b border-[#334155] pb-2">
                          <Compass className="h-4 w-4 text-[#60A5FA]" />
                          <span className="text-[11px] font-mono text-white uppercase font-bold tracking-wider">
                            {lang === "ko" ? "📼 업로드 스타일 분석 프로필" : "📼 Reference Analysis Profile"}
                          </span>
                        </div>
                        
                        {activeProject.referenceImage && (
                          <div className="h-20 rounded overflow-hidden border border-[#2D2D2D] bg-[#0c0c0c]">
                            <img 
                              src={activeProject.referenceImage} 
                              className="w-full h-full object-cover" 
                              alt="Project reference image"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80";
                              }}
                            />
                          </div>
                        )}

                        <div className="space-y-2 text-[11px] leading-relaxed">
                          <div className="flex justify-between py-0.5 border-b border-white/[0.03]">
                            <span className="text-gray-400">{lang === "ko" ? "🎬 분위기 (Mood)" : "🎬 Mood"}</span>
                            <span className="text-white font-mono font-semibold max-w-[65%] truncate text-right" title={activeProject.referenceAnalysis.mood}>{activeProject.referenceAnalysis.mood}</span>
                          </div>
                          <div className="flex justify-between py-0.5 border-b border-white/[0.03]">
                            <span className="text-gray-400">{lang === "ko" ? "💡 조명 (Lighting)" : "💡 Lighting"}</span>
                            <span className="text-white font-mono font-semibold max-w-[65%] truncate text-right" title={activeProject.referenceAnalysis.lighting}>{activeProject.referenceAnalysis.lighting}</span>
                          </div>
                          <div className="flex justify-between py-0.5 border-b border-white/[0.03]">
                            <span className="text-gray-400">{lang === "ko" ? "📐 구도 (Composition)" : "📐 Composition"}</span>
                            <span className="text-white font-mono font-semibold max-w-[65%] truncate text-right" title={activeProject.referenceAnalysis.composition}>{activeProject.referenceAnalysis.composition}</span>
                          </div>
                          <div className="flex justify-between py-0.5 border-b border-white/[0.03]">
                            <span className="text-gray-400">{lang === "ko" ? "🎥 카메라 앵글" : "🎥 Camera Angle"}</span>
                            <span className="text-white font-mono font-semibold max-w-[65%] truncate text-right" title={activeProject.referenceAnalysis.cameraAngle}>{activeProject.referenceAnalysis.cameraAngle}</span>
                          </div>
                          <div className="flex justify-between py-0.5 border-b border-white/[0.03]">
                            <span className="text-gray-400">{lang === "ko" ? "🎨 색감 (Color Tone)" : "🎨 Color Tone"}</span>
                            <span className="text-white font-mono font-semibold max-w-[65%] truncate text-right" title={activeProject.referenceAnalysis.colorTone}>{activeProject.referenceAnalysis.colorTone}</span>
                          </div>
                        </div>

                        <div className="pt-2 text-[10px] text-gray-400 leading-relaxed italic border-t border-white/[0.05]">
                          "{activeProject.referenceAnalysis.cinematographicSummary}"
                        </div>
                      </div>
                    )}

                    {focusedScene ? (
                      <div className="space-y-5 text-xs text-gray-400">
                        
                        {/* Filming Reference Generator Clarification Microcopy */}
                        <div className="p-3 bg-[#111625] text-[#70A5F9] border border-[#243555] rounded text-[10px] leading-relaxed font-sans flex items-start gap-2 select-none">
                          <span className="text-sm mt-0.5">🎬</span>
                          <div>
                            <p className="font-bold mb-0.5">
                              {lang === "ko" ? "촬영 소통용 레퍼런스 분석" : "Filming Reference Analysis Only"}
                            </p>
                            <p className="text-gray-400 text-[9.5px]">
                              {lang === "ko"
                                ? "사용자가 업로드한 레퍼런스 이미지의 분위기와 촬영 스타일을 직접 분석하여 장면 기획서에 통합 및 보완합니다."
                                : "Directly analyzes the uploaded reference image's mood and shooting style to integrate and enrich the scene script plan."}
                            </p>
                          </div>
                        </div>

                        {/* Direct Reference Image Upload & Cinematic Scene Analytics */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between font-sans">
                            <span className="text-[10px] text-gray-400 block uppercase font-bold">
                              🎬 {t.moodImages}
                            </span>
                            {focusedScene.moodImage && (
                              <span className="text-[9.5px] text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/20 px-2 py-0.5 rounded font-bold font-mono">
                                {lang === "ko" ? "분석 완료" : "Analysis Completed"}
                              </span>
                            )}
                          </div>

                          <input
                            type="file"
                            ref={sceneFileInputRef}
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleSceneRefFileUpload(e.target.files[0]);
                              }
                            }}
                            className="hidden"
                          />

                          <div
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDraggingScene(true);
                            }}
                            onDragLeave={() => setIsDraggingScene(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setIsDraggingScene(false);
                              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                                handleSceneRefFileUpload(e.dataTransfer.files[0]);
                              }
                            }}
                            onClick={() => {
                              if (!isGeneratingImage) {
                                sceneFileInputRef.current?.click();
                              }
                            }}
                            className={`rounded-md overflow-hidden border h-44 relative group transition-all duration-300 flex flex-col items-center justify-center cursor-pointer ${
                              isDraggingScene 
                                ? "border-[#60A5FA] bg-[#60A5FA]/10" 
                                : isGeneratingImage
                                  ? "border-[#2c2c2c] bg-[#0c0c0c]/80 select-none pointer-events-none"
                                  : "border-[#2F2F2F] bg-neutral-950 hover:border-[#60A5FA] hover:bg-[#121212]"
                            }`}
                          >
                            {/* Standard loading spinner overlay */}
                            {isGeneratingImage && (
                              <div className="absolute inset-0 bg-[#0A0A0ADF] backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-center z-20">
                                <div className="animate-spin h-6 w-6 border-2 border-t-transparent border-[#60A5FA] rounded-full" />
                                <span className="text-[10px] text-[#60A5FA] font-bold font-mono">
                                  {lang === "ko" ? "레퍼런스 이미지를 분석 중입니다..." : "Analyzing reference image..."}
                                </span>
                                <span className="text-[9px] text-gray-500 max-w-[180px] leading-relaxed">
                                  {lang === "ko" ? "분위기와 촬영 스타일을 분석하고 있습니다" : "Analyzing the mood and shooting style..."}
                                </span>
                              </div>
                            )}

                            {imageGenError ? (
                              <div className="p-4 text-center space-y-2 z-10">
                                <span className="text-red-500 text-lg">⚠️</span>
                                <p className="text-[10px] text-red-400 font-semibold leading-normal font-sans">
                                  {imageGenError}
                                </p>
                                <p className="text-[9.5px] text-[#60A5FA] underline font-mono">
                                  {lang === "ko" ? "다시 업로드하려면 클릭하세요" : "Click to retry uploading"}
                                </p>
                              </div>
                            ) : !focusedScene.moodImage ? (
                              /* Empty State Upload Screen with custom button renaming */
                              <div className="p-4 text-center space-y-2.5 z-10 flex flex-col items-center justify-center">
                                <span className="text-gray-400 text-2xl">📸</span>
                                <p className="text-[10.5px] text-gray-400 font-sans leading-normal px-2">
                                  {lang === "ko" 
                                    ? "레퍼런스 이미지를 업로드해주세요."
                                    : "Please upload a reference image."}
                                </p>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    sceneFileInputRef.current?.click();
                                  }}
                                  className="mt-1 px-3 py-1.5 bg-[#60A5FA] hover:bg-white text-black text-[10px] font-extrabold rounded shadow-sm cursor-pointer transition-all font-sans"
                                >
                                  {lang === "ko" ? "이미지 업로드" : "Upload Image"}
                                </button>
                              </div>
                            ) : (
                              /* Active Display Image with Immediate Preview */
                              <div className="w-full h-full relative group">
                                <img
                                  src={focusedScene.moodImage}
                                  alt={focusedScene.title}
                                  className="w-full h-full object-cover transition-all duration-500 group-hover:scale-105"
                                  referrerPolicy="no-referrer"
                                  onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80";
                                  }}
                                />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center text-center">
                                  <div className="space-y-1">
                                    <p className="text-[10.5px] text-white font-semibold">
                                      {lang === "ko" ? "새로운 이미지 업로드" : "Upload New Image"}
                                    </p>
                                    <p className="text-[9px] text-gray-400">
                                      {lang === "ko" ? "클릭하거나 드래그하여 교체" : "Click or drag to replace"}
                                    </p>
                                  </div>
                                </div>
                                <div className="absolute bottom-2 left-2 pointer-events-none font-sans">
                                  <span className="text-[8px] bg-[#111A14]/90 backdrop-blur-md text-[#4ADE80] border border-[#22C55E]/20 font-bold px-1.5 py-0.5 rounded shadow-sm">
                                    ✓ {lang === "ko" ? "분석 연동됨" : "ANALYSIS INJECTED"}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                          
                          {focusedScene.moodImage && (
                            <button
                              type="button"
                              onClick={() => sceneFileInputRef.current?.click()}
                              disabled={isGeneratingImage}
                              className="w-full py-2 bg-[#202020] hover:bg-[#2C2C2C] text-gray-300 border border-[#2B2B2B] hover:text-white rounded text-[10px] transition-all flex items-center justify-center gap-1.5 cursor-pointer font-sans font-bold"
                            >
                              <span>🔄</span>
                              {lang === "ko" ? "레퍼런스 이미지 교체 및 재분석" : "Replace & Re-Analyze Reference"}
                            </button>
                          )}
                        </div>

                        {/* Detailed analysis breakdown for mood, colors, camera, and direction */}
                        {focusedScene.moodImage && (
                          <div className="space-y-3 pt-1">
                            <div className="text-[10.5px] text-emerald-400 bg-emerald-950/20 border border-emerald-900/40 rounded px-2.5 py-1.5 flex items-center gap-1.5 font-sans font-medium">
                              <span className="text-emerald-400 font-extrabold text-[12px]">✓</span>
                              <span>{lang === "ko" ? "레퍼런스 분석이 완료되었습니다." : "Reference analysis completed."}</span>
                            </div>

                            <div className="space-y-3 bg-[#141414] border border-[#222222] p-3.5 rounded-lg font-sans">
                              <div className="text-[9.5px] uppercase font-bold text-gray-400 tracking-wider border-b border-[#222222] pb-1.5 mb-1 flex items-center gap-1">
                                <span>📊</span>
                                <span>{lang === "ko" ? "스타일 분석 리포트" : "Style Analysis Report"}</span>
                              </div>

                              <div className="space-y-2.5 text-[11px] leading-relaxed">
                                <div className="space-y-0.5">
                                  <span className="text-[#60A5FA] text-[9.5px] font-bold block">{lang === "ko" ? "🎬 분위기 (Mood)" : "🎬 Mood"}</span>
                                  <p className="text-gray-300">{focusedScene.mood || (lang === "ko" ? "분위기 있는 실키한 무드" : "Atmospheric silk mood")}</p>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[#60A5FA] text-[9.5px] font-bold block">{lang === "ko" ? "🎨 색감 (Color Tone)" : "🎨 Color Tone"}</span>
                                  <p className="text-gray-300">{focusedScene.colorTone || (lang === "ko" ? "따뜻하고 아늑한 웜톤" : "Warm cozy tone")}</p>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[#60A5FA] text-[9.5px] font-bold block">{lang === "ko" ? "💡 조명 (Lighting)" : "💡 Lighting"}</span>
                                  <p className="text-gray-300">{focusedScene.lighting || (lang === "ko" ? "자연 대조광 / 부드러운 산란광" : "Natural high-contrast / soft diffused light")}</p>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[#60A5FA] text-[9.5px] font-bold block">{lang === "ko" ? "📐 구도 (Composition)" : "📐 Composition"}</span>
                                  <p className="text-gray-300">{focusedScene.composition || (lang === "ko" ? "3분할 중심 정렬 구도" : "Rule of thirds centered composition")}</p>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[#60A5FA] text-[9.5px] font-bold block">{lang === "ko" ? "🎥 카메라 앵글" : "🎥 Camera Angle"}</span>
                                  <p className="text-gray-300">{focusedScene.cameraAngle || (lang === "ko" ? "아이 레벨 스펙" : "Eye-level focus specification")}</p>
                                </div>

                                <div className="space-y-0.5">
                                  <span className="text-[#60A5FA] text-[9.5px] font-bold block">{lang === "ko" ? "⚡ 촬영 스타일" : "⚡ Shooting Style"}</span>
                                  <p className="text-gray-300">{focusedScene.shootingStyle || (lang === "ko" ? "시네마틱 핸드헬드 연출" : "Cinematic handheld directoring")}</p>
                                </div>

                                <div className="space-y-1 pt-2 border-t border-[#222222]">
                                  <span className="text-[#34D399] text-[9.5px] font-bold block uppercase">{lang === "ko" ? "💡 추천 장면 방향" : "💡 Recommended Direction"}</span>
                                  <p className="text-gray-200 italic">
                                    "{focusedScene.recommendedDirection || (lang === "ko" ? "레퍼런스의 아날로그적 색감을 적극 활용하여 아늑하고 인상적인 인물 중심 구도로 클로즈업 촬영을 진행하는 것을 권장합니다." : "It is recommended to actively utilize the nostalgic warm tones of the reference, filming a close-up centered on the warm ambient depth of the character.")}"
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                      </div>
                    ) : (
                      <div className="text-center text-gray-500 pt-10">
                        Empty Space
                      </div>
                    )}
                  </aside>

                </div>
              )}
            </motion.div>
          )}

          {/* ==================== 7. TEMPLATES VIEW ==================== */}
          {view === "templates" && (
            <motion.div
              key="templates"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-7xl mx-auto w-full px-6 py-12 space-y-8"
            >
              <div className="border-b border-neutral-800 pb-6 space-y-2">
                <h2 className="text-3xl font-extrabold text-white">
                  {lang === "ko" ? "템플릿" : "Templates"}
                </h2>
                <p className="text-sm text-gray-400">
                  {lang === "ko" 
                    ? "영상 기획을 빠르게 시작할 수 있는 기본 구조를 선택하세요." 
                    : "Select a basic structure to get started with your video plan quickly."}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {templates.map((tp) => (
                  <div
                    key={tp.id}
                    onClick={() => handleDuplicateTemplate(tp)}
                    className="group border border-neutral-800 bg-[#151515] hover:border-[#60A5FA]/60 rounded-lg overflow-hidden flex flex-col justify-between cursor-pointer transition-all shadow-lg"
                  >
                    <div className="h-44 bg-neutral-950 overflow-hidden relative font-mono text-xs">
                      <img
                        src={tp.thumbnail}
                        alt={tp.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-all duration-500 grayscale group-hover:grayscale-0"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80";
                        }}
                      />
                      <span className="absolute top-3 left-3 bg-[#60A5FA] text-black font-extrabold px-2.5 py-1 rounded text-[9px] uppercase tracking-wider">
                        {lang === "ko" ? tp.category : tp.categoryEn}
                      </span>
                    </div>

                    <div className="p-5 space-y-4 flex-1 flex flex-col justify-between bg-[#151515]">
                      <div className="space-y-2">
                        <h3 className="text-base font-bold text-white group-hover:text-[#60A5FA] transition-all">
                          {lang === "ko" ? tp.title : tp.titleEn}
                        </h3>
                        <p className="text-xs text-gray-400 leading-relaxed line-clamp-3 font-sans">
                          {lang === "ko" ? tp.description : tp.descriptionEn}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-neutral-850 flex flex-col gap-3">
                        <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono text-gray-500">
                          <div>
                            <span className="text-gray-600 block text-[9px] uppercase">{t.sceneCountText}</span>
                            <span className="text-white font-bold">{tp.sceneCount}</span>
                          </div>
                          <div>
                            <span className="text-gray-600 block text-[9px] uppercase">{t.difficultyText}</span>
                            <span className="text-white font-bold">{tp.difficulty}</span>
                          </div>
                          <div>
                            <span className="text-gray-600 block text-[9px] uppercase">{t.durationText}</span>
                            <span className="text-white font-bold">{tp.duration}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDuplicateTemplate(tp);
                          }}
                          className="w-full bg-[#60A5FA] hover:bg-white text-black font-extrabold py-2 rounded text-[11px] transition-all flex items-center justify-center gap-1 cursor-pointer font-sans"
                        >
                          <span>{lang === "ko" ? "이 템플릿으로 시작하기" : "Get Started with this Template"}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ==================== 8. ARCHIVE VIEW ==================== */}
          {view === "archive" && (
            <motion.div
              key="archive"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-7xl mx-auto w-full px-6 py-12 space-y-8"
            >
              <div className="border-b border-[#222222] pb-6 space-y-2">
                <h2 className="text-3xl font-extrabold text-white">
                  {t.archiveHeadline}
                </h2>
                <p className="text-sm text-gray-400">
                  {t.archiveSub}
                </p>
              </div>

              {projects.length === 0 ? (
                <div className="border border-dashed border-[#2A2A2A] rounded p-20 text-center text-gray-500 space-y-3">
                  <FileVideo className="h-12 w-12 mx-auto text-gray-700" />
                  <p className="text-sm">보관되고 가공된 프로젝트 리스트가 아직 비어 있습니다.</p>
                  <button
                    onClick={() => setView("new-project")}
                    className="bg-[#60A5FA] text-black px-4 py-2 font-bold rounded text-xs"
                  >
                    새 기획 시작하기
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {projects.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setActiveProjectId(p.id);
                        setView("workspace");
                      }}
                      className="border border-[#222222] bg-[#161616] hover:border-[#60A5FA]/50 rounded overflow-hidden flex flex-col justify-between transition-all cursor-pointer group"
                    >
                      <div className="h-40 bg-neutral-900 overflow-hidden relative">
                        {p.thumbnail ? (
                          <img
                            src={p.thumbnail}
                            alt={p.title}
                            className="h-full w-full object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80";
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-[#1A1A1A] flex items-center justify-center text-gray-600">
                            <Film className="h-10 w-10" />
                          </div>
                        )}
                        <span className="absolute top-3 right-3 bg-black/80 text-gray-300 font-mono text-[9px] px-2 py-0.5 rounded">
                          {p.scenes.length} Scenes
                        </span>
                      </div>

                      <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <h3 className="text-base font-bold text-white tracking-tight group-hover:text-[#60A5FA] transition-all">{p.title}</h3>
                          <p className="text-xs text-gray-400 line-clamp-3 leading-relaxed font-sans font-light">
                            {p.goals}
                          </p>
                        </div>

                        <div className="pt-4 border-t border-[#222222] flex items-center justify-between text-[10px] font-mono text-gray-500">
                          <span>
                            {t.lastEditedText}: {p.lastEdited}
                          </span>
                          <span
                            className="bg-[#202020] text-white hover:bg-white hover:text-black transition-all px-3 py-1.5 rounded text-xs font-sans font-bold cursor-pointer"
                          >
                            {t.continueBtn}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ==================== 9. PRICING VIEW ==================== */}
          {view === "pricing" && (
            <motion.div
              key="pricing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="max-w-7xl mx-auto w-full px-6 py-16 space-y-12"
            >
              <div className="text-center space-y-4">
                <h2 className="text-3xl md:text-4xl font-extrabold text-white leading-tight">
                  {lang === "ko" ? "심플하고 투명한 가격 체계" : "Simple and Transparent Pricing"}
                </h2>
                <p className="max-w-lg mx-auto text-sm text-gray-400">
                  {lang === "ko" 
                    ? "과제를 준비하는 학생부터 전문 크리에이터까지 최적의 플랜을 제공합니다." 
                    : "Providing optimal plans for students prepping tasks to professional creators."}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                
                {/* 1. Free Plan Card */}
                <div className="border border-neutral-800 bg-[#111111] p-8 rounded-lg flex flex-col justify-between space-y-8">
                  <div className="space-y-4">
                    <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-[#60A5FA]">
                      STARTER
                    </span>
                    <h3 className="text-xl font-extrabold text-white">
                      {lang === "ko" ? "Free" : "Free Plan"}
                    </h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {lang === "ko" 
                        ? "가볍게 첫 비디오 연출 시나리오를 설계하고 싶은 창작자" 
                        : "For beginner creators who want to outline their first short film scenario."}
                    </p>
                    <div className="py-2">
                      <span className="text-4xl font-extrabold text-white">
                        {lang === "ko" ? "무료" : "Free"}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-3.5 text-xs text-gray-300 flex-1">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "프로젝트 3개 개설 가능" : "3 Projects"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "기본 AI 기획 연동" : "Basic AI Planning"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "기본 템플릿 이용" : "Basic Templates"}</span>
                    </li>
                  </ul>

                  <button
                    onClick={() => {
                      setSelectedPlan({
                        id: "free",
                        name: "Free",
                        price: lang === "ko" ? "무료" : "Free",
                        period: lang === "ko" ? "평생" : "lifetime"
                      });
                      setView("checkout");
                    }}
                    className="w-full border border-neutral-800 text-white hover:bg-neutral-900 transition-all font-bold py-2.5 rounded text-xs cursor-pointer"
                  >
                    {lang === "ko" ? "시작하기" : "Get Started"}
                  </button>
                </div>

                {/* 2. Normal (Highlight Recommendation) Card */}
                <div className="border-2 border-[#60A5FA] bg-[#141414] p-8 rounded-lg flex flex-col justify-between space-y-8 relative">
                  <span className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-[#60A5FA] text-black font-sans font-extrabold text-[9px] uppercase tracking-wider px-4 py-1 rounded-full">
                    {lang === "ko" ? "추천" : "RECOMMENDED"}
                  </span>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-gray-400">
                        SMART MAKER
                      </span>
                      {studentVerified && (
                        <span className="text-[8px] bg-[#60A5FA]/20 text-[#60A5FA] font-bold px-1.5 py-0.5 rounded border border-[#60A5FA]/30 font-mono">
                          {lang === "ko" ? "학생 인증 완료" : "STUDENT VERIFIED"}
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-extrabold text-white">
                      {lang === "ko" ? "Normal" : "Normal Plan"}
                    </h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {lang === "ko" 
                        ? "대학생 과제 연구, 브이로그 및 전문 연출 마크업 최적 설계" 
                        : "Optimized video outlines for college essays, vlogs, and premium vlogs."}
                    </p>
                    <div className="py-2">
                      {studentVerified ? (
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm text-gray-500 line-through">
                            {lang === "ko" ? "월 9,900원" : "$9.90/mo"}
                          </span>
                          <span className="text-4xl font-extrabold text-[#60A5FA]">
                            {lang === "ko" ? "월 4,900원" : "$4.90"}
                          </span>
                          <span className="text-xs text-gray-400">/{lang === "ko" ? "월" : "mo"}</span>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-1">
                          <span className="text-4xl font-extrabold text-white">
                            {lang === "ko" ? "월 9,900원" : "$9.90"}
                          </span>
                          <span className="text-xs text-gray-400">/{lang === "ko" ? "월" : "mo"}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-3 text-xs text-gray-200 flex-1 border-t border-neutral-800/60 pt-4">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "프로젝트 무제한" : "Unlimited Projects"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "고급 AI 기획 자동 완성" : "Advanced AI Planning"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "업로드한 레퍼런스 무드/스타일 분석" : "Reference Analysis Included"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "전체 연출 템플릿 무제한 이용" : "All Curation Templates Included"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "PDF 기획서 원클릭 내보내기" : "PDF Exporter Support"}</span>
                    </li>
                    <li className="flex items-center gap-2 font-bold text-[#60A5FA]">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "1개월 무료 체험 포함" : "1-Month Free Trial"}</span>
                    </li>
                  </ul>

                  {/* Student discount section embedded directly */}
                  <div className="bg-[#111111] border border-neutral-800 rounded p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-bold text-white block">
                          {lang === "ko" ? "학생 기본 할인" : "Student Discount"}
                        </span>
                        <span className="text-[10px] text-gray-400 block leading-tight">
                          {lang === "ko" ? "대학생 인증 시 월 4,900원" : "$4.90/mo after verification"}
                        </span>
                      </div>
                      <span className="text-[10px] bg-emerald-950/40 text-emerald-400 px-1.5 py-0.5 rounded font-mono font-bold">
                        50% OFF
                      </span>
                    </div>

                    {studentVerified ? (
                      <div className="text-[11px] text-emerald-400 font-bold bg-emerald-950/10 border border-emerald-900/30 p-2.5 rounded text-center">
                        ✓ {lang === "ko" ? "학생 증인 할인가 적용 상태" : "Student verified discount active"}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setShowStudentSuccessState(false);
                          setIsStudentModalOpen(true);
                        }}
                        className="w-full py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-[11px] font-bold rounded border border-neutral-800 transition-all cursor-pointer"
                      >
                        {lang === "ko" ? "학생 할인 인증하기" : "Verify Student Discount"}
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setSelectedPlan({
                        id: "normal",
                        name: "Normal",
                        price: studentVerified 
                          ? (lang === "ko" ? "월 4,900원" : "$4.90") 
                          : (lang === "ko" ? "월 9,900원" : "$9.90"),
                        period: lang === "ko" ? "월" : "mo"
                      });
                      setView("checkout");
                    }}
                    className="w-full bg-[#60A5FA] hover:bg-opacity-90 text-black font-extrabold py-3 rounded-lg transition-all text-xs cursor-pointer uppercase tracking-tight"
                  >
                    {lang === "ko" ? "무료 1개월 시작하기" : "Start 1-Month Free Trial"}
                  </button>
                </div>

                {/* 3. Pro Plan Card */}
                <div className="border border-neutral-800 bg-[#111111] p-8 rounded-lg flex flex-col justify-between space-y-8">
                  <div className="space-y-4">
                    <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-[#60A5FA]">
                      CREATIVE STUDIO
                    </span>
                    <h3 className="text-xl font-extrabold text-white">
                      {lang === "ko" ? "Pro" : "Pro Plan"}
                    </h3>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {lang === "ko" 
                        ? "현업 프로덕션, 상업 광고 촬영 기획 및 외주 최적화 포맷" 
                        : "For production agencies, commercial films, and professional team plans."}
                    </p>
                    <div className="py-2">
                      <span className="text-4xl font-extrabold text-white">
                        {lang === "ko" ? "월 19,900원" : "$19.90"}
                      </span>
                      <span className="text-xs text-gray-500 ml-1">/{lang === "ko" ? "월" : "mo"}</span>
                    </div>
                  </div>

                  <ul className="space-y-3.5 text-xs text-gray-300 flex-1 pt-4 border-t border-neutral-800/60">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "고급 기획 기능 전용 적용" : "Advanced Planning Tools"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "대용량 프로젝트 다중 아카이빙" : "Large Project Archive Capacity"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "AI 우선 초고속 대기열 처리" : "Priority High-Speed Server Queues"}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                      <span>{lang === "ko" ? "고급 포맷 엑셀/내보내기 일체" : "Advanced Formats Exporter"}</span>
                    </li>
                  </ul>

                  <button
                    onClick={() => {
                      setSelectedPlan({
                        id: "pro",
                        name: "Pro",
                        price: lang === "ko" ? "월 19,900원" : "$19.90",
                        period: lang === "ko" ? "월" : "mo"
                      });
                      setView("checkout");
                    }}
                    className="w-full border border-neutral-800 text-white hover:bg-neutral-900 transition-all font-bold py-2.5 rounded text-xs cursor-pointer"
                  >
                    {lang === "ko" ? "시작하기" : "Get Started"}
                  </button>
                </div>

              </div>
            </motion.div>
          )}

          {view === "checkout" && (
            <motion.div
              key="checkout"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 space-y-8"
            >
              {/* Head / Navigation back */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#222222] pb-6">
                <div>
                  <button
                    onClick={() => {
                      setShowPaymentSuccess(false);
                      setView("pricing");
                    }}
                    className="group text-xs text-gray-400 hover:text-[#60A5FA] flex items-center gap-1.5 cursor-pointer transition-all mb-2 font-mono"
                  >
                    <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                    {lang === "ko" ? "요금제로 돌아가기" : "Back to Pricing Plans"}
                  </button>
                  <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                    {lang === "ko" ? "안전 결제 및 구독" : "Secure Payment Check"}
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400 font-mono">
                  <Lock className="h-4 w-4 text-[#60A5FA]" />
                  <span>256-bit SSL Standard Encrypted</span>
                </div>
              </div>

              {showPaymentSuccess ? (
                /* Success View State */
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-[#141414] border-2 border-[#1E3A5F] rounded-lg p-8 sm:p-12 text-center max-w-xl mx-auto space-y-6 shadow-xl"
                >
                  <div className="mx-auto h-16 w-16 bg-[#102B41] text-[#60A5FA] rounded-full flex items-center justify-center">
                    <ShieldCheck className="h-10 w-10 animate-pulse" />
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-2xl font-extrabold text-white">
                      {lang === "ko" ? "결제가 정상 승인되었습니다!" : "Payment Approved Successfully!"}
                    </h3>
                    <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                      {lang === "ko" 
                        ? `${checkoutName}님, MONT의 하이엔드 영상 설계 혜택이 적용되었습니다. 지금 보류 중이던 기획 시안을 계속 이어갈 수 있습니다.`
                        : `Congratulations ${checkoutName}, your video planning suite is ready! High-speed prompt processing is now active.`}
                    </p>
                  </div>

                  {/* Pricing info summary */}
                  <div className="bg-[#1C1C1E] border border-[#2D2D2D] rounded p-4 text-left font-mono space-y-2 max-w-md mx-auto text-xs">
                    <div className="flex justify-between border-b border-[#2C2C2E] pb-2">
                      <span className="text-gray-400">{lang === "ko" ? "선택 요금제" : "Selected Plan"}</span>
                      <span className="text-white font-bold">{selectedPlan?.name || t.normalPlanName}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#2C2C2E] pb-2">
                      <span className="text-gray-400">{lang === "ko" ? "결제 수단" : "Payment Method"}</span>
                      <span className="text-gray-300">•••• •••• •••• {checkoutCardNumber.slice(-4) || "4092"}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#2C2C2E] pb-2">
                      <span className="text-gray-400">{lang === "ko" ? "청구 금액" : "Grand Total"}</span>
                      <span className="text-[#60A5FA] font-bold">{selectedPlan?.price || t.normalPlanPrice}</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-500 pt-1">
                      <span>{lang === "ko" ? "가맹점명: MONT System API" : "Merchant: MONT System Inc."}</span>
                      <span>Ref: #{Math.floor(Math.random() * 899999 + 100000)}</span>
                    </div>
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={() => {
                        setShowPaymentSuccess(false);
                        setView("dashboard");
                      }}
                      className="px-8 py-3 bg-[#60A5FA] text-black font-extrabold hover:bg-white text-xs rounded transition-all tracking-wide cursor-pointer uppercase font-mono shadow-md inline-flex items-center gap-2"
                    >
                      <span>{lang === "ko" ? "워크스페이스로 이동" : "Go to Workspace"}</span>
                      <ArrowRight className="h-4 w-4 text-black" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* Primary Checkout Form View */
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Left: Input fields */}
                  <div className="lg:col-span-7 bg-[#141414] border border-[#222222] p-6 rounded-lg space-y-6">
                    <h3 className="text-sm uppercase font-mono tracking-wider text-gray-400 font-bold border-b border-[#222222] pb-3 flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-[#60A5FA]" />
                      {lang === "ko" ? "성명 및 카드 정보 기재" : "Billing & Card Information"}
                    </h3>

                    <form onSubmit={handlePaySubmit} className="space-y-4">
                      
                      {/* Name input */}
                      <div>
                        <label htmlFor="chk_name" className="text-[10px] uppercase font-mono font-bold text-gray-400 block mb-1.5">
                          {lang === "ko" ? "카드 소유자 이름" : "Cardholder Name"} <span className="text-[#60A5FA]">*</span>
                        </label>
                        <input
                          id="chk_name"
                          type="text"
                          required
                          value={checkoutName}
                          onChange={(e) => setCheckoutName(e.target.value)}
                          placeholder={lang === "ko" ? "김지우" : "Jeewoo Kim"}
                          className="w-full bg-black/40 border border-[#2A2A2A] rounded p-3 text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] font-sans"
                        />
                      </div>

                      {/* Phone input */}
                      <div>
                        <label htmlFor="chk_phone" className="text-[10px] uppercase font-mono font-bold text-gray-400 block mb-1.5">
                          {lang === "ko" ? "연락처 (전화번호)" : "Phone Number"} <span className="text-[#60A5FA]">*</span>
                        </label>
                        <input
                          id="chk_phone"
                          type="tel"
                          required
                          value={checkoutPhone}
                          onChange={(e) => handlePhoneChange(e.target.value)}
                          placeholder="010-0000-0000"
                          className="w-full bg-black/40 border border-[#2A2A2A] rounded p-3 text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] font-sans"
                        />
                      </div>

                      {/* Card Number input */}
                      <div>
                        <label htmlFor="chk_card" className="text-[10px] uppercase font-mono font-bold text-gray-400 block mb-1.5">
                          {lang === "ko" ? "신용 / 체크 카드 번호" : "Credit Card Number"} <span className="text-[#60A5FA]">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="chk_card"
                            type="text"
                            required
                            value={checkoutCardNumber}
                            onChange={(e) => handleCardNumberChange(e.target.value)}
                            placeholder="4000 1234 5678 9010"
                            className="w-full bg-black/40 border border-[#2A2A2A] rounded p-3 pl-10 text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] font-sans tracking-widest"
                          />
                          <CreditCard className="absolute left-3.5 top-3.5 h-4 w-4 text-gray-500" />
                        </div>
                      </div>

                      {/* Expiry & CVC input */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="chk_expiry" className="text-[10px] uppercase font-mono font-bold text-gray-400 block mb-1.5">
                            {lang === "ko" ? "만료 기한 (MM/YY)" : "Expiry Date (MM/YY)"} <span className="text-[#60A5FA]">*</span>
                          </label>
                          <input
                            id="chk_expiry"
                            type="text"
                            required
                            value={checkoutExpiry}
                            onChange={(e) => handleExpiryChange(e.target.value)}
                            placeholder="12/28"
                            className="w-full bg-black/40 border border-[#2A2A2A] rounded p-3 text-center text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] font-sans"
                          />
                        </div>
                        <div>
                          <label htmlFor="chk_cvc" className="text-[10px] uppercase font-mono font-bold text-gray-400 block mb-1.5">
                            {lang === "ko" ? "보안 코드 (CVC / CVV)" : "CVC / CVV"} <span className="text-[#60A5FA]">*</span>
                          </label>
                          <input
                            id="chk_cvc"
                            type="password"
                            maxLength={3}
                            required
                            value={checkoutCvc}
                            onChange={(e) => setCheckoutCvc(e.target.value.replace(/\D/g, ""))}
                            placeholder="•••"
                            className="w-full bg-black/40 border border-[#2A2A2A] rounded p-3 text-center text-white text-xs placeholder:text-gray-600 focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] font-sans tracking-widest"
                          />
                        </div>
                      </div>

                      {/* Country Selector */}
                      <div>
                        <label htmlFor="chk_country" className="text-[10px] uppercase font-mono font-bold text-gray-400 block mb-1.5">
                          {lang === "ko" ? "청구 국가 / 지역" : "Country / Region"} <span className="text-[#60A5FA]">*</span>
                        </label>
                        <select
                          id="chk_country"
                          value={checkoutCountry}
                          onChange={(e) => setCheckoutCountry(e.target.value)}
                          className="w-full bg-[#111111] border border-[#2A2A2A] rounded p-3 text-white text-xs focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] font-sans cursor-pointer"
                        >
                          <option value="ko">🇰🇷 {lang === "ko" ? "대한민국" : "South Korea"}</option>
                          <option value="us">🇺🇸 {lang === "ko" ? "미국" : "United States"}</option>
                          <option value="jp">🇯🇵 {lang === "ko" ? "일본" : "Japan"}</option>
                          <option value="gb">🇬🇧 {lang === "ko" ? "영국" : "United Kingdom"}</option>
                          <option value="ca">🇨🇦 {lang === "ko" ? "캐나다" : "Canada"}</option>
                          <option value="sg">🇸🇬 {lang === "ko" ? "싱가포르" : "Singapore"}</option>
                        </select>
                      </div>

                      {/* Safe payment disclaimer */}
                      <div className="pt-2 flex items-center justify-between text-[11px] text-gray-500 font-sans leading-relaxed">
                        <span className="flex items-center gap-1">
                          <ShieldCheck className="h-4 w-4 text-[#60A5FA]" />
                          {lang === "ko" ? "3D Secure 안전 결제 인증 완료" : "PCI-DSS Compliant Security Guarantee"}
                        </span>
                      </div>

                      {/* Hidden Submit Button to allow form submission via Enter */}
                      <button type="submit" className="hidden" />

                    </form>
                  </div>

                  {/* Right: Checkout summary & payment execution */}
                  <div className="lg:col-span-5 bg-[#141414] border border-[#222222] p-6 rounded-lg space-y-6">
                    <h3 className="text-sm uppercase font-mono tracking-wider text-gray-400 font-bold border-b border-[#222222] pb-3">
                      {lang === "ko" ? "💳 결제 예상 요금표 명세" : "💳 Order Price Details"}
                    </h3>

                    {/* Selected Plan Details Card */}
                    <div className="bg-[#1C1C1E] border border-[#2C2C2E] p-4 rounded space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-[#60A5FA]/95 font-bold">
                          {selectedPlan?.id === "free" ? "STARTER" : selectedPlan?.id === "normal" ? "POPULAR CAMPUS" : "STUDIO PROFESSIONAL"}
                        </span>
                        <span className="text-[9px] bg-[#60A5FA] text-black font-extrabold px-1.5 py-0.5 rounded uppercase font-mono">
                          {selectedPlan?.period || t.normalPlanPeriod}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h4 className="text-base font-extrabold text-white">
                          {selectedPlan?.name || t.normalPlanName}
                        </h4>
                        <p className="text-[11px] text-gray-400 leading-normal">
                          {selectedPlan?.id === "free" ? t.freePlanDesc : selectedPlan?.id === "normal" ? t.normalPlanDesc : t.proPlanDesc}
                        </p>
                      </div>
                    </div>

                    {/* Price Breakdown */}
                    <div className="space-y-2 border-b border-[#222222] pb-4 text-xs font-mono">
                      <div className="flex justify-between text-gray-400">
                        <span>{lang === "ko" ? "기본 상품 단가" : "Unit Base Price"}</span>
                        <span>{selectedPlan?.price || t.normalPlanPrice}</span>
                      </div>
                      <div className="flex justify-between text-gray-400">
                        <span>{lang === "ko" ? "프로모션 신규 적용" : "Promo Code applied"}</span>
                        <span className="text-[#60A5FA] font-bold">
                          {selectedPlan?.id === "free" ? "- ₩0" : selectedPlan?.id === "normal" ? (lang === "ko" ? "첫 달 ₩0 무료" : "1 Month Free") : "- ₩0"}
                        </span>
                      </div>
                      <div className="flex justify-between text-gray-400">
                        <span>{lang === "ko" ? "부가가치세 (10%)" : "Estimated VAT (10%)"}</span>
                        <span>₩0</span>
                      </div>
                      <div className="flex justify-between text-gray-400 pt-2 border-t border-[#1C1C1E]">
                        <span>{lang === "ko" ? "체험 종료 후 다음 주기 결제" : "Post-trial billing charge"}</span>
                        <span className="text-white font-bold">{selectedPlan?.price || t.normalPlanPrice}</span>
                      </div>
                    </div>

                    {/* Grand Total */}
                    <div className="flex justify-between items-baseline">
                      <span className="text-xs font-mono font-bold text-gray-400 uppercase">
                        {lang === "ko" ? "오늘 결제 금액" : "Due Today"}
                      </span>
                      <span className="text-3xl font-extrabold text-white">
                        {selectedPlan?.id === "free" ? "₩0" : selectedPlan?.id === "normal" ? "₩0" : (selectedPlan?.price || t.normalPlanPrice)}
                      </span>
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      disabled={isProcessingPayment}
                      onClick={handlePaySubmit}
                      className="w-full py-3.5 bg-[#60A5FA] hover:bg-white text-black font-extrabold rounded transition-all text-xs cursor-pointer select-none uppercase font-mono tracking-wide flex items-center justify-center gap-2 shadow-md disabled:bg-[#1E3A5F] disabled:text-gray-500"
                    >
                      {isProcessingPayment ? (
                        <>
                          <div className="animate-spin h-4 w-4 border-2 border-black border-t-transparent rounded-full" />
                          <span>{lang === "ko" ? "안전 서명 승인 요청 중..." : "Processing PCI-DSS Authorization..."}</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5 text-black shrink-0" />
                          <span>
                            {selectedPlan?.id === "free"
                              ? (lang === "ko" ? "무료 플랜 활성화 완료" : "Activate Free Plan")
                              : selectedPlan?.id === "normal"
                                ? (lang === "ko" ? "결제 정보 등록 및 1개월 시작" : "Register and Start Trial")
                                : (lang === "ko" ? "안전 승인 결제 요청" : "Process Secure Payment")
                            }
                          </span>
                        </>
                      )}
                    </button>

                    <p className="text-[10px] text-gray-500 leading-relaxed text-center font-sans max-w-xs mx-auto">
                      {lang === "ko" 
                        ? "결제를 생성함으로써 귀하는 서비스 이용약관 및 개인정보 처리방침에 포괄적 동의하고, 다음 갱신 주기 전 언제든 셋팅 메뉴에서 실시간 해지가 가능함을 확인합니다." 
                        : "By confirming payment, you declare consent to MONT's licensing frameworks. You can toggle auto-renewal limits inside profile dashboard settings."
                      }
                    </p>
                  </div>

                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* STUDENT DISCOUNT MODAL */}
      {isStudentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#141414] border border-[#222222] max-w-md w-full rounded p-6 space-y-5 shadow-2xl relative"
          >
            <button
              onClick={() => setIsStudentModalOpen(false)}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-all text-sm cursor-pointer font-mono"
            >
              ✕
            </button>

            {!showStudentSuccessState ? (
              <>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-white tracking-tight">
                    {lang === "ko" ? "학생 할인 인증" : "Student Discount Verification"}
                  </h3>
                  <p className="text-[11px] text-[#60A5FA]">
                    {lang === "ko" ? "대학생 50% 우대 할인 적용을 위한 정보 입력" : "Verify to unlock collegiate 50% discount rate"}
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!studentSchool || !studentName || !studentId || !studentPhone || !studentEmail) {
                      alert(lang === "ko" 
                        ? "모든 정보를 입력해주세요." 
                        : "Please fill out all fields."
                      );
                      return;
                    }
                    setShowStudentSuccessState(true);
                    setStudentVerified(true);
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1 font-sans">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                      {lang === "ko" ? "학교명" : "University Name"}
                    </label>
                    <input
                      required
                      type="text"
                      placeholder={lang === "ko" ? "예: 한성대학교" : "e.g., Hansung University"}
                      value={studentSchool}
                      onChange={(e) => setStudentSchool(e.target.value)}
                      className="bg-[#1B1B1D] border border-neutral-800 focus:border-[#60A5FA] focus:outline-none rounded px-3 py-2 text-xs text-white placeholder-gray-600 w-full"
                    />
                  </div>

                  <div className="space-y-1 font-sans">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                      {lang === "ko" ? "이름" : "Full Name"}
                    </label>
                    <input
                      required
                      type="text"
                      placeholder={lang === "ko" ? "예: 김지우" : "e.g., Jeewoo Kim"}
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="bg-[#1B1B1D] border border-neutral-800 focus:border-[#60A5FA] focus:outline-none rounded px-3 py-2 text-xs text-white placeholder-gray-600 w-full"
                    />
                  </div>

                  <div className="space-y-1 font-sans">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                      {lang === "ko" ? "학번" : "Student ID Number"}
                    </label>
                    <input
                      required
                      type="text"
                      placeholder={lang === "ko" ? "예: 20241234" : "e.g., 20241234"}
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      className="bg-[#1B1B1D] border border-neutral-800 focus:border-[#60A5FA] focus:outline-none rounded px-3 py-2 text-xs text-white placeholder-gray-600 w-full"
                    />
                  </div>

                  <div className="space-y-1 font-sans">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                      {lang === "ko" ? "전화번호" : "Phone Number"}
                    </label>
                    <input
                      required
                      type="text"
                      placeholder={lang === "ko" ? "예: 010-1234-5678" : "e.g., 010-1234-5678"}
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(e.target.value)}
                      className="bg-[#1B1B1D] border border-neutral-800 focus:border-[#60A5FA] focus:outline-none rounded px-3 py-2 text-xs text-white placeholder-gray-600 w-full"
                    />
                  </div>

                  <div className="space-y-1 font-sans">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                      {lang === "ko" ? "학교 이메일" : "University Email (.ac.kr / .edu)"}
                    </label>
                    <input
                      required
                      type="email"
                      placeholder={lang === "ko" ? "예: student@hansung.ac.kr" : "e.g., student@school.edu"}
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      className="bg-[#1B1B1D] border border-neutral-800 focus:border-[#60A5FA] focus:outline-none rounded px-3 py-2 text-xs text-white placeholder-gray-600 w-full"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-[#60A5FA] hover:bg-opacity-90 text-black font-extrabold rounded text-xs transition-all uppercase tracking-tight font-mono cursor-pointer"
                  >
                    {lang === "ko" ? "인증 요청하기" : "Request Verification"}
                  </button>
                </form>
              </>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="h-12 w-12 bg-emerald-950/40 text-emerald-400 border border-emerald-800/40 rounded-full flex items-center justify-center mx-auto text-lg font-bold">
                  ✓
                </div>
                <div className="space-y-1.5 font-sans">
                  <h4 className="text-base font-extrabold text-white">
                    {lang === "ko" ? "학생 인증이 완료되었습니다." : "Student verification completed."}
                  </h4>
                  <p className="text-xs text-gray-300 leading-normal">
                    {lang === "ko" 
                      ? "Normal 요금제 학생 할인 적용: 월 9,900원 → 월 4,900원" 
                      : "Normal plan student discount applied: $9.90 → $4.90"}
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsStudentModalOpen(false)}
                    className="px-6 py-2 bg-white text-black font-extrabold text-xs rounded hover:bg-gray-200 transition-all cursor-pointer font-sans"
                  >
                    {lang === "ko" ? "확인 및 돌아가기" : "Close and Return"}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="border-t border-[#222222] bg-[#111111] px-6 py-6 text-center text-xs text-gray-600 font-mono">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} MONT System AI. Powered by Google Gemini-3.5-flash.</p>
          <div className="flex justify-center gap-4 text-gray-500 text-[11px]">
            <span className="hover:text-white transition-all select-none">HANSUNG UNIV METRICS</span>
            <span>•</span>
            <span className="hover:text-white transition-all select-none">STUDENT PLANNER PROTO</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
