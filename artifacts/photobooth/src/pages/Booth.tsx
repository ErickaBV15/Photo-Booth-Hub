import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { usePhotobooth, FrameStyle, AspectRatio, TimerDuration, FilterStyle } from '@/context/PhotoboothContext';
import { Button } from '@/components/ui/button';
import {
  Camera, X, Check, RotateCcw, Timer, Layers, Sliders, Frame,
} from 'lucide-react';

// ─── Options ──────────────────────────────────────────────────────────────────

const TIMER_OPTIONS: { value: TimerDuration; label: string }[] = [
  { value: 0, label: '0s' },
  { value: 3, label: '3s' },
  { value: 5, label: '5s' },
  { value: 10, label: '10s' },
];

const RATIO_OPTIONS: { id: AspectRatio; label: string; ratioClass: string; icon: string }[] = [
  { id: '1:1', label: '1 : 1', ratioClass: 'aspect-square', icon: '■' },
  { id: '4:3', label: '4 : 3', ratioClass: 'aspect-[4/3]', icon: '▬' },
  { id: '16:9', label: '16 : 9', ratioClass: 'aspect-video', icon: '▬' },
  { id: '9:16', label: '9 : 16', ratioClass: 'aspect-[9/16]', icon: '▮' },
];

const FILTER_OPTIONS: { id: FilterStyle; label: string; css: string }[] = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'bw', label: 'B & W', css: 'grayscale(100%) contrast(115%)' },
  { id: 'warm', label: 'Warm', css: 'sepia(35%) saturate(120%) brightness(108%)' },
  { id: 'cool', label: 'Cool', css: 'hue-rotate(180deg) saturate(110%) contrast(105%)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(160%) contrast(112%)' },
  { id: 'fade', label: 'Faded', css: 'opacity(85%) contrast(88%) brightness(118%)' },
];

const FRAME_OPTIONS: { id: FrameStyle; label: string; bg: string; border: string }[] = [
  { id: 'classic', label: 'Classic', bg: '#fff', border: '#e5e7eb' },
  { id: 'pastel-pink', label: 'Pink', bg: '#fce7f3', border: '#f9a8d4' },
  { id: 'pastel-blue', label: 'Blue', bg: '#dbeafe', border: '#93c5fd' },
  { id: 'gold', label: 'Gold', bg: '#fef3c7', border: '#f59e0b' },
  { id: 'noir', label: 'Noir', bg: '#18181b', border: '#52525b' },
  { id: 'polka', label: 'Polka', bg: '#fff0f5', border: '#fbb6ce' },
  { id: 'film', label: 'Film', bg: '#27272a', border: '#71717a' },
  { id: 'none', label: 'None', bg: 'transparent', border: '#d1d5db' },
];

type BoothPhase = 'setup' | 'counting' | 'reviewing' | 'done';
type PanelTab = 'grid' | 'filters' | 'frames' | null;

const SHOTS_TOTAL = 4;

// ─── Audio ────────────────────────────────────────────────────────────────────

function createAudioCtx() {
  return new (window.AudioContext || (window as any).webkitAudioContext)();
}

function playCountdownBeep(number: number) {
  try {
    const ctx = createAudioCtx();
    const isLast = number === 1;
    const freq = isLast ? 1046 : 523; // C6 (last) or C5 (normal)
    const duration = isLast ? 0.5 : 0.25;

    // Fundamental oscillator
    const osc = ctx.createOscillator();
    const envGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    envGain.gain.setValueAtTime(0, ctx.currentTime);
    envGain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.008);
    envGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    // 2nd partial for warmth (bell-like)
    const osc2 = ctx.createOscillator();
    const envGain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.76, ctx.currentTime);
    envGain2.gain.setValueAtTime(0, ctx.currentTime);
    envGain2.gain.linearRampToValueAtTime(0.10, ctx.currentTime + 0.008);
    envGain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration * 0.4);

    // Slight reverb-like tail using delay
    const delay = ctx.createDelay(0.3);
    delay.delayTime.value = 0.06;
    const delayGain = ctx.createGain();
    delayGain.gain.value = 0.18;

    osc.connect(envGain);
    osc2.connect(envGain2);
    envGain.connect(ctx.destination);
    envGain2.connect(ctx.destination);
    envGain.connect(delay);
    delay.connect(delayGain);
    delayGain.connect(ctx.destination);

    const end = ctx.currentTime + duration + 0.1;
    osc.start(ctx.currentTime);
    osc.stop(end);
    osc2.start(ctx.currentTime);
    osc2.stop(end);

    setTimeout(() => ctx.close(), (duration + 0.3) * 1000);
  } catch {
    // Audio unavailable
  }
}

