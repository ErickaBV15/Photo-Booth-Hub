import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, AlertCircle, Loader2, Timer, Sliders, Frame, LayoutGrid, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePhotobooth } from "@/context/PhotoboothContext";

type PermissionState = 'idle' | 'requesting' | 'granted' | 'denied';

const FEATURES = [
  { icon: Timer,      label: 'Countdown' },
  { icon: Sliders,    label: 'Filters'   },
  { icon: Frame,      label: 'Frames'    },
  { icon: LayoutGrid, label: 'Layouts'   },
  { icon: Download,   label: 'Download'  },
];

const POLAROIDS = [
  { color: 'bg-rose-200',    rotate: '-rotate-6',  pos: 'top-[8%]  left-[4%]',  delay: 0.5  },
  { color: 'bg-purple-200',  rotate: 'rotate-4',   pos: 'top-[6%]  right-[5%]', delay: 0.7  },
  { color: 'bg-amber-200',   rotate: '-rotate-3',  pos: 'bottom-[10%] left-[3%]', delay: 0.9 },
  { color: 'bg-sky-200',     rotate: 'rotate-6',   pos: 'bottom-[8%] right-[4%]', delay: 0.6 },
];

const STICKERS = [
  { text: 'Say Cheese! 📸',  pos: 'top-[18%] left-[13%]', rotate: '-rotate-6', bg: 'bg-yellow-200 text-yellow-800', delay: 1.0 },
  { text: '✨ Smile!',        pos: 'top-[14%] right-[13%]', rotate: 'rotate-5', bg: 'bg-pink-200 text-pink-800',    delay: 1.2 },
  { text: 'Click! 🎉',        pos: 'bottom-[18%] left-[12%]', rotate: 'rotate-3', bg: 'bg-green-200 text-green-800', delay: 1.1 },
  { text: '🌟 Memories',     pos: 'bottom-[16%] right-[11%]', rotate: '-rotate-4', bg: 'bg-blue-200 text-blue-800', delay: 1.3 },
];

const SPARKLE_POSITIONS = [
  { pos: 'top-[30%] left-[8%]',  size: 20, delay: 0 },
  { pos: 'top-[22%] right-[8%]', size: 16, delay: 0.4 },
  { pos: 'bottom-[30%] left-[6%]', size: 18, delay: 0.8 },
  { pos: 'bottom-[25%] right-[7%]', size: 14, delay: 0.2 },
  { pos: 'top-[50%] left-[2%]',  size: 12, delay: 0.6 },
  { pos: 'top-[50%] right-[2%]', size: 14, delay: 1.0 },
];

function Sparkle({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="text-rose-300">
      <path d="M12 2 L13.5 9 L20 10 L13.5 11 L12 18 L10.5 11 L4 10 L10.5 9 Z" fill="currentColor" />
    </svg>
  );
}

function FilmStrip({ colors, rotate, delay }: { colors: string[]; rotate: string; delay: number }) {
  return (
    <motion.div
      className={`hidden lg:flex flex-col bg-zinc-800 rounded-sm shadow-2xl ${rotate} overflow-hidden`}
      style={{ width: 110 }}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.9, delay }}
    >
      {/* Top sprocket row */}
      <div className="flex gap-[6px] px-2 py-[5px] justify-center">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="w-3 h-2 bg-zinc-600 rounded-[2px]" />
        ))}
      </div>
      {/* Photo frames */}
      <div className="flex flex-col gap-1 px-3 py-1">
        {colors.map((c, i) => (
          <div key={i} className={`w-full h-[56px] ${c} rounded-[2px] opacity-90`} />
        ))}
      </div>
      {/* Bottom sprocket row */}
      <div className="flex gap-[6px] px-2 py-[5px] justify-center">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="w-3 h-2 bg-zinc-600 rounded-[2px]" />
        ))}
      </div>
      {/* Label */}
      <div className="text-center py-1.5">
        <span className="text-[9px] tracking-widest font-mono text-zinc-400 uppercase">Snap & Smile</span>
      </div>
    </motion.div>
  );
}

