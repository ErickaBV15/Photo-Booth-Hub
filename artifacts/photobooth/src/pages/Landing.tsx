import { Link } from "wouter";
import { motion } from "framer-motion";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-grain relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 rounded-full blur-[100px]" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/30 rounded-full blur-[100px]" />
      
      <div className="z-10 text-center max-w-2xl px-6 flex flex-col items-center gap-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-4"
        >
          <div className="inline-flex items-center justify-center p-4 bg-primary/10 rounded-full text-primary mb-2">
            <Camera size={48} strokeWidth={1.5} />
          </div>
          <h1 className="text-6xl md:text-8xl font-serif font-bold text-foreground tracking-tight">
            SnapBooth
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground font-sans max-w-md mx-auto leading-relaxed">
            Capture the magic. Take your best shots and create timeless memories in our digital photo booth.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Link href="/booth">
            <Button size="lg" className="rounded-full px-8 py-8 text-xl font-medium shadow-xl hover:shadow-2xl transition-all duration-300 bg-primary hover:bg-primary/90">
              Enter the Booth
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Decorative photo strip representation */}
      <motion.div 
        className="absolute right-8 top-1/2 -translate-y-1/2 hidden lg:flex flex-col gap-4 p-4 bg-card shadow-2xl rotate-3"
        initial={{ opacity: 0, x: 50, rotate: 10 }}
        animate={{ opacity: 1, x: 0, rotate: 3 }}
        transition={{ duration: 1, delay: 0.6 }}
      >
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="w-32 h-24 bg-muted animate-pulse rounded-sm" />
        ))}
      </motion.div>
    </div>
  );
}
