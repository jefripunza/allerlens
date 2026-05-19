"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Camera, Image as ImageIcon, Upload, Loader2, AlertCircle, CheckCircle2, AlertTriangle, ChevronRight, Info, ShieldCheck, Sparkles, Moon, Sun, Settings, Apple, Fish, Wheat, Beef, Milk, Scale, WheatOff } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import clsx from "clsx";
import { LogoIcon } from "./components/Logo";

const COMMON_ALLERGENS = [
  "Kacang tanah",
  "Susu sapi",
  "Udang",
  "Gluten",
  "Telur",
  "Kedelai",
  "Keong",
  "Wijen",
  "Kepiting",
  "Kerang",
  "Kacang mete",
  "Kacang almond",
  "Mustard",
  "Lobster",
  "Cumi-cumi",
  "Susu kedelai",
];

interface Medication {
  name: string;
  description: string;
  searchQuery: string;
}

interface AnalysisResult {
  name: string;
  riskLevel: "red" | "yellow" | "green";
  reason: string;
  detectedAllergens: string[];
}

interface AnalysisResponse {
  result: AnalysisResult[];
  medications?: Medication[];
}

const FloatingIcon = ({ icon: Icon, delay, duration, xStart, yStart }: any) => (
  <motion.div
    initial={{ x: xStart, y: yStart, opacity: 0, scale: 0.5 }}
    animate={{ 
      x: [xStart, xStart + Math.random() * 40 - 20, xStart - Math.random() * 40 + 20, xStart], 
      y: [yStart, yStart - 100, yStart - 200],
      opacity: [0, 0.4, 0],
      scale: [0.5, 1, 0.8],
      rotate: [0, Math.random() * 180, Math.random() * 360]
    }}
    transition={{ delay, duration, repeat: Infinity, ease: "easeInOut" }}
    className="absolute text-gray-900/5 dark:text-white/5"
  >
    <Icon className="w-12 h-12" />
  </motion.div>
);

