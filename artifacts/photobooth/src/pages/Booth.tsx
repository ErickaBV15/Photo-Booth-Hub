import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { usePhotobooth, FrameStyle, AspectRatio, TimerDuration } from '@/context/PhotoboothContext';
import { Button } from '@/components/ui/button';
import { Camera, X, Check, RotateCcw } from 'lucide-react';

const FRAME_OPTIONS: { id: FrameStyle; label: string; preview: string }[] = [
  { id: 'classic', label: 'Classic', preview: 'bg-white border-4 border-white' },
  { id: 'pastel-pink', label: 'Pink', preview: 'bg-pink-200 border-4 border-pink-300' },
  { id: 'pastel-blue', label: 'Blue', preview: 'bg-blue-100 border-4 border-blue-200' },
  { id: 'gold', label: 'Gold', preview: 'bg-amber-100 border-4 border-amber-400' },
  { id: 'noir', label: 'Noir', preview: 'bg-zinc-900 border-4 border-zinc-700' },
  { id: 'polka', label: 'Polka', preview: 'bg-white border-4 border-rose-200' },
  { id: 'film', label: 'Film', preview: 'bg-zinc-800 border-4 border-zinc-600' },
  { id: 'none', label: 'None', preview: 'bg-transparent border-4 border-dashed border-gray-200' },
];

const RATIO_OPTIONS: { id: AspectRatio; label: string; class: string }[] = [
  { id: '1:1', label: '1:1', class: 'aspect-square' },
  { id: '4:3', label: '4:3', class: 'aspect-[4/3]' },
  { id: '16:9', label: '16:9', class: 'aspect-video' },
  { id: '9:16', label: '9:16', class: 'aspect-[9/16]' },
];

const TIMER_OPTIONS: { value: TimerDuration; label: string }[] = [
  { value: 0, label: 'Instant' },
  { value: 3, label: '3 sec' },
  { value: 5, label: '5 sec' },
];

type BoothPhase = 'setup' | 'counting' | 'flash' | 'reviewing' | 'done';

const SHOTS_TOTAL = 4;

function playBeep(freq: number, duration = 0.12, volume = 0.25) {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration + 0.05);
  } catch {
    // Audio not available
  }
}