export default function Landing() {
  const [, setLocation] = useLocation();
  const { setCameraPermission } = usePhotobooth();
  const [permState, setPermState] = useState<PermissionState>('idle');

  const requestCamera = async () => {
    setPermState('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      stream.getTracks().forEach(t => t.stop());
      setPermState('granted');
      setCameraPermission('granted');
      setTimeout(() => setLocation('/booth'), 600);
    } catch {
      setPermState('denied');
      setCameraPermission('denied');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden landing-bg">

      {/* ── Background blobs ── */}
      <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-pink-200/50 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-purple-200/50 rounded-full blur-[100px]" />
      <div className="absolute top-[15%] right-[5%]  w-[25%] h-[25%] bg-yellow-100/60 rounded-full blur-[80px]" />
      <div className="absolute bottom-[15%] left-[5%]  w-[22%] h-[22%] bg-blue-100/50 rounded-full blur-[70px]" />
      <div className="absolute top-[45%] left-[40%]  w-[20%] h-[20%] bg-rose-100/40 rounded-full blur-[60px]" />

      {/* ── Subtle dot grid overlay ── */}
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(circle, #9f7aea 1px, transparent 1px)', backgroundSize: '28px 28px' }}
      />

      {/* ── Sparkle accents ── */}
      {SPARKLE_POSITIONS.map(({ pos, size, delay }, i) => (
        <motion.div
          key={i}
          className={`absolute ${pos} pointer-events-none hidden md:block`}
          animate={{ scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2.5 + delay, delay }}
        >
          <Sparkle size={size} />
        </motion.div>
      ))}

      {/* ── Floating polaroid frames ── */}
      {POLAROIDS.map(({ color, rotate, pos, delay }, i) => (
        <motion.div
          key={i}
          className={`absolute ${pos} ${rotate} hidden lg:block`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: [0, -6, 0] }}
          transition={{ opacity: { duration: 0.7, delay }, y: { repeat: Infinity, duration: 3.5 + i * 0.4, delay: delay + 0.7 } }}
        >
          <div className="bg-white p-2 pb-7 shadow-xl rounded-sm" style={{ width: 90 }}>
            <div className={`w-full h-[72px] ${color} rounded-[1px]`} />
          </div>
        </motion.div>
      ))}

      {/* ── Floating sticker labels ── */}
      {STICKERS.map(({ text, pos, rotate, bg, delay }, i) => (
        <motion.div
          key={i}
          className={`absolute ${pos} ${rotate} hidden md:block`}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1, y: [0, -4, 0] }}
          transition={{
            opacity: { duration: 0.5, delay },
            scale:   { duration: 0.5, delay },
            y: { repeat: Infinity, duration: 3 + i * 0.3, delay: delay + 0.5 },
          }}
        >
          <span className={`${bg} px-3 py-1.5 rounded-full text-xs font-semibold shadow-md whitespace-nowrap`}>
            {text}
          </span>
        </motion.div>
      ))}

      {/* ── Film strips ── */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2">
        <FilmStrip
          colors={['bg-rose-200', 'bg-purple-200', 'bg-amber-200', 'bg-teal-200', 'bg-blue-200']}
          rotate="-rotate-2"
          delay={0.8}
        />
      </div>
      <div className="absolute right-6 top-1/2 -translate-y-1/2">
        <FilmStrip
          colors={['bg-sky-200', 'bg-pink-200', 'bg-lime-200', 'bg-orange-200', 'bg-violet-200']}
          rotate="rotate-2"
          delay={1.0}
        />
      </div>

      {/* ── Hero content ── */}
      <div className="z-10 text-center max-w-xl px-6 flex flex-col items-center gap-7">

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-5"
        >
          {/* Camera icon */}
          <motion.div
            animate={{ scale: [1, 1.06, 1], rotate: [0, -3, 3, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="inline-flex items-center justify-center p-5 bg-white/80 backdrop-blur-sm rounded-full text-rose-400 shadow-xl border border-rose-100"
          >
            <Camera size={52} strokeWidth={1.5} />
          </motion.div>

          {/* Title */}
          <div>
            <h1 className="text-6xl md:text-8xl font-serif font-bold tracking-tight text-foreground leading-none">
              Snap &
            </h1>
            <h1 className="text-6xl md:text-8xl font-serif font-bold tracking-tight text-rose-400 leading-none">
              Smile
            </h1>
          </div>

          <p className="text-lg text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Your personal photobooth. Choose your timer, frame, and style — then keep the memories forever.
          </p>
        </motion.div>

        {/* CTA */}
        <AnimatePresence mode="wait">
          {permState === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="flex flex-col items-center gap-4 w-full"
            >
              <Button
                size="lg"
                onClick={requestCamera}
                className="rounded-full px-10 py-7 text-xl font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 bg-rose-400 hover:bg-rose-500 text-white border-0"
              >
                Enter the Booth
              </Button>
              <p className="text-xs text-muted-foreground/70">Camera access required</p>

              {/* Feature pills */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="flex flex-wrap justify-center gap-2 mt-1"
              >
                {FEATURES.map(({ icon: Icon, label }) => (
                  <span key={label}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/75 backdrop-blur-sm rounded-full text-xs font-medium text-muted-foreground border border-white shadow-sm">
                    <Icon className="w-3 h-3 text-rose-400" />
                    {label}
                  </span>
                ))}
              </motion.div>
            </motion.div>
          )}

          {permState === 'requesting' && (
            <motion.div key="requesting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 bg-white/70 backdrop-blur-sm rounded-3xl px-10 py-8 shadow-lg border border-rose-100">
              <Loader2 className="w-10 h-10 text-rose-400 animate-spin" />
              <p className="text-base font-medium text-foreground">Requesting camera access...</p>
              <p className="text-sm text-muted-foreground text-center">Please allow camera access in your browser prompt.</p>
            </motion.div>
          )}

          {permState === 'granted' && (
            <motion.div key="granted" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3 bg-green-50 rounded-3xl px-10 py-6 border border-green-200">
              <p className="text-green-600 font-semibold text-lg">Camera ready!</p>
              <p className="text-sm text-muted-foreground">Opening the booth...</p>
            </motion.div>
          )}

          {permState === 'denied' && (
            <motion.div key="denied" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 bg-red-50 rounded-3xl px-8 py-6 border border-red-100 max-w-sm">
              <AlertCircle className="w-8 h-8 text-red-400" />
              <p className="text-red-500 font-semibold">Camera access was denied</p>
              <p className="text-sm text-muted-foreground text-center">
                Please allow camera permissions in your browser settings, then try again.
              </p>
              <Button variant="outline" onClick={requestCamera}
                className="rounded-full border-red-200 text-red-500 hover:bg-red-50">
                Try Again
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
