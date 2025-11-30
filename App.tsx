
import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, CheckCircle, ChevronRight, ChevronLeft, 
  AlertTriangle, Briefcase, FileText, ClipboardList, 
  HardHat, UserCheck, Download, Users, Loader2, Share2, RefreshCw, PenTool, X, Trash2, Mic, Square, Camera, Image as ImageIcon
} from 'lucide-react';
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { jsPDF } from "jspdf";
import autoTable from 'jspdf-autotable';
import { 
  AppState, CompanyData, SectorData, Worker, FunctionData, 
  SelectedHazard, BranchType 
} from './types';
import { 
  STRUCTURE_OPTIONS, 
  HAZARDS_BY_BRANCH, 
  FREQUENCY_OPTIONS, 
  EXPOSURE_TIME_OPTIONS,
  getControlsForHazard 
} from './constants';

// --- Utility Functions ---

// Image compression utility
const compressImage = (file: File, maxWidth = 800, quality = 0.7): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (maxWidth * height) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Convert to JPEG with reduced quality
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

// --- Utility Components ---

const Button = ({ 
  children, onClick, variant = 'primary', disabled = false, className = '' 
}: { 
  children?: React.ReactNode, onClick?: () => void, variant?: 'primary' | 'secondary' | 'outline', disabled?: boolean, className?: string 
}) => {
  const baseStyle = "px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center justify-center gap-2 active:scale-95";
  const variants = {
    primary: "bg-brand-600 text-white shadow-lg shadow-brand-500/30 hover:bg-brand-700 disabled:opacity-50 disabled:shadow-none",
    secondary: "bg-gray-800 text-white hover:bg-gray-900 disabled:opacity-50",
    outline: "border-2 border-gray-300 text-gray-700 hover:border-brand-500 hover:text-brand-600 bg-white"
  };
  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Card = ({ children, title }: { children?: React.ReactNode, title?: string }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4 animate-fade-in">
    {title && (
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-100">
        <h3 className="text-lg font-bold text-gray-800">{title}</h3>
      </div>
    )}
    <div className="p-6">{children}</div>
  </div>
);

const Input = ({ 
  label, value, onChange, placeholder, multiline = false, rightElement 
}: { 
  label: string, value: string, onChange: (v: string) => void, placeholder?: string, multiline?: boolean, rightElement?: React.ReactNode 
}) => (
  <div className="mb-4">
    <div className="flex justify-between items-center mb-1">
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        {rightElement}
    </div>
    {multiline ? (
      <textarea 
        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none min-h-[100px]"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    ) : (
      <input 
        type="text"
        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    )}
  </div>
);

// --- Photo Uploader Component ---

const PhotoUploader = ({ 
  photos, 
  onPhotosChange, 
  label = "Adicionar Evidência" 
}: { 
  photos: string[], 
  onPhotosChange: (photos: string[]) => void, 
  label?: string 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsCompressing(true);
      const newPhotos = [...photos];
      
      try {
        // Process all selected files
        for (let i = 0; i < e.target.files.length; i++) {
          const file = e.target.files[i];
          const compressedBase64 = await compressImage(file);
          newPhotos.push(compressedBase64);
        }
        onPhotosChange(newPhotos);
      } catch (error) {
        console.error("Error compressing image", error);
        alert("Erro ao processar imagem.");
      } finally {
        setIsCompressing(false);
        // Clear input so same file can be selected again if needed
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    }
  };

  const removePhoto = (index: number) => {
    const newPhotos = [...photos];
    newPhotos.splice(index, 1);
    onPhotosChange(newPhotos);
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
         <label className="block text-sm font-medium text-gray-700">{label}</label>
      </div>
      <div className="flex flex-wrap gap-2 mb-2">
        {photos.map((photo, index) => (
          <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden border border-gray-200 group">
            <img src={photo} alt={`Evidência ${index + 1}`} className="w-full h-full object-cover" />
            <button 
              onClick={() => removePhoto(index)}
              className="absolute top-0 right-0 bg-red-500 text-white p-1 rounded-bl-lg opacity-80 hover:opacity-100"
            >
              <X size={12} />
            </button>
          </div>
        ))}
        
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={isCompressing}
          className="w-20 h-20 rounded-lg border-2 border-dashed border-brand-300 flex flex-col items-center justify-center text-brand-500 hover:bg-brand-50 transition-colors"
        >
          {isCompressing ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <>
              <Camera size={20} />
              <span className="text-[10px] mt-1 font-medium text-center leading-tight">Foto</span>
            </>
          )}
        </button>
      </div>
      <input 
        type="file" 
        ref={fileInputRef} 
        accept="image/*" 
        capture="environment" // Prefer rear camera on mobile
        className="hidden" 
        onChange={handleFileSelect}
      />
    </div>
  );
};

// --- Voice Recorder Component ---