function playShutterSound() {
  try {
    const ctx = createAudioCtx();
    const sampleRate = ctx.sampleRate;

    // Mechanical click: short white noise burst + low thud
    const clickBuf = ctx.createBuffer(1, Math.floor(sampleRate * 0.04), sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickData.length; i++) {
      clickData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / clickData.length, 3);
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const clickGain = ctx.createGain();
    clickGain.gain.value = 0.6;
    clickSrc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickSrc.start(ctx.currentTime);

    // Low mechanical thud
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(140, ctx.currentTime);
    thudOsc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.08);
    thudGain.gain.setValueAtTime(0.5, ctx.currentTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    thudOsc.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(ctx.currentTime);
    thudOsc.stop(ctx.currentTime + 0.15);

    setTimeout(() => ctx.close(), 300);
  } catch {
    // Audio unavailable
  }
}

// ─── Frame CSS helper ─────────────────────────────────────────────────────────

function getFrameContainerClass(frame: FrameStyle) {
  switch (frame) {
    case 'classic':     return 'bg-white p-3 shadow-xl';
    case 'pastel-pink': return 'bg-pink-100 p-3 shadow-xl';
    case 'pastel-blue': return 'bg-blue-100 p-3 shadow-xl';
    case 'gold':        return 'bg-amber-100 p-4 border-[3px] border-amber-400 shadow-xl';
    case 'noir':        return 'bg-zinc-900 p-3 shadow-xl';
    case 'polka':       return 'polka-dots p-3 shadow-xl';
    case 'film':        return 'film-strip p-3 shadow-xl';
    default:            return '';
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Booth() {
  const [, setLocation] = useLocation();
  const {
    photos, addPhoto, clearPhotos,
    selectedFrame, setSelectedFrame,
    selectedFilter, setSelectedFilter,
    aspectRatio, setAspectRatio,
    timerDuration, setTimerDuration,
  } = usePhotobooth();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [phase, setPhase] = useState<BoothPhase>('setup');
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<PanelTab>(null);

  const currentShotIndex = photos.length;
  const ratioClass = RATIO_OPTIONS.find(r => r.id === aspectRatio)?.ratioClass ?? 'aspect-square';
  const frameClass = getFrameContainerClass(selectedFrame);
  const filterCss = FILTER_OPTIONS.find(f => f.id === selectedFilter)?.css ?? 'none';

  // ── Camera ────────────────────────────────────────────────────────────────

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setError('Camera access is required. Please allow camera access and refresh.');
    }
  }, []);

  useEffect(() => {
    clearPhotos();
    startCamera();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Capture ───────────────────────────────────────────────────────────────

  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return null;

    const [wR, hR] = aspectRatio.split(':').map(Number);
    const targetRatio = wR / hR;
    const videoRatio = video.videoWidth / video.videoHeight;

    let srcW: number, srcH: number, srcX: number, srcY: number;
    if (videoRatio > targetRatio) {
      srcH = video.videoHeight; srcW = srcH * targetRatio;
      srcX = (video.videoWidth - srcW) / 2; srcY = 0;
    } else {
      srcW = video.videoWidth; srcH = srcW / targetRatio;
      srcX = 0; srcY = (video.videoHeight - srcH) / 2;
    }

    canvas.width = srcW; canvas.height = srcH;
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
    setTimeout(() => setFlash(false), 220);
    setPendingPhoto(dataUrl);
    setPhase('reviewing');
  }, [captureFrame]);

  const startCountdown = useCallback(() => {
    if (timerDuration === 0) {
      setPhase('counting');
      setTimeout(() => triggerCapture(), 80);
      return;
    }
    setPhase('counting');
    setCount(timerDuration);
  }, [timerDuration, triggerCapture]);

  useEffect(() => {
    if (phase !== 'counting' || count <= 0) return;
    playCountdownBeep(count);
    const t = setTimeout(() => {
      if (count === 1) triggerCapture();
      else setCount(c => c - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [phase, count, triggerCapture]);

  // ── Keep / Retake ─────────────────────────────────────────────────────────

  const keepPhoto = () => {
    if (!pendingPhoto) return;
    addPhoto(pendingPhoto);
    setPendingPhoto(null);
    const next = photos.length + 1;
    if (next >= SHOTS_TOTAL) {
      setPhase('done');
      stopCamera();
      setTimeout(() => setLocation('/preview'), 700);
    } else {
      startCountdown();
    }
  };

  const retakePhoto = () => { setPendingPhoto(null); startCountdown(); };

  const handleStart = () => { if (phase === 'setup') startCountdown(); };

  const togglePanel = (tab: PanelTab) =>
    setActivePanel(prev => prev === tab ? null : tab);

  // ── Error state ───────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="text-center space-y-4 bg-white/80 rounded-3xl p-10 shadow-lg max-w-sm">
          <p className="text-rose-500 font-medium">{error}</p>
          <Button variant="outline" onClick={() => setLocation('/')}>Back to Home</Button>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="h-screen booth-bg flex flex-col overflow-hidden">

      {/* ── Flash ── */}
      <AnimatePresence>
        {flash && (
          <motion.div
            className="fixed inset-0 bg-white z-50 pointer-events-none"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
          />
        )}
      </AnimatePresence>

      {/* ── TOP BAR ── */}
      <div className="shrink-0 flex items-center justify-between px-5 pt-4 pb-2 gap-4">
        {/* Back */}
        <button
          onClick={() => { stopCamera(); setLocation('/'); }}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" /> Exit
        </button>

        {/* Timer pills — matches the reference image */}
        <div className="flex items-center gap-2">
          {TIMER_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => phase === 'setup' && setTimerDuration(opt.value)}
              disabled={phase !== 'setup'}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all select-none ${
                timerDuration === opt.value
                  ? 'border-foreground bg-white shadow-md text-foreground scale-105'
                  : 'border-border bg-white/60 text-muted-foreground hover:border-foreground/40 hover:bg-white/80'
              } ${phase !== 'setup' ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <Timer className="w-4 h-4 shrink-0" />
              {opt.label}
            </button>
          ))}
        </div>

        {/* Shot progress dots */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: SHOTS_TOTAL }).map((_, i) => (
            <div
              key={i}
              className={`rounded-full transition-all duration-300 ${
                i < photos.length
                  ? 'w-3 h-3 bg-rose-400'
                  : i === photos.length && phase === 'counting'
                    ? 'w-3 h-3 bg-rose-300 animate-pulse'
                    : 'w-2.5 h-2.5 bg-rose-100'
              }`}
            />
          ))}
        </div>
      </div>

      {/* ── MAIN AREA ── */}
      <div className="flex-1 flex min-h-0 gap-0">

        {/* Left panel: icon cards + expanded panel */}
        <div className="flex shrink-0">
          {/* Icon sidebar */}
          <div className="flex flex-col gap-3 p-3 pt-4">
            {([
              { id: 'grid' as PanelTab, icon: Layers, label: 'Grid' },
              { id: 'filters' as PanelTab, icon: Sliders, label: 'Filters' },
              { id: 'frames' as PanelTab, icon: Frame, label: 'Frames' },
            ] as const).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => togglePanel(id)}
                className={`flex flex-col items-center gap-1.5 w-16 py-3 rounded-2xl text-xs font-medium transition-all border ${
                  activePanel === id
                    ? 'bg-white shadow-md border-rose-200 text-rose-500'
                    : 'bg-white/50 border-transparent text-muted-foreground hover:bg-white/80 hover:border-border'
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </button>
            ))}
          </div>

          {/* Expanded panel */}
          <AnimatePresence>
            {activePanel && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 200, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="overflow-hidden shrink-0"
              >
                <div className="w-[200px] h-full bg-white/70 backdrop-blur-md border-r border-rose-100 p-4 flex flex-col gap-3 overflow-y-auto">

                  {activePanel === 'grid' && (
                    <>
                      <p className="text-xs font-semibold text-foreground mb-1">Aspect Ratio</p>
                      {RATIO_OPTIONS.map(opt => (
                        <button
                          key={opt.id}
                          onClick={() => setAspectRatio(opt.id)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                            aspectRatio === opt.id
                              ? 'bg-purple-50 border-purple-300 text-purple-600'
                              : 'bg-white/60 border-border text-muted-foreground hover:bg-white hover:border-purple-200'
                          }`}
                        >
                          <div className={`shrink-0 bg-current rounded-sm opacity-60 ${
                            opt.id === '1:1' ? 'w-5 h-5' :
                            opt.id === '4:3' ? 'w-6 h-[18px]' :
                            opt.id === '16:9' ? 'w-7 h-[16px]' :
                            'w-[14px] h-6'
                          }`} />
                          {opt.label}
                        </button>
                      ))}
                    </>
                  )}

                  {activePanel === 'filters' && (
                    <>
                      <p className="text-xs font-semibold text-foreground mb-1">Live Filter</p>
                      {FILTER_OPTIONS.map(f => (
                        <button
                          key={f.id}
                          onClick={() => setSelectedFilter(f.id)}
                          className={`px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-all border ${
                            selectedFilter === f.id
                              ? 'bg-blue-50 border-blue-300 text-blue-600'
                              : 'bg-white/60 border-border text-muted-foreground hover:bg-white hover:border-blue-200'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </>
                  )}

                  {activePanel === 'frames' && (
                    <>
                      <p className="text-xs font-semibold text-foreground mb-1">Frame Style</p>
                      {FRAME_OPTIONS.map(f => (
                        <button
                          key={f.id}
                          onClick={() => setSelectedFrame(f.id)}
                          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                            selectedFrame === f.id
                              ? 'bg-rose-50 border-rose-300 text-rose-600'
                              : 'bg-white/60 border-border text-muted-foreground hover:bg-white hover:border-rose-200'
                          }`}
                        >
                          <div
                            className="w-5 h-5 rounded-sm shrink-0 border"
                            style={{
                              background: f.bg === 'transparent'
                                ? 'repeating-linear-gradient(45deg,#e5e7eb 0,#e5e7eb 2px,#fff 2px,#fff 7px)'
                                : f.bg,
                              borderColor: f.border,
                            }}
                          />
                          {f.label}
                        </button>
                      ))}
                    </>
                  )}

                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Camera + controls ── */}
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-4 min-w-0">

          {/* Camera viewport */}
          <div className={`relative overflow-hidden w-full max-w-xl ${frameClass}`}>
            <div
              className={`relative overflow-hidden w-full ${ratioClass}`}
              style={{ filter: filterCss }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />

              {/* Countdown overlay */}
              <AnimatePresence>
                {phase === 'counting' && count > 0 && (
                  <motion.div
                    key={count}
                    initial={{ opacity: 0, scale: 2.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.4 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 18 }}
                    className="absolute inset-0 flex items-center justify-center z-10"
                  >
                    <span className="text-white font-serif font-bold leading-none select-none"
                      style={{ fontSize: 'clamp(5rem, 18vw, 10rem)', textShadow: '0 4px 32px rgba(0,0,0,0.55)' }}>
                      {count}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Done overlay */}
              {phase === 'done' && (
                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-10">
                  <p className="text-white text-2xl font-serif">All done!</p>
                </div>
              )}
            </div>
          </div>

          {/* Action area below camera */}
          <div className="w-full max-w-xl">
            <AnimatePresence mode="wait">

              {/* Setup: Start button */}
              {phase === 'setup' && (
                <motion.div key="start" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                  className="flex justify-center">
                  <Button
                    size="lg"
                    onClick={handleStart}
                    className="rounded-full px-12 py-6 text-lg bg-rose-400 hover:bg-rose-500 text-white border-0 shadow-lg"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Start Shoot
                  </Button>
                </motion.div>
              )}

              {/* Counting: label */}
              {phase === 'counting' && (
                <motion.div key="counting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-center text-muted-foreground text-sm">
                  Photo {currentShotIndex + 1} of {SHOTS_TOTAL} — smile!
                </motion.div>
              )}

              {/* Reviewing: keep/retake */}
              {phase === 'reviewing' && pendingPhoto && (
                <motion.div
                  key="reviewing"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  {/* Thumbnail */}
                  <div className={`overflow-hidden rounded-sm shadow-md ${frameClass}`} style={{ width: 100 }}>
                    <div className={`overflow-hidden ${ratioClass}`} style={{ width: '100%' }}>
                      <img src={pendingPhoto} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Photo {currentShotIndex + 1} of {SHOTS_TOTAL} — keep it?
                  </p>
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

            </AnimatePresence>
          </div>
        </div>

        {/* Right: live strip */}
        <div className="shrink-0 w-44 bg-white/60 backdrop-blur-md border-l border-rose-100 flex flex-col items-center py-5 px-3 gap-3 overflow-y-auto">
          <p className="font-serif text-xs text-muted-foreground tracking-wide">Your Strip</p>
          <div className={`flex flex-col gap-2 w-full ${frameClass}`}>
            {Array.from({ length: SHOTS_TOTAL }).map((_, i) => (
              <div key={i} className={`w-full overflow-hidden rounded-sm bg-rose-50 ${ratioClass}`}>
                {photos[i] ? (
                  <motion.img
                    initial={{ opacity: 0, scale: 0.88 }}
                    animate={{ opacity: 1, scale: 1 }}
                    src={photos[i]}
                    alt={`Shot ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-rose-200 font-serif text-xl">
                    {i + 1}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
