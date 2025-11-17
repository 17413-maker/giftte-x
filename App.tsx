import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { ImageData } from './types';
import { editImageWithPrompt } from './services/geminiService.ts';

// --- TYPE DEFINITIONS ---
type Page = 'home' | 'edit' | 'funny';
type InputMethod = 'upload' | 'url' | 'camera';


// --- HELPER FUNCTIONS ---
const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

// --- ICONS ---
const EditIcon = ({ className = 'w-6 h-6' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg>
);
const CameraIcon = ({ className = 'w-6 h-6' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
);
const StarsIcon = ({ className = 'w-6 h-6' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
);
const UploadIcon = ({ className = 'w-6 h-6' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
);
const SparklesIcon = ({ className = 'w-6 h-6' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM18 13.5a3.375 3.375 0 00-3.375-3.375L13.5 9.75l-1.125.375a3.375 3.375 0 00-2.456 2.456L9.75 13.5l.375 1.125a3.375 3.375 0 002.456 2.456L13.5 18l1.125-.375a3.375 3.375 0 002.456-2.456L17.25 13.5l-.375-1.125z" /></svg>
);
const BackIcon = ({ className = 'w-6 h-6' }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
);
const ErrorIcon = ({ className = 'w-8 h-8' }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

// --- REUSABLE UI COMPONENTS ---

// Fix: Made the 'children' prop optional to resolve incorrect TypeScript errors.
const PageWrapper = ({ children }: { children?: React.ReactNode }) => (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 text-gray-800">
        {children}
    </div>
);

// Fix: Made the 'children' prop optional to resolve incorrect TypeScript errors.
const Card = ({ children, className = '' }: { children?: React.ReactNode, className?: string }) => (
    <div className={`bg-white/60 backdrop-blur-lg rounded-2xl shadow-xl border border-white/30 p-6 md:p-8 ${className}`}>
        {children}
    </div>
);

const BackButton = ({ onClick }: { onClick: () => void }) => (
    <button onClick={onClick} className="absolute top-4 left-4 bg-white/40 hover:bg-white/60 backdrop-blur-sm text-gray-700 font-semibold py-2 px-4 rounded-full flex items-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg">
        <BackIcon className="w-5 h-5" />
        Back
    </button>
);

const Spinner = ({ text }: { text: string }) => (
    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center rounded-lg text-center p-4 z-20">
        <svg className="animate-spin h-10 w-10 text-pink-400 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="text-lg font-semibold text-white">{text}</p>
        <p className="text-sm text-gray-300">This may take a moment.</p>
    </div>
);


// --- HOME PAGE ---

const HomePage = ({ onNavigate }: { onNavigate: (page: Page) => void }) => {
    return (
        <PageWrapper>
            <div className="text-center animate-fade-in-down">
                <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-pink-600 to-red-500 text-transparent bg-clip-text mb-4">
                    Gifté X
                </h1>
                <p className="text-xl md:text-2xl text-gray-700 max-w-2xl mx-auto">
                    Create stunning edits and realistic photos with the power of AI.
                </p>
            </div>
            <div className="mt-12 grid md:grid-cols-2 gap-8 w-full max-w-4xl animate-fade-in-up">
                <FeatureCard
                    icon={<EditIcon className="w-12 h-12 text-pink-500" />}
                    title="Image Editor"
                    description="Upload, paste a URL, or use your camera to edit images with simple text prompts."
                    onClick={() => onNavigate('edit')}
                />
                <FeatureCard
                    icon={<StarsIcon className="w-12 h-12 text-red-500" />}
                    title="AI Photo Booth"
                    description="Snap a picture and let our AI instantly generate 5 realistic, imaginative versions!"
                    onClick={() => onNavigate('funny')}
                />
            </div>
             <div className="mt-12 animate-fade-in-up">
              <a href="https://17413-maker.github.io/giftte/index.html" className="bg-white/40 hover:bg-white/60 backdrop-blur-sm text-gray-700 font-semibold py-3 px-6 rounded-full flex items-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg">
                  <BackIcon className="w-5 h-5" />
                  <span>Back to Home</span>
              </a>
            </div>
        </PageWrapper>
    );
};

const FeatureCard = ({ icon, title, description, onClick }: { icon: React.ReactNode, title: string, description: string, onClick: () => void }) => (
    <button onClick={onClick} className="text-left bg-white/60 backdrop-blur-lg rounded-2xl shadow-xl border border-white/30 p-8 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-pink-400">
        <div className="mb-4">{icon}</div>
        <h2 className="text-2xl font-bold text-gray-800 mb-2">{title}</h2>
        <p className="text-gray-600">{description}</p>
    </button>
);


// --- CAMERA CAPTURE COMPONENT ---

const CameraCapture = ({ onCapture, onBack }: { onCapture: (imageData: ImageData) => void, onBack?: () => void }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [isCameraReady, setIsCameraReady] = useState(false);

    useEffect(() => {
        let stream: MediaStream | null = null;
        const startCamera = async () => {
            try {
                if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                    stream = await navigator.mediaDevices.getUserMedia({ video: true });
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                } else {
                     setError("Camera access is not supported by your browser.");
                }
            } catch (err) {
                console.error("Error accessing camera:", err);
                setError("Could not access camera. Please check permissions in your browser settings.");
            }
        };
        startCamera();
        return () => {
            stream?.getTracks().forEach(track => track.stop());
        };
    }, []);

    const handleCapture = () => {
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const context = canvas.getContext('2d');
            context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
            const base64 = canvas.toDataURL('image/jpeg');
            onCapture({ base64, mimeType: 'image/jpeg' });
        }
    };
    
    if (error) {
        return <div className="text-center text-red-600 bg-red-100 p-4 rounded-lg">
            <h3 className="font-bold">Camera Error</h3>
            <p>{error}</p>
            {onBack && <button onClick={onBack} className="mt-4 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-bold py-2 px-4 rounded-lg">Try a different method</button>}
        </div>
    }

    return (
        <div className="flex flex-col items-center gap-4 w-full">
            <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={() => setIsCameraReady(true)} className="w-full h-auto max-h-[400px] rounded-lg shadow-md bg-gray-900"></video>
            <canvas ref={canvasRef} className="hidden"></canvas>
            <button 
                onClick={handleCapture} 
                disabled={!isCameraReady}
                className="w-full bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-all duration-300 disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed"
            >
                <CameraIcon className="w-6 h-6" />
                <span>{isCameraReady ? 'Capture' : 'Starting Camera...'}</span>
            </button>
        </div>
    );
};


// --- AI PHOTO BOOTH PAGE ---
const realisticPhotoPrompts = [
    "A professional headshot for a corporate website. The person is wearing a business suit, with soft lighting, against an out-of-focus office background. High-resolution, DSLR quality.",
    "A candid-style portrait of the person smiling naturally at a modern, bright cafe. The lighting is warm and inviting, like morning sunlight. The background is softly blurred.",
    "An outdoor portrait in a lush park with soft, golden hour lighting. The person looks relaxed and approachable. The background is beautifully out of focus.",
    "A dramatic, high-contrast black and white studio portrait. The lighting should create strong shadows and highlights, emphasizing facial features. The background is a simple dark gray.",
    "A vibrant, creative studio portrait using colorful gel lighting (pinks and blues). The person has a confident and artistic expression. Modern and stylish."
];

const ImagePlaceholderSpinner = () => (
    <div className="w-full h-full flex items-center justify-center">
        <svg className="animate-spin h-8 w-8 text-pink-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    </div>
);

const AIPhotoBoothPage = ({ onBack }: { onBack: () => void }) => {
    const [capturedImage, setCapturedImage] = useState<ImageData | null>(null);
    const [generatedImages, setGeneratedImages] = useState<(string | null)[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleCapture = (imageData: ImageData) => {
        setCapturedImage(imageData);
        generateAIPhotos(imageData);
    };

    const generateAIPhotos = async (imageData: ImageData) => {
        setIsLoading(true);
        setError(null);
        const initialImages = Array(5).fill(null);
        setGeneratedImages(initialImages);

        try {
            const newImages = [...initialImages];
            for (let i = 0; i < realisticPhotoPrompts.length; i++) {
                const prompt = realisticPhotoPrompts[i];
                try {
                    const result = await editImageWithPrompt(imageData.base64, imageData.mimeType, prompt);
                    newImages[i] = result;
                } catch (err) {
                    console.error(`Failed to generate image for prompt: "${prompt}"`, err);
                    newImages[i] = 'error'; // Use a special string to indicate error
                }
                setGeneratedImages([...newImages]); // Update state after each attempt
            }
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
            setError(`An unexpected error occurred during generation: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleReset = () => {
        setCapturedImage(null);
        setGeneratedImages([]);
        setError(null);
    };

    return (
        <PageWrapper>
            <Card className="w-full max-w-6xl relative">
                <BackButton onClick={onBack} />
                <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold">AI Photo Booth</h2>
                    <p className="text-gray-600">{!capturedImage ? "Strike a pose! Let's create something amazing." : "Behold! Your new AI-generated personas."}</p>
                </div>
                {error && <p className="text-center text-red-600 bg-red-100 p-2 rounded-lg mb-4">{error}</p>}
                
                {!capturedImage ? (
                    <div className="max-w-md mx-auto">
                        <CameraCapture onCapture={handleCapture} />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-1 flex flex-col items-center justify-center bg-gray-200/50 rounded-lg p-4">
                            <h3 className="font-bold mb-2">Original</h3>
                            <img src={capturedImage.base64} alt="Original" className="rounded-lg shadow-md w-full" />
                        </div>
                        <div className="md:col-span-2 grid grid-cols-2 lg:grid-cols-3 gap-4">
                            {generatedImages.map((src, index) => (
                                <div key={index} className="relative aspect-square bg-gray-200/50 rounded-lg shadow-inner flex items-center justify-center overflow-hidden">
                                    {src === 'error' ? (
                                        <div className="flex flex-col items-center text-red-500">
                                            <ErrorIcon />
                                            <span className="text-xs mt-1 font-semibold">Failed</span>
                                        </div>
                                    ) : src ? (
                                        <img src={src} alt={`AI version ${index + 1}`} className="w-full h-full object-cover rounded-lg shadow-md animate-fade-in" />
                                    ) : (
                                        <ImagePlaceholderSpinner />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
                 {capturedImage && (
                    <div className="text-center mt-6">
                        <button onClick={handleReset} disabled={isLoading} className="bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-bold py-2 px-6 rounded-lg transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed">Start Over</button>
                    </div>
                )}
            </Card>
        </PageWrapper>
    );
};


// --- EDIT IMAGE PAGE ---

const EditImagePage = ({ onBack }: { onBack: () => void }) => {
  const [originalImage, setOriginalImage] = useState<ImageData | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [inputMethod, setInputMethod] = useState<InputMethod>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setOriginalImage(null);
    setEditedImage(null);
    setError(null);
  };
  
  const handleImageUpload = useCallback(async (file: File) => {
    if (file.size > 4 * 1024 * 1024) { // 4MB limit
        setError('Image size must be less than 4MB.');
        return;
    }
    try {
        const base64 = await fileToBase64(file);
        const imageData = { base64, mimeType: file.type };
        setOriginalImage(imageData);
        setEditedImage(null);
        setError(null);
    } catch (err) {
        setError('Failed to read the image file.');
        console.error(err);
    }
  }, []);

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) handleImageUpload(file);
  };

  const handleUrlFetch = useCallback(async () => {
      if (!imageUrl.trim()) {
          setError("Please enter an image URL.");
          return;
      }
      setIsLoading(true);
      setError(null);
      resetState();
      try {
          // Note: Using a CORS proxy for client-side fetching to avoid common issues.
          // This is a free, public proxy for demonstration purposes.
          const proxyUrl = 'https://cors-anywhere.herokuapp.com/';
          const response = await fetch(proxyUrl + imageUrl);
          if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);
          const blob = await response.blob();
          const reader = new FileReader();
          reader.onloadend = () => {
              const imageData = { base64: reader.result as string, mimeType: blob.type };
              setOriginalImage(imageData);
              setIsLoading(false);
          };
          reader.onerror = () => { throw new Error('Failed to read fetched image.'); };
          reader.readAsDataURL(blob);
      } catch (err) {
          setError("Could not fetch image from URL. This may be due to browser security restrictions (CORS). Please try a different URL or download the image and upload it directly.");
          setIsLoading(false);
      }
  }, [imageUrl]);

  const handleCameraCapture = (imageData: ImageData) => {
      setOriginalImage(imageData);
      setEditedImage(null);
      setError(null);
  };

  const handleGenerateClick = useCallback(async () => {
    if (!originalImage) {
      setError('Please provide an image first.');
      return;
    }
    if (!prompt.trim()) {
        setError('Please enter an editing prompt.');
        return;
    }
    
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const result = await editImageWithPrompt(originalImage.base64, originalImage.mimeType, prompt);
      setEditedImage(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, prompt]);

  return (
    <PageWrapper>
      <Card className="w-full max-w-6xl relative">
        <BackButton onClick={onBack} />
        <div className="text-center mb-6">
            <h2 className="text-3xl font-bold">Image Editor</h2>
            <p className="text-gray-600">Use a prompt to transform your image.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-start">
            {/* Left Column: Input */}
            <div className="flex flex-col gap-4">
                <div className="flex justify-center bg-gray-200/50 p-1 rounded-lg">
                    {(['upload', 'url', 'camera'] as InputMethod[]).map(method => (
                        <button key={method} onClick={() => { setInputMethod(method); resetState(); }} className={`w-full capitalize font-semibold py-2 rounded-md transition-colors ${inputMethod === method ? 'bg-white shadow' : 'hover:bg-white/50'}`}>{method}</button>
                    ))}
                </div>
                <div className="aspect-square bg-gray-200/50 rounded-lg flex items-center justify-center p-4">
                    {!originalImage && inputMethod === 'upload' && 
                        <button onClick={() => fileInputRef.current?.click()} className="w-full h-full flex flex-col items-center justify-center text-gray-600 border-2 border-dashed border-gray-400 rounded-lg hover:border-pink-500 hover:text-pink-500 transition-colors duration-300">
                            <UploadIcon className="h-12 w-12 mb-2" />
                            <span className="font-semibold">Click to upload image</span>
                        </button>
                    }
                    {!originalImage && inputMethod === 'url' &&
                        <div className="w-full flex flex-col gap-2">
                             <input type="text" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="Paste image URL here..." className="w-full bg-white border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-pink-500"/>
                             <button onClick={handleUrlFetch} disabled={isLoading} className="bg-pink-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-pink-600 disabled:bg-gray-400">Fetch Image</button>
                        </div>
                    }
                    {!originalImage && inputMethod === 'camera' && <CameraCapture onCapture={handleCameraCapture} onBack={() => setInputMethod('upload')}/>}

                    {originalImage && <img src={originalImage.base64} alt="Original" className="max-w-full max-h-full object-contain rounded-lg"/>}
                </div>
                {originalImage && <button onClick={resetState} className="text-sm text-gray-600 hover:text-pink-600">Use a different image</button>}
            </div>

            {/* Right Column: Output */}
            <div className="flex flex-col gap-4">
                <div className="w-full relative">
                    <SparklesIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500"/>
                    <input type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder='e.g., "Add a retro filter"' className="w-full bg-white border border-gray-300 rounded-lg py-3 pl-10 pr-4 text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-pink-500" disabled={isLoading || !originalImage}/>
                </div>
                 <button onClick={handleGenerateClick} disabled={isLoading || !originalImage || !prompt.trim()} className="w-full bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-colors duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5">
                    <SparklesIcon className="h-5 w-5"/>
                    <span>Generate</span>
                </button>
                <div className="aspect-square bg-gray-200/50 rounded-lg flex items-center justify-center p-4 relative">
                    {isLoading && <Spinner text="Generating your vision..." />}
                    {editedImage && <img src={editedImage} alt="Edited" className="max-w-full max-h-full object-contain rounded-lg"/>}
                    {!editedImage && !isLoading && <div className="text-gray-600 text-center"><SparklesIcon className="h-12 w-12 mx-auto mb-2" /><p>Your edited image will appear here.</p></div>}
                </div>
            </div>
        </div>

        <input type="file" ref={fileInputRef} onChange={handleImageChange} className="hidden" accept="image/png, image/jpeg, image/webp" />
        {error && <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg z-50" role="alert"><p><span className="font-bold">Error:</span> {error}</p></div>}
      </Card>
    </PageWrapper>
  );
};


// --- MAIN APP ROUTER ---
export default function App() {
    const [page, setPage] = useState<Page>('home');

    const handleNavigateHome = () => {
        setPage('home');
    };

    const renderPage = () => {
        switch (page) {
            case 'edit':
                return <EditImagePage onBack={handleNavigateHome} />;
            case 'funny':
                return <AIPhotoBoothPage onBack={handleNavigateHome} />;
            case 'home':
            default:
                return <HomePage onNavigate={setPage} />;
        }
    };

    return (
        <div className="relative min-h-screen pb-16">
            <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10">
                 <button 
                    onClick={handleNavigateHome} 
                    disabled={page === 'home'} 
                    className="text-2xl font-bold text-pink-600 tracking-tight disabled:cursor-default hover:opacity-80 transition-opacity disabled:hover:opacity-100"
                 >
                     Gifté X
                 </button>
            </header>
            <main>
                {renderPage()}
            </main>
            <footer className="absolute bottom-0 left-0 right-0 text-center py-4 text-gray-500 text-sm">
                Made by Aditya Tomar of class 9G
            </footer>
        </div>
    );
}