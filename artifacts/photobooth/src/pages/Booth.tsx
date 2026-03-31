import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { usePhotobooth, FrameStyle } from '@/context/PhotoboothContext';
import { Button } from '@/components/ui/button';
import { Camera, X } from 'lucide-react';

const FRAME_OPTIONS: { id: FrameStyle; label: string; class: string }[] = [
  { id: 'classic', label: 'Classic White', class: 'bg-white border-8 border-white shadow-md' },
  { id: 'noir', label: 'Dark Noir', class: 'bg-zinc-900 border-8 border-zinc-900 shadow-md' },
  { id: 'pastel', label: 'Pastel Pink', class: 'bg-pink-100 border-8 border-pink-100 shadow-md' },
  { id: 'gold', label: 'Vintage Gold', class: 'bg-amber-100 border-8 border-amber-500 shadow-md' },
  { id: 'none', label: 'No Frame', class: 'bg-transparent' }
];

export default function Booth() {
  const [, setLocation] = useLocation();
  const { photos, addPhoto, clearPhotos, selectedFrame, setSelectedFrame } = usePhotobooth();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCounting, setIsCounting] = useState(false);
  const [count, setCount] = useState(3);
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const SHOTS_TOTAL = 4;

  const startCamera = useCallback(async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 1280, height: 960 },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera access denied:", err);
      setError("Camera access is required to use the photobooth.");
    }
  }, []);

  useEffect(() => {
    clearPhotos();
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const takePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    // We want a square crop from the center of the video
    const size = Math.min(video.videoWidth, video.videoHeight);
    canvas.width = size;
    canvas.height = size;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const startX = (video.videoWidth - size) / 2;
    const startY = (video.videoHeight - size) / 2;
    
    // Mirror the image
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    
    ctx.drawImage(video, startX, startY, size, size, 0, 0, size, size);
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    addPhoto(dataUrl);
    
    // Trigger flash effect
    setFlash(true);
    setTimeout(() => setFlash(false), 150);
  }, [addPhoto]);

  const startSequence = () => {
    if (photos.length >= SHOTS_TOTAL) return;
    setIsCounting(true);
    setCount(3);
  };

  useEffect(() => {
    if (!isCounting) return;
    
    if (count > 0) {
      const timer = setTimeout(() => setCount(c => c - 1), 1000);
      return () => clearTimeout(timer);
    } else if (count === 0) {
      takePhoto();
      setIsCounting(false);
      
      // If we haven't reached total shots, start next countdown shortly
      if (photos.length + 1 < SHOTS_TOTAL) {
        setTimeout(() => {
          setIsCounting(true);
          setCount(3);
        }, 1000);
      } else {
        // We're done, go to preview
        setTimeout(() => {
          if (stream) {
            stream.getTracks().forEach(track => track.stop());
          }
          setLocation('/preview');
        }, 1000);
      }
    }
  }, [isCounting, count, photos.length, takePhoto, stream, setLocation]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4 text-center">
        <div className="max-w-md space-y-4">
          <p className="text-destructive font-medium">{error}</p>
          <Button onClick={() => setLocation('/')}>Back Home</Button>
        </div>
      </div>
    );
  }

  const currentFrameClass = FRAME_OPTIONS.find(f => f.id === selectedFrame)?.class || '';

  return (
    <div className="min-h-screen bg-grain bg-background flex flex-col md:flex-row">
      <AnimatePresence>
        {flash && (
          <motion.div 
            className="fixed inset-0 bg-white z-50 pointer-events-none"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          />
        )}
      </AnimatePresence>

      {/* Main Booth Area */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
        <Button 
          variant="ghost" 
          size="icon" 
          className="absolute top-6 left-6 rounded-full"
          onClick={() => {
            if (stream) stream.getTracks().forEach(track => track.stop());
            setLocation('/');
          }}
        >
          <X className="w-6 h-6" />
        </Button>

        <div className={`relative overflow-hidden transition-all duration-300 ${currentFrameClass} max-w-2xl w-full aspect-square md:w-[60vh] md:h-[60vh]`}>
          <video 
            ref={videoRef}
            autoPlay 
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
          
          <AnimatePresence>
            {isCounting && count > 0 && (
              <motion.div 
                key={count}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.5 }}
                className="absolute inset-0 flex items-center justify-center text-white text-9xl font-serif drop-shadow-[0_0_15px_rgba(0,0,0,0.5)] z-10"
              >
                {count}
              </motion.div>
            )}
          </AnimatePresence>
          
          {photos.length >= SHOTS_TOTAL && !isCounting && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-2xl font-serif backdrop-blur-sm z-10">
              Processing...
            </div>
          )}
        </div>

        <div className="mt-12 flex flex-col items-center gap-6">
          {!isCounting && photos.length === 0 && (
            <div className="flex gap-2 p-1 bg-secondary rounded-full overflow-hidden">
              {FRAME_OPTIONS.map(frame => (
                <button
                  key={frame.id}
                  onClick={() => setSelectedFrame(frame.id)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    selectedFrame === frame.id 
                      ? 'bg-white shadow-sm text-foreground' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {frame.label}
                </button>
              ))}
            </div>
          )}

          <Button 
            size="lg" 
            className="rounded-full px-12 py-8 text-xl group overflow-hidden relative shadow-lg"
            onClick={startSequence}
            disabled={isCounting || photos.length >= SHOTS_TOTAL}
          >
            <span className="relative z-10 flex items-center gap-2">
              <Camera className="w-6 h-6" />
              {photos.length > 0 ? `Continuing (${photos.length}/${SHOTS_TOTAL})` : 'Start Booth'}
            </span>
            <div className="absolute inset-0 bg-primary-foreground/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          </Button>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Live Strip Preview */}
      <div className="w-full md:w-64 bg-card border-l flex flex-col p-6 shadow-xl z-20">
        <h3 className="font-serif text-lg text-center mb-6 text-muted-foreground">Your Strip</h3>
        <div className={`flex flex-row md:flex-col gap-2 p-2 ${currentFrameClass} mx-auto w-full max-w-[200px]`}>
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="aspect-square bg-muted/50 w-full overflow-hidden">
              {photos[index] && (
                <motion.img 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={photos[index]} 
                  alt={`Shot ${index + 1}`} 
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
