import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePhotobooth } from "@/context/PhotoboothContext";

type PermissionState = 'idle' | 'requesting' | 'granted' | 'denied';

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
      <div className="absolute top-[-8%] left-[-8%] w-[38%] h-[38%] bg-pink-200/40 rounded-full blur-[90px]" />
      <div className="absolute bottom-[-8%] right-[-8%] w-[38%] h-[38%] bg-purple-200/40 rounded-full blur-[90px]" />
      <div className="absolute top-[20%] right-[10%] w-[20%] h-[20%] bg-yellow-100/50 rounded-full blur-[70px]" />

      <div className="z-10 text-center max-w-xl px-6 flex flex-col items-center gap-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-5"
        >
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
            className="inline-flex items-center justify-center p-5 bg-rose-100 rounded-full text-rose-400 shadow-lg"
          >
            <Camera size={52} strokeWidth={1.5} />
          </motion.div>
          <h1 className="text-6xl md:text-8xl font-serif font-bold tracking-tight text-foreground">
            Snap & Smile
          </h1>
          <p className="text-lg text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Capture your  magical moments. Choose your timer, frame, and style — then keep the memories forever.
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {permState === 'idle' && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="flex flex-col items-center gap-3"
            >
              <Button
                size="lg"
                onClick={requestCamera}
                className="rounded-full px-10 py-7 text-xl font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 bg-rose-400 hover:bg-rose-500 text-white border-0"
              >
                Enter the Booth
              </Button>
              <p className="text-xs text-muted-foreground/70">Camera access required</p>
            </motion.div>
          )}

          {permState === 'requesting' && (
            <motion.div
              key="requesting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 bg-white/70 backdrop-blur-sm rounded-3xl px-10 py-8 shadow-lg border border-rose-100"
            >
              <Loader2 className="w-10 h-10 text-rose-400 animate-spin" />
              <p className="text-base font-medium text-foreground">Requesting camera access...</p>
              <p className="text-sm text-muted-foreground text-center">Please allow camera access in your browser prompt to continue.</p>
            </motion.div>
          )}

          {permState === 'granted' && (
            <motion.div
              key="granted"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3 bg-green-50 rounded-3xl px-10 py-6 border border-green-200"
            >
              <p className="text-green-600 font-semibold text-lg">Camera ready!</p>
              <p className="text-sm text-muted-foreground">Opening the booth...</p>
            </motion.div>
          )}

          {permState === 'denied' && (
            <motion.div
              key="denied"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 bg-red-50 rounded-3xl px-8 py-6 border border-red-100 max-w-sm"
            >
              <AlertCircle className="w-8 h-8 text-red-400" />
              <p className="text-red-500 font-semibold">Camera access was denied</p>
              <p className="text-sm text-muted-foreground text-center">
                Please allow camera permissions in your browser settings, then try again.
              </p>
              <Button
                variant="outline"
                onClick={requestCamera}
                className="rounded-full border-red-200 text-red-500 hover:bg-red-50"
              >
                Try Again
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Decorative film strip */}
      <motion.div
        className="absolute right-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-2 p-3 bg-white/80 backdrop-blur-sm shadow-2xl rounded-sm rotate-3 border border-rose-100"
        initial={{ opacity: 0, x: 60, rotate: 10 }}
        animate={{ opacity: 1, x: 0, rotate: 3 }}
        transition={{ duration: 1, delay: 0.7 }}
      >
        {['bg-rose-100', 'bg-purple-100', 'bg-yellow-100', 'bg-blue-100'].map((c, i) => (
          <div key={i} className={`w-28 h-20 ${c} rounded-sm`} />
        ))}
        <p className="text-center text-xs font-serif text-muted-foreground mt-1">Snap & Smile</p>
      </motion.div>

      <motion.div
        className="absolute left-6 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-2 p-3 bg-white/80 backdrop-blur-sm shadow-2xl rounded-sm -rotate-2 border border-purple-100"
        initial={{ opacity: 0, x: -60, rotate: -10 }}
        animate={{ opacity: 1, x: 0, rotate: -2 }}
        transition={{ duration: 1, delay: 0.9 }}
      >
        {['bg-blue-100', 'bg-rose-100', 'bg-green-100', 'bg-orange-100'].map((c, i) => (
          <div key={i} className={`w-24 h-18 ${c} rounded-sm h-16`} />
        ))}
        <p className="text-center text-xs font-serif text-muted-foreground mt-1">Snap & Smile</p>
      </motion.div>
    </div>
  );
}
