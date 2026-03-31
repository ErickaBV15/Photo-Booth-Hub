import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { motion } from 'framer-motion';
import { usePhotobooth, FrameStyle, FilterStyle } from '@/context/PhotoboothContext';
import { Button } from '@/components/ui/button';
import { Download, RefreshCcw, Sparkles } from 'lucide-react';

const FILTER_OPTIONS: { id: FilterStyle; label: string }[] = [
  { id: 'none', label: 'Normal' },
  { id: 'bw', label: 'B & W' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'vivid', label: 'Vivid' },
  { id: 'fade', label: 'Faded' }
];

export default function Preview() {
  const [, setLocation] = useLocation();
  const { photos, selectedFrame, selectedFilter, setSelectedFilter, clearPhotos } = usePhotobooth();
  const stripRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    if (photos.length < 4) {
      setLocation('/');
    }
  }, [photos, setLocation]);

  const handleRetake = () => {
    clearPhotos();
    setLocation('/booth');
  };

  const downloadStrip = async () => {
    if (photos.length < 4 || isDownloading) return;
    setIsDownloading(true);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context not available');

      // Frame styling logic for canvas drawing
      const photoSize = 800; // high res
      const gap = 40;
      const paddingX = 60;
      const paddingTop = 60;
      const paddingBottom = 160; // Extra room for logo at bottom
      
      const width = photoSize + (paddingX * 2);
      const height = (photoSize * 4) + (gap * 3) + paddingTop + paddingBottom;
      
      canvas.width = width;
      canvas.height = height;

      // Draw frame background
      let bgColor = '#ffffff';
      let frameStyle = selectedFrame;
      
      if (frameStyle === 'noir') bgColor = '#18181b'; // zinc-900
      else if (frameStyle === 'pastel') bgColor = '#fce7f3'; // pink-100
      else if (frameStyle === 'gold') bgColor = '#fef3c7'; // amber-100
      else if (frameStyle === 'none') bgColor = '#ffffff';

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);

      // Load all images and draw them
      const loadImg = (src: string): Promise<HTMLImageElement> => {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.src = src;
        });
      };

      const images = await Promise.all(photos.map(loadImg));

      // Apply filter to canvas if needed
      if (selectedFilter !== 'none') {
        let filterStr = 'none';
        if (selectedFilter === 'bw') filterStr = 'grayscale(100%) contrast(120%)';
        else if (selectedFilter === 'warm') filterStr = 'sepia(40%) saturate(120%) hue-rotate(110deg) brightness(110%)';
        else if (selectedFilter === 'cool') filterStr = 'sepia(20%) hue-rotate(180deg) saturate(120%) contrast(110%)';
        else if (selectedFilter === 'vivid') filterStr = 'saturate(150%) contrast(110%)';
        else if (selectedFilter === 'fade') filterStr = 'opacity(80%) contrast(90%) brightness(120%)';
        ctx.filter = filterStr;
      }

      images.forEach((img, i) => {
        const y = paddingTop + (i * (photoSize + gap));
        ctx.drawImage(img, paddingX, y, photoSize, photoSize);
      });

      // Reset filter for text
      ctx.filter = 'none';

      // Draw SnapBooth logo at bottom
      ctx.fillStyle = frameStyle === 'noir' ? '#ffffff' : '#000000';
      ctx.font = 'bold 80px "Playfair Display", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SnapBooth', width / 2, height - (paddingBottom / 2));

      // Export
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `snapbooth-strip-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

    } catch (error) {
      console.error('Failed to download image', error);
    } finally {
      setIsDownloading(false);
    }
  };

  if (photos.length < 4) return null;

  let frameClasses = "bg-white p-4 pb-12 shadow-2xl";
  if (selectedFrame === 'noir') frameClasses = "bg-zinc-900 p-4 pb-12 shadow-2xl";
  if (selectedFrame === 'pastel') frameClasses = "bg-pink-100 p-4 pb-12 shadow-2xl";
  if (selectedFrame === 'gold') frameClasses = "bg-amber-100 p-4 pb-12 shadow-2xl border-4 border-amber-500";
  if (selectedFrame === 'none') frameClasses = "bg-transparent gap-2";

  return (
    <div className="min-h-screen bg-grain flex flex-col md:flex-row items-center justify-center p-6 md:p-12 gap-12">
      
      {/* Strip Preview Container */}
      <motion.div 
        initial={{ y: 50, opacity: 0, rotate: -5 }}
        animate={{ y: 0, opacity: 1, rotate: -2 }}
        transition={{ type: 'spring', damping: 15, stiffness: 100 }}
        className="relative perspective-1000"
      >
        <div 
          ref={stripRef}
          className={`flex flex-col gap-3 w-64 md:w-80 transform-gpu rotate-y-6 transition-all duration-500 filter-${selectedFilter} ${frameClasses}`}
        >
          {photos.map((photo, i) => (
            <div key={i} className="aspect-square bg-muted overflow-hidden relative">
              <img src={photo} alt={`Photo ${i+1}`} className="w-full h-full object-cover" />
            </div>
          ))}
          {selectedFrame !== 'none' && (
            <div className="absolute bottom-4 left-0 right-0 text-center">
              <span className={`font-serif text-2xl font-bold ${selectedFrame === 'noir' ? 'text-white' : 'text-zinc-900'}`}>
                SnapBooth
              </span>
            </div>
          )}
        </div>
      </motion.div>

      {/* Controls */}
      <motion.div 
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex flex-col w-full max-w-sm gap-8"
      >
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <h2 className="text-2xl font-serif font-semibold">Apply Magic</h2>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            {FILTER_OPTIONS.map(filter => (
              <button
                key={filter.id}
                onClick={() => setSelectedFilter(filter.id)}
                className={`py-3 px-4 rounded-xl text-sm font-medium transition-all ${
                  selectedFilter === filter.id
                    ? 'bg-primary text-primary-foreground shadow-md scale-105'
                    : 'bg-card hover:bg-secondary text-foreground'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 pt-6 border-t border-border">
          <Button 
            size="lg" 
            className="w-full rounded-full py-6 text-lg shadow-xl hover:shadow-2xl transition-all"
            onClick={downloadStrip}
            disabled={isDownloading}
          >
            {isDownloading ? (
              <span className="flex items-center gap-2">Processing...</span>
            ) : (
              <span className="flex items-center gap-2">
                <Download className="w-5 h-5" /> Download Strip
              </span>
            )}
          </Button>
          
          <Button 
            variant="outline" 
            size="lg" 
            className="w-full rounded-full py-6 text-lg bg-transparent hover:bg-card"
            onClick={handleRetake}
          >
            <span className="flex items-center gap-2">
              <RefreshCcw className="w-5 h-5" /> Take Another Set
            </span>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