function playShutterSound() {
  try {
    const ctx = new AudioContext();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.value = 0.35;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {
    // Audio not available
  }
}

export default function Booth() {
  const [, setLocation] = useLocation();
  const {
    photos, addPhoto, clearPhotos,
    selectedFrame, setSelectedFrame,
    aspectRatio, setAspectRatio,
    timerDuration, setTimerDuration,
    cameraPermission,
  } = usePhotobooth();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [phase, setPhase] = useState<BoothPhase>('setup');
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentShotIndex = photos.length;

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const ratioMap: Record<AspectRatio, { width: number; height: number }> = {
        '1:1': { width: 1080, height: 1080 },
        '4:3': { width: 1280, height: 960 },
        '16:9': { width: 1280, height: 720 },
        '9:16': { width: 720, height: 1280 },
      };
      const dims = ratioMap[aspectRatio];
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', ...dims },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setError('Camera access is required to use the photobooth. Please allow camera access and try again.');
    }
  }, [aspectRatio]);

  useEffect(() => {
    clearPhotos();
    startCamera();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;

    const [wRatio, hRatio] = aspectRatio.split(':').map(Number);
    const targetRatio = wRatio / hRatio;
    const videoRatio = video.videoWidth / video.videoHeight;

    let srcW: number, srcH: number, srcX: number, srcY: number;
    if (videoRatio > targetRatio) {
      srcH = video.videoHeight;
      srcW = srcH * targetRatio;
      srcX = (video.videoWidth - srcW) / 2;
      srcY = 0;
    } else {
      srcW = video.videoWidth;
      srcH = srcW / targetRatio;
      srcX = 0;
      srcY = (video.videoHeight - srcH) / 2;
    }

    canvas.width = srcW;
    canvas.height = srcH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);
    return canvas.toDataURL('image/jpeg', 0.92);
  }, [aspectRatio]);

  const triggerCapture = useCallback(() => {
    const dataUrl = captureFrame();
    if (!dataUrl) return;

    setFlash(true);
    playShutterSound();
    setTimeout(() => setFlash(false), 200);
    setPendingPhoto(dataUrl);
    setPhase('reviewing');
  }, [captureFrame]);

  const startCountdown = useCallback(() => {
    if (timerDuration === 0) {
      setPhase('counting');
      setCount(0);
      setTimeout(() => triggerCapture(), 80);
      return;
    }
    setPhase('counting');
    setCount(timerDuration);
  }, [timerDuration, triggerCapture]);

  useEffect(() => {
    if (phase !== 'counting' || count <= 0) return;
    playBeep(count === 1 ? 1200 : 800, 0.12, 0.2);
    const t = setTimeout(() => {
      if (count === 1) {
        triggerCapture();
      } else {
        setCount(c => c - 1);
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [phase, count, triggerCapture]);

  const keepPhoto = () => {
    if (!pendingPhoto) return;
    addPhoto(pendingPhoto);
    setPendingPhoto(null);
    const newCount = photos.length + 1;
    if (newCount >= SHOTS_TOTAL) {
      setPhase('done');
      stopCamera();
      setTimeout(() => setLocation('/preview'), 700);
    } else {
      setPhase('counting');
      setCount(timerDuration === 0 ? 0 : timerDuration);
      if (timerDuration === 0) {
        setTimeout(() => triggerCapture(), 80);
      }
    }
  };

  const retakePhoto = () => {
    setPendingPhoto(null);
    startCountdown();
  };

  const handleStart = () => {
    if (phase !== 'setup') return;
    startCountdown();
  };

  const ratioClass = RATIO_OPTIONS.find(r => r.id === aspectRatio)?.class || 'aspect-square';

  const frameContainerClass = (() => {
    switch (selectedFrame) {
      case 'classic': return 'bg-white p-3 shadow-xl';
      case 'pastel-pink': return 'bg-pink-200 p-3 shadow-xl';
      case 'pastel-blue': return 'bg-blue-100 p-3 shadow-xl';
      case 'gold': return 'bg-amber-100 p-4 border-4 border-amber-400 shadow-xl';
      case 'noir': return 'bg-zinc-900 p-3 shadow-xl';
      case 'polka': return 'polka-dots p-3 shadow-xl';
      case 'film': return 'film-strip p-3 shadow-xl';
      default: return '';
    }
  })();

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4 text-center">
        <div className="max-w-md space-y-4 bg-white/80 rounded-3xl p-10 shadow-lg">
          <p className="text-rose-500 font-medium">{error}</p>
          <Button variant="outline" onClick={() => setLocation('/')}>Back to Home</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen booth-bg flex flex-col xl:flex-row">
      {/* Flash overlay */}
      <AnimatePresence>
        {flash && (
          <motion.div
            className="fixed inset-0 bg-white z-50 pointer-events-none"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0.9 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      {/* Main camera area */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-5 relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-5 left-5 rounded-full bg-white/60 hover:bg-white/90 shadow"
          onClick={() => { stopCamera(); setLocation('/'); }}
        >
          <X className="w-5 h-5" />
        </Button>

        {/* Shot counter */}
        <div className="flex gap-2 mt-8 xl:mt-0">
          {Array.from({ length: SHOTS_TOTAL }).map((_, i) => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                i < photos.length
                  ? 'bg-rose-400 scale-110'
                  : i === photos.length && phase !== 'setup'
                    ? 'bg-rose-300 animate-pulse'
                    : 'bg-rose-100'
              }`}
            />
          ))}
        </div>

        {/* Camera frame */}
        <div className={`relative overflow-hidden w-full max-w-lg ${frameContainerClass}`}>
          <div className={`relative overflow-hidden ${ratioClass} w-full`}>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />

            {/* Aspect ratio guide overlay */}
            <div className="absolute inset-0 pointer-events-none border-2 border-white/20" />

            {/* Countdown number */}
            <AnimatePresence>
              {phase === 'counting' && count > 0 && (
                <motion.div
                  key={count}
                  initial={{ opacity: 0, scale: 2 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="absolute inset-0 flex items-center justify-center z-10"
                >
                  <span className="text-white text-[10rem] font-serif font-bold drop-shadow-[0_4px_20px_rgba(0,0,0,0.6)] leading-none">
                    {count}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Done overlay */}
            {phase === 'done' && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10 backdrop-blur-sm">
                <p className="text-white text-2xl font-serif">All done!</p>
              </div>
            )}
          </div>
        </div>

        {/* Controls */}
        <div className="w-full max-w-lg space-y-4">
          {phase === 'setup' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-3">
              {/* Timer */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground w-14 text-right">Timer</span>
                <div className="flex gap-1 bg-white/70 rounded-full p-1 shadow-sm">
                  {TIMER_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setTimerDuration(opt.value)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                        timerDuration === opt.value
                          ? 'bg-rose-400 text-white shadow'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Aspect ratio */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground w-14 text-right">Ratio</span>
                <div className="flex gap-1 bg-white/70 rounded-full p-1 shadow-sm">
                  {RATIO_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => setAspectRatio(opt.id)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                        aspectRatio === opt.id
                          ? 'bg-purple-400 text-white shadow'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Frame */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground w-14 text-right">Frame</span>
                <div className="flex gap-1.5 flex-wrap">
                  {FRAME_OPTIONS.map(f => (
                    <button
                      key={f.id}
                      onClick={() => setSelectedFrame(f.id)}
                      title={f.label}
                      className={`w-8 h-8 rounded-full transition-all border-2 ${f.preview} ${
                        selectedFrame === f.id ? 'scale-125 ring-2 ring-rose-400 ring-offset-1' : ''
                      }`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Start / reviewing buttons */}
          <div className="flex justify-center gap-3">
            {phase === 'setup' && (
              <Button
                size="lg"
                onClick={handleStart}
                className="rounded-full px-10 py-6 text-lg bg-rose-400 hover:bg-rose-500 text-white border-0 shadow-lg"
              >
                <Camera className="w-5 h-5 mr-2" />
                Start ({currentShotIndex}/{SHOTS_TOTAL})
              </Button>
            )}

            {phase === 'reviewing' && pendingPhoto && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-3 w-full"
              >
                <div className={`relative overflow-hidden w-48 mx-auto ${ratioClass} ${frameContainerClass}`}>
                  <img src={pendingPhoto} alt="Preview" className="w-full h-full object-cover" />
                </div>
                <p className="text-sm text-muted-foreground">Photo {currentShotIndex + 1} of {SHOTS_TOTAL} — keep or retake?</p>
                <div className="flex gap-3">
                  <Button
                    onClick={retakePhoto}
                    variant="outline"
                    className="rounded-full px-6 py-5 border-rose-200 text-rose-500 hover:bg-rose-50"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" /> Retake
                  </Button>
                  <Button
                    onClick={keepPhoto}
                    className="rounded-full px-6 py-5 bg-emerald-400 hover:bg-emerald-500 text-white border-0 shadow-md"
                  >
                    <Check className="w-4 h-4 mr-2" /> Keep it
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Live strip sidebar */}
      <div className="xl:w-56 w-full bg-white/60 backdrop-blur-md border-t xl:border-t-0 xl:border-l border-rose-100 flex flex-col items-center py-6 px-4 gap-4 shadow-inner">
        <p className="font-serif text-sm text-muted-foreground tracking-wide">Your Strip</p>
        <div className={`flex xl:flex-col flex-row gap-2 w-full max-w-[160px] xl:max-w-full ${frameContainerClass}`}>
          {Array.from({ length: SHOTS_TOTAL }).map((_, i) => (
            <div
              key={i}
              className={`${ratioClass} w-full bg-rose-50 overflow-hidden rounded-sm`}
            >
              {photos[i] ? (
                <motion.img
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  src={photos[i]}
                  alt={`Shot ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-rose-200 text-2xl font-serif">
                  {i + 1}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