const VoiceRecorder = ({ 
    onTranscription, 
    mode = 'text', 
    label = 'Ditar',
    promptContext = ''
}: { 
    onTranscription: (result: any) => void, 
    mode?: 'text' | 'json', 
    label?: string,
    promptContext?: string
}) => {
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' }); // Chrome/Android default
                await processAudio(audioBlob);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            alert("Erro ao acessar o microfone. Verifique as permissões.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            setIsProcessing(true);
        }
    };

    const processAudio = async (blob: Blob) => {
        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            
            // Convert Blob to Base64
            const base64Data = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const result = reader.result as string;
                    const base64 = result.split(',')[1];
                    resolve(base64);
                };
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });

            let prompt = "";
            let schema: Schema | undefined = undefined;

            if (mode === 'json') {
                prompt = "Ouça o áudio e extraia os dados da empresa, setores e funções. O usuário vai falar algo como 'Empresa X, código Y, Setor Z, função W'. Retorne JSON.";
                schema = {
                    type: Type.OBJECT,
                    properties: {
                        companyName: { type: Type.STRING },
                        code: { type: Type.STRING },
                        sectors: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING },
                                    functions: {
                                        type: Type.ARRAY,
                                        items: { type: Type.STRING }
                                    }
                                }
                            }
                        }
                    },
                    required: ["companyName", "sectors"]
                };
            } else {
                prompt = `Transcreva o áudio para texto em português claro e profissional. Contexto: ${promptContext}. Retorne apenas o texto transcrito, sem explicações.`;
            }

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: {
                    parts: [
                        { inlineData: { mimeType: 'audio/webm', data: base64Data } },
                        { text: prompt }
                    ]
                },
                config: {
                    responseMimeType: mode === 'json' ? "application/json" : "text/plain",
                    responseSchema: schema
                }
            });

            const text = response.text;
            if (!text) throw new Error("No transcription received");

            if (mode === 'json') {
                onTranscription(JSON.parse(text));
            } else {
                onTranscription(text.trim());
            }

        } catch (error) {
            console.error("Error processing audio:", error);
            alert("Erro ao processar áudio. Tente novamente.");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <button
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isProcessing}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                isRecording 
                ? 'bg-red-100 text-red-600 animate-pulse border border-red-200' 
                : isProcessing
                    ? 'bg-gray-100 text-gray-400 cursor-wait'
                    : 'bg-brand-50 text-brand-600 hover:bg-brand-100 border border-brand-200'
            }`}
            type="button" // Prevent form submission
        >
            {isProcessing ? (
                <Loader2 size={14} className="animate-spin" />
            ) : isRecording ? (
                <Square size={14} className="fill-current" />
            ) : (
                <Mic size={14} />
            )}
            {isRecording ? "Parar" : isProcessing ? "Processando..." : label}
        </button>
    );
};

// --- Signature Component ---

const SignaturePad = ({ onSave, onCancel }: { onSave: (data: string) => void, onCancel: () => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.offsetWidth;
      canvas.height = 200; // Fixed height
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#000000';
      }
    }
  }, []);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    setHasSignature(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (canvas && hasSignature) {
      onSave(canvas.toDataURL('image/png'));
    }
  };

  return (
    <div className="border rounded-lg p-3 bg-gray-50">
      <p className="text-xs text-gray-500 mb-2 font-bold uppercase">Assine no quadro abaixo:</p>
      <canvas 
        ref={canvasRef}
        className="w-full bg-white border border-gray-300 rounded shadow-inner touch-none cursor-crosshair"
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
      />
      <div className="flex gap-2 mt-3">
        <Button onClick={handleSave} className="flex-1 py-2 text-sm" disabled={!hasSignature}>
           Confirmar
        </Button>
        <button 
          onClick={clear}
          className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
};

// --- Main App Component ---

const INITIAL_STATE: AppState = {
  step: 'UPLOAD',
  company: { name: '', code: '', description: '' },
  sectors: [],
  workers: [],
  currentSectorIdx: 0,
  currentFunctionIdx: 0,
  currentHazardIdx: 0,
  technicianName: ''
};

export default function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [state.step, state.currentSectorIdx, state.currentFunctionIdx, state.currentHazardIdx]);

  // --- Handlers ---

  const resetApp = () => {
    setState(INITIAL_STATE);
    setIsAnalyzing(false);
  };

  const processStructuredData = (data: any) => {
    // 1. Create Sectors with IDs
    const sectors: SectorData[] = data.sectors.map((s: any, idx: number) => ({
      id: `sec_${idx}_${Date.now()}`,
      name: s.name,
      process: '',
      physicalEnv: '',
      engineeringMeasures: '',
      structure: [],
      functions: s.functions.map((fn: string, fIdx: number) => ({
        id: `func_${idx}_${fIdx}`,
        name: fn,
        sectorId: `sec_${idx}_${Date.now()}`, // Temporary
        activities: [],
        hours: '',
        epis: [],
        machines: '',
        chemicals: '',
        machinePhotos: [], // Initialize empty arrays for photos
        chemicalPhotos: []
      })),
      branch: null,
      hazards: [],
      photos: [] // Initialize sector photos
    }));

    // Fix IDs inside functions
    sectors.forEach(s => {
      s.functions.forEach(f => {
        f.sectorId = s.id;
      });
    });

    // 2. Map Workers (if available from PDF, usually empty for voice but handling just in case)
    const workers: Worker[] = data.workers ? data.workers.map((w: any, idx: number) => {
      const matchedSector = sectors.find(s => 
        s.name.toLowerCase().includes(w.sector.toLowerCase()) || 
        w.sector.toLowerCase().includes(s.name.toLowerCase())
      );
      return {
        id: `worker_${idx}`,
        name: w.name,
        role: w.role,
        sectorId: matchedSector ? matchedSector.id : sectors[0]?.id || '',
        selected: false
      };
    }) : [];

    setState(prev => ({
      ...prev,
      company: { ...prev.company, name: data.companyName, code: data.code || '' },
      sectors,
      workers,
    }));
  };

  const handleVoiceData = (data: any) => {
      processStructuredData(data);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const schema: Schema = {
        type: Type.OBJECT,
        properties: {
          companyName: { type: Type.STRING },
          code: { type: Type.STRING },
          sectors: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                functions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["name", "functions"]
            }
          },
          workers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                role: { type: Type.STRING },
                sector: { type: Type.STRING }
              },
              required: ["name", "role", "sector"]
            }
          }
        },
        required: ["companyName", "sectors", "workers"]
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            { inlineData: { mimeType: file.type, data: base64Data } },
            { text: "Extract company name, code, sectors, functions per sector, and list of workers from this document. Return JSON." }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      });

      const text = response.text;
      if (!text) throw new Error("No response from AI");
      const data = JSON.parse(text);
      processStructuredData(data);

    } catch (error) {
      console.error("Error processing file:", error);
      alert("Erro ao processar o arquivo.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const startAssessment = () => {
    setState(prev => ({ ...prev, step: 'COMPANY_DESC' }));
  };

  const updateCompany = (field: keyof CompanyData, value: string) => {
    setState(prev => ({ ...prev, company: { ...prev.company, [field]: value } }));
  };

  const updateCurrentSector = (field: keyof SectorData, value: any) => {
    setState(prev => {
      const newSectors = [...prev.sectors];
      newSectors[prev.currentSectorIdx] = { ...newSectors[prev.currentSectorIdx], [field]: value };
      return { ...prev, sectors: newSectors };
    });
  };

  const updateCurrentFunction = (field: keyof FunctionData, value: any) => {
    setState(prev => {
      const newSectors = [...prev.sectors];
      const sector = newSectors[prev.currentSectorIdx];
      sector.functions[prev.currentFunctionIdx] = { ...sector.functions[prev.currentFunctionIdx], [field]: value };
      return { ...prev, sectors: newSectors };
    });
  };

  const validateWorkerSignatures = () => {
      const selectedWorkers = state.workers.filter(w => w.selected);
      const signedWorkers = selectedWorkers.filter(w => !!w.signature);
      
      const count = selectedWorkers.length;
      
      if (count === 0) return true; 

      if (count < 3) {
          if (signedWorkers.length === count) return true;
          alert(`Você selecionou ${count} trabalhador(es). Todos precisam assinar.`);
          return false;
      } else {
          if (signedWorkers.length >= 3) return true;
          alert(`Você selecionou ${count} trabalhadores. Pelo menos 3 precisam assinar para validar por amostragem.`);
          return false;
      }
  };

  const nextStep = () => {
    const { step, currentSectorIdx, currentFunctionIdx, sectors, currentHazardIdx } = state;
    const currentSector = sectors[currentSectorIdx];

    if (step === 'COMPANY_DESC') {
      setState(prev => ({ ...prev, step: 'SECTOR_INTRO' }));
      return;
    }

    if (step === 'SECTOR_INTRO') {
      setState(prev => ({ ...prev, step: 'SECTOR_CHAR' }));
      return;
    }

    if (step === 'SECTOR_CHAR') {
      setState(prev => ({ ...prev, step: 'FUNCTION_CHAR', currentFunctionIdx: 0 }));
      return;
    }

    if (step === 'FUNCTION_CHAR') {
      if (currentFunctionIdx < currentSector.functions.length - 1) {
        setState(prev => ({ ...prev, currentFunctionIdx: prev.currentFunctionIdx + 1 }));
      } else {
        setState(prev => ({ ...prev, step: 'HAZARD_IDENT' }));
      }
      return;
    }

    if (step === 'HAZARD_IDENT') {
        if (currentSector.hazards.length === 0) {
            alert("Selecione pelo menos um perigo.");
            return;
        }
        setState(prev => ({ ...prev, step: 'HAZARD_CONTROLS', currentHazardIdx: 0 }));
        return;
    }

    if (step === 'HAZARD_CONTROLS') {
        if (currentHazardIdx < currentSector.hazards.length - 1) {
             setState(prev => ({ ...prev, currentHazardIdx: prev.currentHazardIdx + 1 }));
        } else {
            if (currentSectorIdx < sectors.length - 1) {
                setState(prev => ({ 
                    ...prev, 
                    step: 'SECTOR_INTRO', 
                    currentSectorIdx: prev.currentSectorIdx + 1,
                    currentFunctionIdx: 0,
                    currentHazardIdx: 0
                }));
            } else {
                setState(prev => ({ ...prev, step: 'WORKERS' }));
            }
        }
        return;
    }

    if (step === 'WORKERS') {
      if (validateWorkerSignatures()) {
          setState(prev => ({ ...prev, step: 'REPORT' }));
      }
      return;
    }
  };

  // --- PDF Generation ---

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    
    // --- Header ---
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, pageWidth, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("RELATÓRIO DE LEVANTAMENTO DE PERIGOS", 14, 13);

    let yPos = 30;

    // --- Company Info ---
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("DADOS DA EMPRESA", 14, yPos);
    yPos += 8;

    autoTable(doc, {
        startY: yPos,
        head: [['Campo', 'Informação']],
        body: [
            ['Razão Social', state.company.name],
            ['Código', state.company.code],
            ['Descrição', state.company.description]
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 64, 175] },
        styles: { fontSize: 10 }
    });

    yPos = (doc as any).lastAutoTable.finalY + 15;

    // --- Sectors ---
    state.sectors.forEach((sector, index) => {
        if (yPos > 250) {
            doc.addPage();
            yPos = 20;
        }

        doc.setFontSize(14);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(37, 99, 235);
        doc.text(`SETOR ${index + 1}: ${sector.name.toUpperCase()}`, 14, yPos);
        yPos += 8;

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        
        const sectorDetails = [
            ['Processo', sector.process],
            ['Estrutura', sector.structure.join(', ')],
            ['Medidas Eng.', sector.engineeringMeasures]
        ];
        
        autoTable(doc, {
            startY: yPos,
            body: sectorDetails,
            theme: 'plain',
            styles: { fontSize: 9, cellPadding: 1 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 40 } }
        });
        yPos = (doc as any).lastAutoTable.finalY + 8;

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text("Funções", 14, yPos);
        yPos += 5;

        const funcBody = sector.functions.map(f => [
            f.name,
            f.activities.join('\n• '),
            f.hours,
            f.epis.join(', '),
            f.chemicals
        ]);

        autoTable(doc, {
            startY: yPos,
            head: [['Função', 'Atividades', 'Jornada', 'EPIs', 'Químicos']],
            body: funcBody,
            theme: 'grid',
            headStyles: { fillColor: [59, 130, 246] },
            styles: { fontSize: 8 }
        });
        yPos = (doc as any).lastAutoTable.finalY + 10;

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.text("Matriz de Riscos", 14, yPos);
        yPos += 5;

        const hazardBody = sector.hazards.map(h => {
             const exposedNames = sector.functions
                .filter(f => h.functionIds.includes(f.id))
                .map(f => f.name)
                .join(', ');
             return [
                 h.name,
                 h.source,
                 exposedNames,
                 h.controls,
                 `${h.time} / ${h.frequency}`
             ];
        });

        autoTable(doc, {
            startY: yPos,
            head: [['Perigo', 'Fonte', 'Expostos', 'Controles', 'Tempo/Freq']],
            body: hazardBody,
            theme: 'grid',
            headStyles: { fillColor: [180, 50, 50] },
            styles: { fontSize: 8 }
        });
        yPos = (doc as any).lastAutoTable.finalY + 15;

        // --- Evidence Photos for Sector ---
        const hasSectorPhotos = sector.photos && sector.photos.length > 0;
        const hasFunctionPhotos = sector.functions.some(f => 
          (f.machinePhotos && f.machinePhotos.length > 0) || 
          (f.chemicalPhotos && f.chemicalPhotos.length > 0)
        );

        if (hasSectorPhotos || hasFunctionPhotos) {
          if (yPos > 220) { doc.addPage(); yPos = 20; }
          
          doc.setFontSize(11);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(30, 64, 175); // Dark blue
          doc.text("EVIDÊNCIAS FOTOGRÁFICAS", 14, yPos);
          yPos += 10;

          // Sector Photos
          if (hasSectorPhotos) {
             doc.setFontSize(10);
             doc.setTextColor(0, 0, 0);
             doc.setFont("helvetica", "bold");
             doc.text(`Fotos do Setor: ${sector.name}`, 14, yPos);
             yPos += 7;

             sector.photos.forEach((photo) => {
                if (yPos > 220) { doc.addPage(); yPos = 20; }
                doc.addImage(photo, 'JPEG', 14, yPos, 80, 60);
                yPos += 65;
             });
             yPos += 5;
          }

          // Function Photos
          sector.functions.forEach(func => {
            if (func.machinePhotos?.length > 0 || func.chemicalPhotos?.length > 0) {
              if (yPos > 240) { doc.addPage(); yPos = 20; }
              
              doc.setFontSize(10);
              doc.setTextColor(0, 0, 0);
              doc.setFont("helvetica", "bold");
              doc.text(`Função: ${func.name}`, 14, yPos);
              yPos += 7;

              // Machine Photos
              if (func.machinePhotos?.length > 0) {
                 if (yPos > 240) { doc.addPage(); yPos = 20; }
                 doc.setFontSize(9);
                 doc.setFont("helvetica", "italic");
                 doc.text("Máquinas e Equipamentos:", 14, yPos);
                 yPos += 5;
                 
                 func.machinePhotos.forEach((photo) => {
                    if (yPos > 220) { doc.addPage(); yPos = 20; }
                    doc.addImage(photo, 'JPEG', 14, yPos, 80, 60);
                    yPos += 65; 
                 });
              }

              // Chemical Photos
              if (func.chemicalPhotos?.length > 0) {
                 if (yPos > 240) { doc.addPage(); yPos = 20; }
                 doc.setFontSize(9);
                 doc.setFont("helvetica", "italic");
                 doc.text("Produtos Químicos:", 14, yPos);
                 yPos += 5;
                 
                 func.chemicalPhotos.forEach((photo) => {
                    if (yPos > 220) { doc.addPage(); yPos = 20; }
                    doc.addImage(photo, 'JPEG', 14, yPos, 80, 60);
                    yPos += 65;
                 });
              }
              yPos += 5; // Spacing between functions
            }
          });
        }
    });

    if (yPos > 240) { doc.addPage(); yPos = 20; }
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text("TRABALHADORES PARTICIPANTES", 14, yPos);
    yPos += 10;

    const selectedWorkers = state.workers.filter(w => w.selected);
    
    if (selectedWorkers.length > 0) {
        selectedWorkers.forEach(w => {
            if (yPos > 250) {
                doc.addPage();
                yPos = 20;
            }
            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.text(`${w.name}`, 14, yPos);
            doc.setFont("helvetica", "normal");
            doc.text(`Função: ${w.role} - Setor: ${state.sectors.find(s => s.id === w.sectorId)?.name}`, 14, yPos + 4);
            
            if (w.signature) {
                doc.addImage(w.signature, 'PNG', 14, yPos + 6, 40, 15);
                yPos += 25;
            } else {
                doc.setFont("helvetica", "italic");
                doc.setFontSize(8);
                doc.text("(Não assinado)", 14, yPos + 10);
                yPos += 15;
            }
            doc.setDrawColor(220, 220, 220);
            doc.line(14, yPos, 190, yPos);
            yPos += 8;
        });
    } else {
        doc.setFontSize(10);
        doc.setFont("helvetica", "italic");
        doc.text("Nenhum trabalhador selecionado.", 14, yPos);
        yPos += 20;
    }

    if (yPos > 250) { doc.addPage(); yPos = 20; }
    doc.setDrawColor(0);
    doc.line(14, yPos + 15, 100, yPos + 15);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Responsável Técnico: ${state.technicianName}`, 14, yPos + 22);
    doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 14, yPos + 27);

    doc.save(`Checklist_${state.company.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`);
  };

  const handleShare = async () => {
    if (navigator.share) {
        try {
            await navigator.share({
                title: 'Relatório Checklist',
                text: `Levantamento de riscos da empresa ${state.company.name}`,
                url: window.location.href
            });
        } catch (err) {
            console.log("Error sharing", err);
        }
    } else {
        alert("Compartilhamento não suportado neste dispositivo. Use a opção Baixar PDF.");
    }
  };

  const updateWorkerSignature = (workerId: string, signature: string) => {
    setState(prev => ({
      ...prev,
      workers: prev.workers.map(w => w.id === workerId ? { ...w, signature } : w)
    }));
  };

  // --- Render Steps ---

  const renderUpload = () => (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-6">
      <div className="w-20 h-20 bg-brand-100 text-brand-600 rounded-full flex items-center justify-center mb-6">
        <Upload size={40} />
      </div>
      <h2 className="text-2xl font-bold mb-2">Checklist Inteligente</h2>
      <p className="text-gray-500 mb-8 max-w-xs mx-auto">
        Faça upload da lista ou dite os dados (Empresa, Setores, Funções) para preencher automaticamente.
      </p>
      
      {isAnalyzing && (
        <Card>
          <div className="flex flex-col items-center py-8 px-10">
            <Loader2 className="animate-spin text-brand-500 mb-4" size={32} />
            <p className="font-semibold text-gray-800">Processando...</p>
            <p className="text-sm text-gray-500 mt-2">Extraindo informações.</p>
          </div>
        </Card>
      )}

      {!isAnalyzing && state.company.name && (
        <Card>
          <div className="text-left space-y-2">
            <p className="font-bold text-lg text-brand-600">{state.company.name}</p>
            <p className="text-sm text-gray-500">Código: {state.company.code}</p>
            <div className="my-4 border-t pt-4">
              <p className="font-semibold mb-2">Setores Identificados:</p>
              <ul className="list-disc pl-5 text-sm space-y-1">
                {state.sectors.map(s => <li key={s.id}>{s.name} ({s.functions.length} funções)</li>)}
              </ul>
            </div>
            <Button onClick={startAssessment} className="w-full">
              Iniciar Levantamento <ChevronRight size={20} />
            </Button>
            <Button onClick={resetApp} variant="outline" className="w-full mt-2 text-sm py-2">
               Voltar / Corrigir
            </Button>
          </div>
        </Card>
      )}
      
      {!isAnalyzing && !state.company.name && (
        <div className="flex flex-col gap-4 w-full max-w-xs">
          <div className="relative">
            <input 
              type="file" 
              accept=".pdf" 
              onChange={handleFileUpload} 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" className="w-full">
              <FileText size={20} /> Selecionar PDF
            </Button>
          </div>

          <div className="relative flex items-center justify-center">
             <span className="bg-gray-50 px-2 text-xs text-gray-400">OU</span>
          </div>

          <div className="flex flex-col items-center">
             <VoiceRecorder 
                onTranscription={handleVoiceData} 
                mode="json" 
                label="Ditar Dados (Voz)"
             />
             <p className="text-xs text-gray-400 mt-3 text-center px-4 leading-relaxed">
               Dite: Código ou nome da empresa, setores, funções de cada setor e nomes dos funcionários.
             </p>
          </div>
        </div>
      )}
    </div>
  );

  const renderCompanyDesc = () => (
    <Card title="Descrição do Estabelecimento">
      <p className="text-sm text-gray-500 mb-4">
        Descreva o processo principal, porte, tipo de atividade e características gerais.
      </p>
      <Input 
        label="Descrição Geral" 
        multiline 
        value={state.company.description} 
        onChange={(v) => updateCompany('description', v)}
        placeholder="Ex: Empresa de construção civil focada em obras residenciais..."
        rightElement={
            <VoiceRecorder 
                onTranscription={(text) => updateCompany('description', text)}
                promptContext="Descrição geral de uma empresa para laudo técnico"
            />
        }
      />
      <Button onClick={nextStep} className="w-full mt-4">Próximo</Button>
    </Card>
  );

  const renderSectorIntro = () => (
     <div className="text-center py-10">
        <h2 className="text-2xl font-bold mb-4">Setor: {state.sectors[state.currentSectorIdx].name}</h2>
        <p className="text-gray-500 mb-8">Vamos iniciar o levantamento de riscos deste setor.</p>
        <Button onClick={nextStep}>Iniciar Setor</Button>
     </div>
  );

  const renderSectorChar = () => {
    const sector = state.sectors[state.currentSectorIdx];
    return (
      <Card title={`Caracterização: ${sector.name}`}>
        <div className="space-y-4">
          <Input 
            label="Processo do Setor (Atividade Principal)" 
            multiline
            value={sector.process}
            onChange={(v) => updateCurrentSector('process', v)}
            rightElement={
                <VoiceRecorder 
                    onTranscription={(text) => updateCurrentSector('process', text)}
                    promptContext={`Descrição do processo produtivo do setor ${sector.name}`}
                />
            }
          />

          <PhotoUploader 
              photos={sector.photos || []} 
              onPhotosChange={(photos) => updateCurrentSector('photos', photos)}
              label="Fotos do Setor"
          />

          <Input 
            label="Medidas de Engenharia Existentes" 
            multiline
            value={sector.engineeringMeasures}
            onChange={(v) => updateCurrentSector('engineeringMeasures', v)}
            placeholder="Ex: Exaustão, enclausuramento..."
          />
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Estrutura</label>
            <div className="grid grid-cols-2 gap-2">
              {STRUCTURE_OPTIONS.map(opt => (
                <button
                  key={opt}
                  onClick={() => {
                    const exists = sector.structure.includes(opt);
                    const newStruct = exists 
                      ? sector.structure.filter(s => s !== opt)
                      : [...sector.structure, opt];
                    updateCurrentSector('structure', newStruct);
                  }}
                  className={`text-xs p-2 rounded border text-left ${
                    sector.structure.includes(opt) 
                    ? 'bg-brand-100 border-brand-500 text-brand-900 font-bold' 
                    : 'bg-white border-gray-200 text-gray-600'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={nextStep} className="w-full mt-6">Próximo: Funções</Button>
        </div>
      </Card>
    );
  };

  const renderFunctionChar = () => {
    const sector = state.sectors[state.currentSectorIdx];
    const func = sector.functions[state.currentFunctionIdx];

    return (
      <Card title={`Função: ${func.name}`}>
        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <span className="bg-gray-100 px-2 py-1 rounded">Setor: {sector.name}</span>
            <span className="bg-brand-100 px-2 py-1 rounded text-brand-800">{state.currentFunctionIdx + 1} de {sector.functions.length}</span>
        </div>
        <div className="space-y-4 mt-4">
          <Input 
            label="Atividades (Uma por linha)" 
            multiline
            value={func.activities.join('\n')}
            onChange={(v) => updateCurrentFunction('activities', v.split('\n'))}
            placeholder="- Realizar alvenaria..."
            rightElement={
                <VoiceRecorder 
                    onTranscription={(text) => {
                         updateCurrentFunction('activities', text.split('\n'));
                    }}
                    promptContext={`Lista de atividades detalhadas para a função de ${func.name}`}
                />
            }
          />
          <Input 
            label="Jornada de Trabalho" 
            value={func.hours}
            onChange={(v) => updateCurrentFunction('hours', v)}
            placeholder="Ex: 08:00 as 17:00"
          />
          <Input 
            label="EPIs Utilizados" 
            value={func.epis.join(', ')}
            onChange={(v) => updateCurrentFunction('epis', v.split(','))}
            placeholder="Capacete, Luvas..."
          />
          
          {/* Machines + Photos */}
          <div className="space-y-2">
            <Input 
              label="Máquinas Operadas" 
              value={func.machines}
              onChange={(v) => updateCurrentFunction('machines', v)}
              placeholder="Se não houver, 'Não opera'"
            />
            <PhotoUploader 
              photos={func.machinePhotos || []} 
              onPhotosChange={(photos) => updateCurrentFunction('machinePhotos', photos)}
              label="Foto Máquina"
            />
          </div>

          {/* Chemicals + Photos */}
          <div className="space-y-2">
            <Input 
              label="Produtos Químicos" 
              value={func.chemicals}
              onChange={(v) => updateCurrentFunction('chemicals', v)}
              placeholder="Se não houver, 'Não utiliza'"
            />
            <PhotoUploader 
              photos={func.chemicalPhotos || []} 
              onPhotosChange={(photos) => updateCurrentFunction('chemicalPhotos', photos)}
              label="Foto Químico"
            />
          </div>

          <Button onClick={nextStep} className="w-full mt-6">
            {state.currentFunctionIdx < sector.functions.length - 1 ? 'Próxima Função' : 'Finalizar Funções'}
          </Button>
        </div>
      </Card>
    );
  };

  const renderHazardIdent = () => {
    const sector = state.sectors[state.currentSectorIdx];
    const availableHazards = sector.branch ? (HAZARDS_BY_BRANCH[sector.branch] || []) : [];

    return (
      <Card title={`Perigos: ${sector.name}`}>
        <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Selecione o Ramo de Atividade</label>
            <select 
                className="w-full p-3 border border-gray-300 rounded-lg bg-white"
                value={sector.branch || ''}
                onChange={(e) => updateCurrentSector('branch', e.target.value)}
            >
                <option value="">Selecione...</option>
                {Object.values(BranchType).map(b => (
                    <option key={b} value={b}>{b}</option>
                ))}
            </select>
        </div>

        {sector.branch && (
            <div className="space-y-3 mt-6">
                <h4 className="font-semibold text-gray-800">Selecione os Perigos Existentes:</h4>
                {availableHazards.map((h, idx) => {
                    const isSelected = sector.hazards.some(sh => sh.name === h.name);
                    return (
                        <div key={idx} className={`border p-3 rounded-lg transition-colors ${isSelected ? 'border-brand-500 bg-brand-50' : 'border-gray-200'}`}>
                            <div className="flex items-start gap-3">
                                <input 
                                    type="checkbox" 
                                    checked={isSelected}
                                    onChange={() => {
                                        let newHazards = [...sector.hazards];
                                        if (isSelected) {
                                            newHazards = newHazards.filter(x => x.name !== h.name);
                                        } else {
                                            newHazards.push({
                                                id: Date.now().toString() + idx,
                                                name: h.name,
                                                source: h.source,
                                                functionIds: [], // User needs to select this next
                                                controls: '',
                                                time: '',
                                                frequency: ''
                                            });
                                        }
                                        updateCurrentSector('hazards', newHazards);
                                    }}
                                    className="mt-1 w-5 h-5 text-brand-600 rounded focus:ring-brand-500"
                                />
                                <div>
                                    <p className="font-bold text-sm text-gray-900">{h.name}</p>
                                    <p className="text-xs text-gray-500">{h.source}</p>
                                    
                                    {isSelected && (
                                        <div className="mt-2 pl-2 border-l-2 border-brand-200">
                                            <p className="text-xs font-semibold mb-1">Quem está exposto?</p>
                                            <div className="flex flex-wrap gap-2">
                                                {sector.functions.map(fn => {
                                                    const hazard = sector.hazards.find(x => x.name === h.name);
                                                    const isExposed = hazard?.functionIds.includes(fn.id);
                                                    return (
                                                        <button 
                                                            key={fn.id}
                                                            onClick={() => {
                                                                const updatedHazards = sector.hazards.map(hz => {
                                                                    if (hz.name !== h.name) return hz;
                                                                    const newFuncIds = isExposed 
                                                                        ? hz.functionIds.filter(fid => fid !== fn.id)
                                                                        : [...hz.functionIds, fn.id];
                                                                    return { ...hz, functionIds: newFuncIds };
                                                                });
                                                                updateCurrentSector('hazards', updatedHazards);
                                                            }}
                                                            className={`text-[10px] px-2 py-1 rounded border ${isExposed ? 'bg-brand-500 text-white border-brand-500' : 'bg-white border-gray-300'}`}
                                                        >
                                                            {fn.name}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        )}

        {sector.branch && (
            <Button onClick={nextStep} className="w-full mt-6">
                Confirmar Perigos
            </Button>
        )}
      </Card>
    );
  };

  const renderHazardControls = () => {
      const sector = state.sectors[state.currentSectorIdx];
      const hazard = sector.hazards[state.currentHazardIdx];
      const total = sector.hazards.length;
      const suggestions = getControlsForHazard(hazard.name);

      const updateHazard = (field: keyof SelectedHazard, val: string) => {
          const newHazards = [...sector.hazards];
          newHazards[state.currentHazardIdx] = { ...newHazards[state.currentHazardIdx], [field]: val };
          updateCurrentSector('hazards', newHazards);
      };

      const toggleControl = (ctrl: string) => {
        const currentControls = hazard.controls.split(',').map(c => c.trim()).filter(c => c);
        let newControls;
        if (currentControls.includes(ctrl)) {
            newControls = currentControls.filter(c => c !== ctrl);
        } else {
            newControls = [...currentControls, ctrl];
        }
        updateHazard('controls', newControls.join(', '));
      };

      const isStandardFrequency = FREQUENCY_OPTIONS.includes(hazard.frequency) && hazard.frequency !== 'Outro';

      return (
          <Card title={`Controles: ${hazard.name}`}>
              <div className="mb-4 text-sm text-gray-500">
                  Perigo {state.currentHazardIdx + 1} de {total}
              </div>
              
              {/* Editable Source */}
              <div className="mb-6">
                  <Input 
                    label="Fonte/Circunstância"
                    multiline
                    value={hazard.source}
                    onChange={(v) => updateHazard('source', v)}
                  />
              </div>

              {/* Intelligent Controls Checklist */}
              <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sugestões de Controle (Checklist)</label>
                  <div className="grid grid-cols-1 gap-2 mb-3">
                      {suggestions.map((s, i) => {
                          const isChecked = hazard.controls.includes(s);
                          return (
                              <button 
                                key={i}
                                onClick={() => toggleControl(s)}
                                className={`text-left text-xs p-2 rounded border flex items-center gap-2 ${isChecked ? 'bg-brand-50 border-brand-500 text-brand-800' : 'bg-gray-50 border-gray-200 text-gray-600'}`}
                              >
                                  <div className={`w-4 h-4 rounded border flex items-center justify-center ${isChecked ? 'bg-brand-500 border-brand-500' : 'bg-white border-gray-300'}`}>
                                      {isChecked && <CheckCircle size={10} className="text-white" />}
                                  </div>
                                  {s}
                              </button>
                          )
                      })}
                  </div>
              </div>

              <div className="space-y-4">
                  <Input 
                    label="Controles (Edição Manual)"
                    multiline
                    value={hazard.controls}
                    onChange={(v) => updateHazard('controls', v)}
                    placeholder="Selecione acima ou digite aqui..."
                  />
                  
                  {/* Exposure Time - Chips */}
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Tempo de Exposição (Diário)</label>
                      <div className="grid grid-cols-2 gap-2">
                        {EXPOSURE_TIME_OPTIONS.map(opt => (
                            <button
                                key={opt}
                                className={`p-3 text-xs rounded-lg border text-center transition-colors ${
                                    hazard.time === opt 
                                    ? 'bg-brand-500 text-white border-brand-500 shadow-sm' 
                                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                }`}
                                onClick={() => updateHazard('time', opt)}
                            >
                                {opt}
                            </button>
                        ))}
                      </div>
                  </div>

                  {/* Frequency - Chips */}
                  <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Frequência</label>
                      <div className="grid grid-cols-3 gap-2 mb-2">
                          {FREQUENCY_OPTIONS.map(opt => (
                              <button
                                  key={opt}
                                  className={`p-3 text-xs rounded-lg border text-center transition-colors ${
                                    (hazard.frequency === opt || (opt === 'Outro' && !isStandardFrequency && hazard.frequency !== ''))
                                    ? 'bg-brand-500 text-white border-brand-500 shadow-sm' 
                                    : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                                  }`}
                                  onClick={() => {
                                      if (opt === 'Outro') {
                                          updateHazard('frequency', ' '); 
                                      } else {
                                          updateHazard('frequency', opt);
                                      }
                                  }}
                              >
                                  {opt}
                              </button>
                          ))}
                      </div>
                      
                      {(!isStandardFrequency && hazard.frequency !== '') && (
                           <input 
                            type="text"
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-500 outline-none animate-fade-in"
                            placeholder="Digite a frequência (Ex: Quinzenal)"
                            value={hazard.frequency === ' ' ? '' : hazard.frequency}
                            onChange={(e) => updateHazard('frequency', e.target.value)}
                           />
                      )}
                  </div>
              </div>

              <Button onClick={nextStep} className="w-full mt-6">
                {state.currentHazardIdx < total - 1 ? 'Próximo Perigo' : 'Concluir Setor'}
              </Button>
          </Card>
      );
  };

  const renderWorkers = () => (
      <Card title="Trabalhadores Ouvidos">
          <p className="text-gray-500 mb-4 text-sm">Selecione os trabalhadores que participaram do levantamento. Se desejar, colete a assinatura digital.</p>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
              {state.sectors.map(sector => (
                  <div key={sector.id} className="mb-4">
                      <h4 className="font-bold text-gray-700 text-sm mb-2 uppercase">{sector.name}</h4>
                      {state.workers.filter(w => w.sectorId === sector.id).map(worker => (
                          <div key={worker.id} className="border border-gray-100 bg-gray-50 rounded-lg p-3">
                              <div className="flex items-center justify-between mb-2">
                                  <div>
                                      <p className="font-medium text-gray-800">{worker.name}</p>
                                      <p className="text-xs text-gray-500">{worker.role}</p>
                                  </div>
                                  <input 
                                    type="checkbox"
                                    checked={worker.selected}
                                    onChange={() => {
                                        const newWorkers = state.workers.map(w => w.id === worker.id ? { ...w, selected: !w.selected } : w);
                                        setState(prev => ({ ...prev, workers: newWorkers }));
                                    }}
                                    className="w-6 h-6 text-brand-500 rounded focus:ring-brand-500"
                                  />
                              </div>
                              
                              {/* Signature Area */}
                              {worker.selected && (
                                <div className="mt-3 border-t border-gray-200 pt-3 animate-fade-in">
                                  {worker.signature ? (
                                    <div className="bg-white p-2 rounded border border-gray-200">
                                      <p className="text-xs text-green-600 font-bold mb-1 flex items-center gap-1">
                                        <CheckCircle size={12}/> Assinado
                                      </p>
                                      <img src={worker.signature} alt="Assinatura" className="h-12 object-contain" />
                                      <button 
                                        onClick={() => updateWorkerSignature(worker.id, '')}
                                        className="text-xs text-red-500 underline mt-2"
                                      >
                                        Refazer Assinatura
                                      </button>
                                    </div>
                                  ) : (
                                    <SignaturePad 
                                      onSave={(data) => updateWorkerSignature(worker.id, data)} 
                                      onCancel={() => {}}
                                    />
                                  )}
                                </div>
                              )}
                          </div>
                      ))}
                  </div>
              ))}
          </div>
          <Input 
            label="Nome do Técnico Responsável"
            value={state.technicianName}
            onChange={(v) => setState(prev => ({...prev, technicianName: v}))}
            placeholder="Seu nome"
          />
          <Button onClick={nextStep} className="w-full mt-4" disabled={!state.technicianName}>
              Concluir
          </Button>
      </Card>
  );

  const renderReport = () => {
    return (
        <Card>
            <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle size={48} />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Levantamento Concluído!</h2>
                <p className="text-gray-500 max-w-xs mb-8">
                    Os dados foram registrados com sucesso. Baixe o relatório PDF formatado abaixo.
                </p>

                <div className="w-full space-y-3">
                    <Button onClick={generatePDF} className="w-full">
                        <Download size={20} /> Baixar Relatório PDF
                    </Button>
                    
                    <Button onClick={handleShare} variant="secondary" className="w-full">
                        <Share2 size={20} /> Compartilhar
                    </Button>

                    <Button onClick={resetApp} variant="outline" className="w-full mt-4">
                        <RefreshCw size={20} /> Iniciar Novo
                    </Button>
                </div>
            </div>
        </Card>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-10" ref={scrollRef}>
        {/* Header */}
        <header className="bg-white shadow-sm sticky top-0 z-10 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center text-white font-bold">
                    <ClipboardList size={20} />
                </div>
                <h1 className="font-bold text-gray-800">Checklist Inteligente</h1>
            </div>
            <div className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">
                Etapa: {state.step.replace('_', ' ')}
            </div>
        </header>

        {/* Content */}
        <main className="max-w-md mx-auto p-4 mt-2">
            {state.step === 'UPLOAD' && renderUpload()}
            {state.step === 'COMPANY_DESC' && renderCompanyDesc()}
            {state.step === 'SECTOR_INTRO' && renderSectorIntro()}
            {state.step === 'SECTOR_CHAR' && renderSectorChar()}
            {state.step === 'FUNCTION_CHAR' && renderFunctionChar()}
            {state.step === 'HAZARD_IDENT' && renderHazardIdent()}
            {state.step === 'HAZARD_CONTROLS' && renderHazardControls()}
            {state.step === 'WORKERS' && renderWorkers()}
            {state.step === 'REPORT' && renderReport()}
        </main>
    </div>
  );
}