export default function Home() {
  const [step, setStep] = useState<"splash" | "allergens" | "capture" | "results">("splash");
  const [allergenText, setAllergenText] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
    const saved = localStorage.getItem("darkMode");
    if (saved !== null) {
      setIsDarkMode(saved === "true");
    }
  }, []);

  useEffect(() => {
    if (!hasMounted) return;
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem("darkMode", String(isDarkMode));
  }, [isDarkMode, hasMounted]);
  
  const [captureMethod, setCaptureMethod] = useState<"kamera" | "unggah">("kamera");
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const savedAllergens = localStorage.getItem("allergens");
      if (savedAllergens && savedAllergens.trim().length > 0) {
        setAllergenText(savedAllergens);
        setStep("capture");
      } else {
        setStep("allergens");
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    let currentStream: MediaStream | null = null;

    const start = async () => {
      // Only start camera on capture step
      if (step !== "capture" || captureMethod !== "kamera" || previewImage) return;

      try {
        setCameraError(null);
        let constraints: MediaStreamConstraints = { video: { facingMode: 'environment' } };
        
        // If we have a selected camera and we have already enumerated cameras
        if (selectedCameraId && cameras.length > 0) {
          constraints = { video: { deviceId: { exact: selectedCameraId } } };
        }

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // If component unmounted or state changed during request
        if (!isActive) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        currentStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.error("Play prevented:", e));
        }

        // Initialize camera list after successful stream if not done
        if (cameras.length === 0) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = devices.filter(d => d.kind === 'videoinput');
          if (isActive) {
            setCameras(videoDevices);
            if (videoDevices.length > 0 && !selectedCameraId) {
              setSelectedCameraId(videoDevices[0].deviceId);
            }
          }
        }
      } catch (err: any) {
        console.error("Camera access failed", err);
        if (isActive) {
          setCameraError("Gagal mengakses kamera. Periksa izin di browser Anda atau ganti cara dengan Unggah Gambar.");
        }
      }
    };

    start();

    return () => {
      isActive = false;
      if (currentStream) {
        currentStream.getTracks().forEach(t => t.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, captureMethod, previewImage, selectedCameraId]);

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setPreviewImage(dataUrl);
      }
    }
  };

  const analyzeMutation = useMutation({
    mutationFn: async (base64Image: string) => {
      const resp = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64Image,
          allergens: allergenText.split(',').map(s => s.trim()).filter(Boolean),
        }),
      });

      if (!resp.ok) {
        let errMessage = "Terjadi kesalahan pada server";
        try {
          const errData = await resp.json();
          console.log({ errData });
          errMessage = errData.error || errMessage;
        } catch (e) {}
        throw new Error(errMessage);
      }

      return resp.json() as Promise<AnalysisResponse>;
    },
    onSuccess: () => {
      setStep("results");
    }
  });

  const toggleChip = (allergen: string) => {
    let current = allergenText.split(',').map(s => s.trim()).filter(Boolean);
    const lowerAllergens = current.map(s => s.toLowerCase());
    const index = lowerAllergens.indexOf(allergen.toLowerCase());
    
    if (index !== -1) {
      current.splice(index, 1);
    } else {
      current.push(allergen);
    }
    setAllergenText(current.join(', '));
  };

  const isChipSelected = (allergen: string) => {
    return allergenText.split(',').map(s => s.toLowerCase().trim()).includes(allergen.toLowerCase());
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setPreviewImage(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const reset = () => {
    setImageUri(null);
    setPreviewImage(null);
    setStep("capture");
    analyzeMutation.reset();
  };

  const handleSaveAllergens = () => {
    localStorage.setItem("allergens", allergenText);
    setPreviewImage(null);
    setStep("capture");
  };

  return (
    <main className="max-w-md mx-auto min-h-screen dark:bg-[#0B0C0B] bg-gray-50 dark:text-white text-gray-900 shadow-sm flex flex-col relative overflow-hidden transition-colors">
      {step !== "splash" && step !== "allergens" && (
        <header className="px-6 py-4 border-b dark:border-gray-800 border-gray-200 flex items-center justify-between sticky top-0 dark:bg-[#0B0C0B]/80 bg-white/80 backdrop-blur-md z-10 transition-colors">
          <div className="flex items-center gap-2">
            <LogoIcon className="w-8 h-8" />
            <h1 className="font-semibold text-lg tracking-tight dark:text-white text-gray-900">AllerLens AI</h1>
          </div>
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 rounded-full dark:bg-gray-800 bg-gray-200 text-gray-600 dark:text-gray-300 transition-colors"
            title="Toggle Dark Mode"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </header>
      )}

      <div className={clsx("flex-1 flex flex-col overflow-y-auto", step !== "splash" && "p-6")}>
        <AnimatePresence mode="wait">
          {step === "splash" && (
            <motion.div
              key="splash"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 dark:bg-[#0B0C0B] bg-gray-50 overflow-hidden flex flex-col items-center justify-center z-50 transition-colors"
            >
              {/* Floating Background Icons */}
              <FloatingIcon icon={Apple} delay={0} duration={4} xStart={-100} yStart={100} />
              <FloatingIcon icon={Fish} delay={1} duration={5} xStart={100} yStart={150} />
              <FloatingIcon icon={Wheat} delay={0.5} duration={4.5} xStart={-150} yStart={300} />
              <FloatingIcon icon={Beef} delay={2} duration={4} xStart={50} yStart={400} />
              <FloatingIcon icon={Milk} delay={1.5} duration={5.5} xStart={150} yStart={200} />
              
              {/* Additional Icons for more "ramai" effect */}
              <FloatingIcon icon={Scale} delay={0.8} duration={6} xStart={-50} yStart={250} />
              <FloatingIcon icon={WheatOff} delay={2.5} duration={5} xStart={120} yStart={50} />
              <FloatingIcon icon={Apple} delay={1.2} duration={4.8} xStart={-80} yStart={450} />
              <FloatingIcon icon={Beef} delay={3} duration={4} xStart={80} yStart={350} />
              <FloatingIcon icon={Fish} delay={0.3} duration={5.2} xStart={-180} yStart={200} />

              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
                className="w-32 h-32 flex items-center justify-center mb-6 relative"
              >
                {/* Glow behind logo */}
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute inset-0 bg-[#3ECA6B] rounded-full blur-[40px] opacity-30"
                />
                <LogoIcon className="w-24 h-24 relative z-10" />
              </motion.div>
              
              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="dark:text-white text-gray-900 text-3xl font-extrabold tracking-tight mb-2 transition-colors relative z-10"
              >
                AllerLens AI
              </motion.h1>
              
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="dark:text-gray-400 text-gray-500 text-sm font-medium transition-colors relative z-10"
              >
                Your Intelligent Food Guardian
              </motion.p>
              
              <div className="absolute bottom-16 left-0 right-0 flex justify-center z-10">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.5, duration: 0.5 }}
                  className="w-32 h-1.5 dark:bg-gray-800 bg-gray-300 rounded-full overflow-hidden"
                >
                  <motion.div 
                    className="h-full bg-[#3ECA6B]"
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
                  />
                </motion.div>
              </div>
            </motion.div>
          )}

          {step === "allergens" && (
            <motion.div 
              key="allergens"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col flex-1"
            >
              <div className="flex justify-center items-center gap-2 mb-8 mt-2">
                <ShieldCheck className="w-5 h-5 text-[#3ECA6B]" />
                <span className="text-[#3ECA6B] font-semibold text-sm">AllerLens AI</span>
              </div>

              <div>
                <h2 className="text-3xl font-bold dark:text-white text-gray-900 mb-2 tracking-tight transition-colors">Edit data alergimu</h2>
                <p className="dark:text-gray-400 text-gray-500 text-sm mb-6 transition-colors">Tulis bebas, kami akan menyesuaikan analisis AI untuk keamananmu</p>
              </div>

              <textarea
                className="w-full dark:bg-[#1A1A1A] bg-white border dark:border-gray-800 border-gray-300 rounded-2xl p-4 dark:text-white text-gray-900 placeholder-gray-500 focus:outline-none focus:border-[#3ECA6B] focus:ring-1 focus:ring-[#3ECA6B] min-h-[120px] resize-none mb-6 transition-colors"
                placeholder="Contoh: Udang, telur, Keong, Cumi-cumi"
                value={allergenText}
                onChange={(e) => setAllergenText(e.target.value)}
              />

              <p className="text-xs font-semibold text-gray-500 tracking-wider mb-4 uppercase">Contoh alergen umum</p>

              <div className="flex flex-wrap gap-3">
                {COMMON_ALLERGENS.map((allergen) => {
                  const isSelected = isChipSelected(allergen);
                  return (
                    <button
                      key={allergen}
                      onClick={() => toggleChip(allergen)}
                      className={clsx(
                        "px-4 py-2 rounded-full border transition-all duration-200 text-sm font-medium",
                        isSelected 
                          ? "bg-[#3ECA6B] border-[#3ECA6B] text-[#0B0C0B]" 
                          : "bg-transparent dark:border-gray-800 border-gray-300 dark:text-gray-300 text-gray-600 dark:hover:border-gray-600 hover:border-gray-400"
                      )}
                    >
                      {allergen}
                    </button>
                  );
                })}
              </div>

              <div className="mt-auto pt-8 pb-4">
                <button
                  onClick={handleSaveAllergens}
                  className="w-full bg-[#3ECA6B] hover:bg-[#32B059] disabled:opacity-50 text-[#0B0C0B] font-bold py-4 rounded-full transition-colors flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Simpan & Kembali ke Scan
                </button>
              </div>
            </motion.div>
          )}

          {step === "capture" && !analyzeMutation.isPending && (
             <motion.div 
              key="capture"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col flex-1"
            >
              <div className="flex dark:bg-[#1A1A1A] bg-white rounded-2xl p-1 mb-4 border dark:border-gray-800 border-gray-200 shrink-0 mt-2 transition-colors">
                <button
                  onClick={() => { setCaptureMethod("kamera"); setPreviewImage(null); }}
                  className={clsx(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all",
                    captureMethod === "kamera" ? "bg-[#3ECA6B] text-[#0B0C0B]" : "dark:text-gray-400 text-gray-500 dark:hover:text-white hover:text-gray-900"
                  )}
                >
                  <Camera className="w-4 h-4" />
                  Kamera
                </button>
                <button
                  onClick={() => { setCaptureMethod("unggah"); setPreviewImage(null); }}
                  className={clsx(
                    "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all",
                    captureMethod === "unggah" ? "bg-[#3ECA6B] text-[#0B0C0B]" : "dark:text-gray-400 text-gray-500 dark:hover:text-white hover:text-gray-900"
                  )}
                >
                  <ImageIcon className="w-4 h-4" />
                  Unggah
                </button>
              </div>

              {captureMethod === "kamera" && (
                <div className="flex flex-col flex-1 pb-4">
                  {!previewImage && cameras.length > 1 && (
                    <div className="mb-3">
                      <select 
                        value={selectedCameraId}
                        onChange={(e) => setSelectedCameraId(e.target.value)}
                        className="w-full dark:bg-[#1A1A1A] bg-white border dark:border-gray-800 border-gray-200 dark:text-white text-gray-900 text-sm rounded-xl px-4 py-3 focus:outline-none focus:border-[#3ECA6B] transition-colors"
                      >
                        {cameras.map(c => (
                          <option key={c.deviceId} value={c.deviceId}>{c.label || `Camera ${c.deviceId.slice(0,5)}...`}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="relative flex-1 bg-black rounded-3xl overflow-hidden min-h-[300px]">
                    {!previewImage ? (
                      <>
                        <video 
                          ref={videoRef} 
                          autoPlay 
                          playsInline 
                          muted 
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                        {cameraError ? (
                          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#1A1A1A]">
                            <AlertCircle className="w-12 h-12 text-[#FF4D4F] mb-4" />
                            <p className="text-white font-medium text-sm">{cameraError}</p>
                            <button 
                              onClick={() => {
                                setCameraError(null);
                                // Set step to splash momentarily and back to capture to re-trigger effect safely
                                setStep("splash");
                                setTimeout(() => setStep("capture"), 100);
                              }}
                              className="mt-4 px-4 py-2 bg-gray-800 text-white rounded-lg text-sm"
                            >
                              Coba Lagi
                            </button>
                          </div>
                        ) : (
                          <div className="absolute inset-4 border border-[#3ECA6B] rounded-xl opacity-50 transition-opacity pointer-events-none"></div>
                        )}
                      </>
                    ) : (
                      <img src={previewImage} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <canvas ref={canvasRef} className="hidden" />
                  </div>

                  {!previewImage ? (
                    <div className="mt-4 flex flex-col items-center">
                      <p className="dark:text-gray-400 text-gray-500 text-sm mb-4">Arahkan ke menu dengan jelas</p>
                      <button 
                        onClick={captureImage}
                        className="w-16 h-16 rounded-full border-4 border-[#3ECA6B] bg-transparent p-1 flex items-center justify-center"
                      >
                        <div className="w-full h-full bg-[#3ECA6B] rounded-full flex items-center justify-center">
                          <Camera className="w-6 h-6 text-[#0B0C0B]" />
                        </div>
                      </button>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-col items-center">
                      <p className="dark:text-gray-400 text-gray-500 text-sm mb-4">Apakah gambar sudah jelas?</p>
                      <button 
                        onClick={() => setPreviewImage(null)}
                        className="dark:text-white text-gray-900 hover:text-[#3ECA6B] dark:hover:text-[#3ECA6B] text-sm font-semibold px-4 py-2 transition-colors"
                      >
                        Ulangi Foto
                      </button>
                    </div>
                  )}
                </div>
              )}

              {captureMethod === "unggah" && (
                <div className="flex flex-col flex-1 items-center justify-center py-8">
                  {previewImage ? (
                     <div className="relative w-full aspect-[3/4] bg-black rounded-3xl overflow-hidden mb-6 block">
                        <img src={previewImage} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                     </div>
                  ) : (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full max-w-[280px] aspect-[3/4] rounded-3xl border-2 border-dashed dark:border-gray-700 border-gray-300 dark:bg-[#1A1A1A] bg-white flex flex-col items-center justify-center gap-4 p-6 relative group cursor-pointer hover:border-[#3ECA6B] dark:hover:border-[#3ECA6B] transition-colors"
                    >
                      <div className="w-16 h-16 rounded-full dark:bg-gray-800 bg-gray-100 group-hover:bg-[#3ECA6B]/20 transition-colors shadow-sm flex items-center justify-center mb-2">
                        <Upload className="w-8 h-8 text-[#3ECA6B]" />
                      </div>
                      <p className="text-sm font-medium dark:text-gray-400 text-gray-500 text-center">Ketuk untuk memilih foto dari galeri</p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileChange}
                      />
                    </div>
                  )}

                  {previewImage && (
                    <button 
                      onClick={() => setPreviewImage(null)}
                      className="dark:text-white text-gray-900 hover:text-[#3ECA6B] dark:hover:text-[#3ECA6B] text-sm font-semibold px-4 py-2 transition-colors mt-4"
                    >
                      Ganti Foto
                    </button>
                  )}
                </div>
              )}

              <div className="shrink-0 mt-4 pb-4">
                <button
                  onClick={() => { setStep("allergens"); setImageUri(null); analyzeMutation.reset(); }}
                  className="w-full mb-3 dark:bg-[#1A1A1A] bg-white border dark:border-gray-800 border-gray-200 dark:text-white text-gray-900 font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                >
                  <Settings className="w-4 h-4" />
                  Ubah Alergi Saya
                </button>
                <button
                  onClick={() => {
                    if (previewImage) {
                      setImageUri(previewImage);
                      analyzeMutation.mutate(previewImage);
                    }
                  }}
                  disabled={!previewImage}
                  className={clsx(
                    "w-full font-bold py-4 rounded-full transition-colors flex items-center justify-center gap-2",
                    previewImage 
                      ? "dark:bg-[#1A1A1A] bg-gray-900 text-white dark:hover:bg-gray-800 hover:bg-gray-800" 
                      : "dark:bg-[#1A1A1A]/50 bg-gray-200 dark:text-gray-600 text-gray-400 cursor-not-allowed"
                  )}
                >
                  <Sparkles className="w-5 h-5" />
                  Analisis Menu
                </button>
              </div>
            </motion.div>
          )}

          {analyzeMutation.isPending && (
             <motion.div 
              key="loading"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col flex-1 items-center justify-center gap-6"
            >
              <div className="relative w-32 h-32">
                {imageUri && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUri} alt="Menu" className="absolute inset-0 w-full h-full object-cover rounded-2xl opacity-40 blur-sm" />
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-14 h-14 dark:bg-[#1A1A1A] bg-white rounded-full shadow-lg flex items-center justify-center border dark:border-gray-800 border-gray-200">
                    <Loader2 className="w-6 h-6 text-[#3ECA6B] animate-spin" />
                  </div>
                </div>
              </div>
              <div className="text-center">
                <h3 className="font-bold dark:text-white text-gray-900 text-lg mb-1 transition-colors">Menganalisis Menu...</h3>
                <p className="dark:text-gray-400 text-gray-500 text-sm transition-colors">AI sedang memeriksa potensi alergen.</p>
              </div>
            </motion.div>
          )}

          {step === "results" && analyzeMutation.data && (
            <motion.div 
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-6"
            >
              <div>
                <h2 className="text-xl font-bold dark:text-white text-gray-900 mb-1 transition-colors">Hasil Pemindaian</h2>
                <p className="dark:text-gray-400 text-gray-500 text-sm transition-colors">Berikut adalah makanan yang terdeteksi dari menu Anda.</p>
              </div>

              <div className="flex flex-col gap-4">
                {analyzeMutation.data.result
                  .slice()
                  .sort((a, b) => {
                    const riskValue = { green: 1, yellow: 2, red: 3 };
                    return riskValue[a.riskLevel] - riskValue[b.riskLevel];
                  })
                  .map((item, idx) => {
                  const isRed = item.riskLevel === "red";
                  const isYellow = item.riskLevel === "yellow";
                  const isGreen = item.riskLevel === "green";

                  return (
                    <div 
                      key={idx}
                      className={clsx(
                        "p-4 rounded-2xl border",
                        isRed && "bg-[#FF4D4F]/10 border-[#FF4D4F]/30",
                        isYellow && "bg-[#FFC53D]/10 border-[#FFC53D]/30",
                        isGreen && "bg-[#3ECA6B]/10 border-[#3ECA6B]/30"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h3 className={clsx(
                          "font-bold",
                          isRed && "text-[#FF4D4F]",
                          isYellow && "text-[#FFC53D]",
                          isGreen && "text-[#3ECA6B]"
                        )}>{item.name}</h3>

                        {isRed && <AlertCircle className="w-5 h-5 text-[#FF4D4F] shrink-0" />}
                        {isYellow && <AlertTriangle className="w-5 h-5 text-[#FFC53D] shrink-0" />}
                        {isGreen && <CheckCircle2 className="w-5 h-5 text-[#3ECA6B] shrink-0" />}
                      </div>
                      
                      <p className={clsx(
                        "text-sm mb-3",
                        isRed && "text-[#FF4D4F]/80",
                        isYellow && "text-[#FFC53D]/80",
                        isGreen && "text-[#3ECA6B]/80",
                      )}>
                        {item.reason}
                      </p>

                      {item.detectedAllergens && item.detectedAllergens.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {item.detectedAllergens.map(al => (
                            <span key={al} className={clsx(
                              "text-xs font-medium px-2 py-1 rounded-md",
                              isRed && "bg-[#FF4D4F]/20 text-[#FF4D4F]",
                              isYellow && "bg-[#FFC53D]/20 text-[#FFC53D]"
                            )}>
                              {al}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="dark:bg-[#3ECA6B]/10 bg-[#3ECA6B]/20 border dark:border-[#3ECA6B]/20 border-[#3ECA6B]/30 rounded-2xl p-4 flex gap-3 text-sm text-[#3ECA6B] mb-4">
                <Info className="w-5 h-5 shrink-0 text-[#3ECA6B]" />
                <p className="font-medium text-gray-800 dark:text-[#3ECA6B]">Selalu konfirmasi kembali dengan staf restoran, karena AI bisa saja salah dalam mendeteksi atau ada bahan yang tidak tercantum di menu.</p>
              </div>

              {analyzeMutation.data.medications && analyzeMutation.data.medications.length > 0 && (
                <div className="mb-2">
                  <h3 className="text-lg font-bold dark:text-white text-gray-900 mb-3 transition-colors">Saran Obat Anti Alergi</h3>
                  <div className="flex flex-col gap-3">
                    {analyzeMutation.data.medications.map((med, idx) => (
                      <a 
                        key={idx}
                        href={`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(med.searchQuery)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-4 rounded-2xl dark:bg-[#1A1A1A] bg-white border dark:border-gray-800 border-gray-200 transition-colors block hover:border-[#3ECA6B] dark:hover:border-[#3ECA6B]"
                      >
                        <h4 className="font-bold dark:text-white text-gray-900 mb-1">{med.name}</h4>
                        <p className="text-sm dark:text-gray-400 text-gray-500">{med.description}</p>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={reset}
                className="w-full dark:bg-[#1A1A1A] bg-gray-900 border dark:border-gray-800 border-transparent text-white font-semibold py-4 rounded-full transition-colors dark:hover:bg-gray-800 hover:bg-gray-800 mb-6"
              >
                Pindai Menu Lain
              </button>
            </motion.div>
          )}

          {step === "results" && analyzeMutation.isError && (
             <motion.div 
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col flex-1 items-center justify-center p-6 text-center"
            >
              <div className="w-16 h-16 bg-[#FF4D4F]/10 rounded-full flex items-center justify-center mb-4">
                <AlertCircle className="w-8 h-8 text-[#FF4D4F]" />
              </div>
              <h2 className="text-xl font-bold dark:text-white text-gray-900 mb-2 transition-colors">Terjadi Kesalahan</h2>
              <p className="dark:text-gray-400 text-gray-500 mb-8 transition-colors">{analyzeMutation.error?.message || "Gagal memproses gambar."}</p>
              
              <button
                onClick={reset}
                className="w-full bg-[#3ECA6B] text-[#0B0C0B] font-semibold py-4 rounded-full transition-colors"
              >
                Coba Lagi
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
