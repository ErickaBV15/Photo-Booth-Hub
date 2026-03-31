import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { usePhotobooth, FrameStyle, FilterStyle, GRID_LAYOUTS } from '@/context/PhotoboothContext';
import { Button } from '@/components/ui/button';
import { Download, RefreshCcw, Trash2, Check, ChevronDown, ChevronUp } from 'lucide-react';

const APP_NAME = 'Snap & Smile';

const FILTER_OPTIONS: { id: FilterStyle; label: string; css: string }[] = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'bw', label: 'B & W', css: 'grayscale(100%) contrast(115%)' },
  { id: 'warm', label: 'Warm', css: 'sepia(35%) saturate(120%) brightness(108%)' },
  { id: 'cool', label: 'Cool', css: 'hue-rotate(180deg) saturate(110%) contrast(105%)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(160%) contrast(112%)' },
  { id: 'fade', label: 'Faded', css: 'opacity(85%) contrast(88%) brightness(118%)' },
];

const BORDER_OPTIONS: { id: FrameStyle; label: string; bg: string; textColor: string }[] = [
  { id: 'classic', label: 'Classic', bg: '#ffffff', textColor: '#1a1a1a' },
  { id: 'pastel-pink', label: 'Pink', bg: '#fce7f3', textColor: '#9d174d' },
  { id: 'pastel-blue', label: 'Blue', bg: '#dbeafe', textColor: '#1e40af' },
  { id: 'gold', label: 'Gold', bg: '#fef3c7', textColor: '#78350f' },
  { id: 'noir', label: 'Noir', bg: '#18181b', textColor: '#fafafa' },
  { id: 'polka', label: 'Polka', bg: '#fff0f5', textColor: '#be185d' },
  { id: 'film', label: 'Film', bg: '#27272a', textColor: '#e4e4e7' },
  { id: 'none', label: 'No Border', bg: 'transparent', textColor: '#1a1a1a' },
];

function getFilterCss(filterId: FilterStyle) {
  return FILTER_OPTIONS.find(f => f.id === filterId)?.css || 'none';
}

function getFrameClass(frame: FrameStyle) {
  switch (frame) {
    case 'classic': return 'bg-white p-4 shadow-2xl';
    case 'pastel-pink': return 'bg-pink-100 p-4 shadow-2xl';
    case 'pastel-blue': return 'bg-blue-100 p-4 shadow-2xl';
    case 'gold': return 'bg-amber-100 p-4 border-4 border-amber-400 shadow-2xl';
    case 'noir': return 'bg-zinc-900 p-4 shadow-2xl';
    case 'polka': return 'polka-dots p-4 shadow-2xl';
    case 'film': return 'film-strip p-4 shadow-2xl';
    default: return '';
  }
}

export default function Preview() {
  const [, setLocation] = useLocation();
  const { photos, selectedFrame, setSelectedFrame, selectedFilter, setSelectedFilter, clearPhotos, aspectRatio, gridLayout } = usePhotobooth();
  const layoutConfig = GRID_LAYOUTS.find(l => l.id === gridLayout) ?? GRID_LAYOUTS[6];
  const cols = layoutConfig.cols;
  const [localPhotos, setLocalPhotos] = useState<(string | null)[]>([]);
  const [isDownloading, setIsDownloading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showBorders, setShowBorders] = useState(true);

  useEffect(() => {
    if (photos.length < 1) {
      setLocation('/');
    } else {
      setLocalPhotos([...photos]);
    }
  }, []);

  const handleRetake = () => {
    clearPhotos();
    setLocation('/booth');
  };

  const deletePhoto = (index: number) => {
    setLocalPhotos(prev => prev.map((p, i) => i === index ? null : p));
  };

  const restorePhoto = (index: number) => {
    setLocalPhotos(prev => prev.map((p, i) => i === index ? photos[i] : p));
  };

  const downloadSingle = (dataUrl: string | null, index: number) => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `snap-smile-photo-${index + 1}-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const downloadStrip = useCallback(async () => {
    const validPhotos = localPhotos.filter(Boolean) as string[];
    if (!validPhotos.length || isDownloading) return;
    setIsDownloading(true);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const [wRatio, hRatio] = aspectRatio.split(':').map(Number);
      const gap = 20;
      const padX = cols === 1 ? 56 : 40;
      const padTop = 50;
      const padBottom = 110;

      const rows = Math.ceil(validPhotos.length / cols);
      const colsActual = Math.min(cols, validPhotos.length);

      // Photo width depends on number of columns
      const baseW = cols === 1 ? 900 : cols === 2 ? 420 : 260;
      const photoW = baseW;
      const photoH = Math.round(photoW * hRatio / wRatio);

      const totalW = photoW * colsActual + gap * (colsActual - 1) + padX * 2;
      const totalH = photoH * rows + gap * (rows - 1) + padTop + padBottom;

      canvas.width = totalW;
      canvas.height = totalH;

      const frameInfo = BORDER_OPTIONS.find(b => b.id === selectedFrame);
      const bgColor = frameInfo?.bg || '#ffffff';
      const textColor = frameInfo?.textColor || '#1a1a1a';

      if (selectedFrame === 'polka') {
        ctx.fillStyle = '#fff0f5';
        ctx.fillRect(0, 0, totalW, totalH);
        ctx.fillStyle = '#fbb6ce';
        for (let x = 0; x < totalW; x += 24) {
          for (let y = 0; y < totalH; y += 24) {
            ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (selectedFrame === 'film') {
        ctx.fillStyle = '#27272a';
        ctx.fillRect(0, 0, totalW, totalH);
        ctx.fillStyle = '#3f3f46';
        const holeW = 18, holeH = 12, holeGap = 16;
        for (let y = 18; y < totalH; y += holeH + holeGap) {
          ctx.roundRect(6, y, holeW, holeH, 3);
          ctx.roundRect(totalW - 24, y, holeW, holeH, 3);
        }
        ctx.fill();
      } else {
        ctx.fillStyle = bgColor === 'transparent' ? '#ffffff' : bgColor;
        ctx.fillRect(0, 0, totalW, totalH);
      }

      if (selectedFrame === 'gold') {
        ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, totalW - 10, totalH - 10);
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
        ctx.strokeRect(14, 14, totalW - 28, totalH - 28);
      }

      const filterStr = getFilterCss(selectedFilter);
      if (filterStr !== 'none') ctx.filter = filterStr;

      const loadImg = (src: string): Promise<HTMLImageElement> =>
        new Promise(resolve => { const img = new Image(); img.onload = () => resolve(img); img.src = src; });

      const images = await Promise.all(validPhotos.map(loadImg));
      images.forEach((img, i) => {
        const col = i % colsActual;
        const row = Math.floor(i / colsActual);
        const x = padX + col * (photoW + gap);
        const y = padTop + row * (photoH + gap);
        ctx.drawImage(img, x, y, photoW, photoH);
      });

      ctx.filter = 'none';
      ctx.fillStyle = textColor;
      ctx.font = `bold ${cols === 1 ? 48 : 36}px "Playfair Display", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(APP_NAME, totalW / 2, totalH - padBottom / 2);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `snap-smile-strip-${Date.now()}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (e) {
      console.error('Download failed', e);
    } finally {
      setIsDownloading(false);
    }
  }, [localPhotos, selectedFrame, selectedFilter, aspectRatio, isDownloading, cols]);

  if (!localPhotos.length) return null;

  const frameClass = getFrameClass(selectedFrame);
  const filterCss = getFilterCss(selectedFilter);
  const ratioClass = aspectRatio === '1:1' ? 'aspect-square' : aspectRatio === '4:3' ? 'aspect-[4/3]' : aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/16]';
  const stripWidth = cols === 1 ? 'w-64 md:w-72' : cols === 2 ? 'w-72 md:w-88' : 'w-80 md:w-96';
  const photoGrid = cols === 1
    ? 'flex flex-col gap-2'
    : `grid gap-2` ;
  const photoGridStyle = cols > 1 ? { gridTemplateColumns: `repeat(${cols}, 1fr)` } : {};

  return (
    <div className="min-h-screen preview-bg flex flex-col xl:flex-row items-start justify-center p-6 gap-8">

      {/* Strip */}
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 100, damping: 16 }}
        className="xl:sticky xl:top-6"
      >
        <div className={`relative ${stripWidth} ${frameClass}`} style={{ filter: filterCss }}>
          <div className={photoGrid} style={photoGridStyle}>
            {localPhotos.map((photo, i) => (
              <div key={i} className={`relative overflow-hidden ${ratioClass} w-full bg-rose-50`}>
                {photo ? (
                  <img src={photo} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-100 text-muted-foreground text-sm">
                    Deleted
                  </div>
                )}
              </div>
            ))}
          </div>
          {selectedFrame !== 'none' && (
            <p className={`text-center font-serif font-bold mt-3 text-sm ${selectedFrame === 'noir' || selectedFrame === 'film' ? 'text-white' : 'text-foreground/70'}`}>
              {APP_NAME}
            </p>
          )}
        </div>
      </motion.div>

      {/* Controls */}
      <motion.div
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="flex-1 max-w-sm w-full flex flex-col gap-5"
      >
        {/* Photo management */}
        <div className="bg-white/70 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-rose-100">
          <p className="font-semibold text-sm text-foreground mb-3">Manage Photos</p>
          <div className="flex flex-col gap-2">
            {localPhotos.map((photo, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className={`w-12 rounded-sm overflow-hidden bg-rose-50 ${ratioClass}`} style={{ width: 48 }}>
                  {photo
                    ? <img src={photo} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full bg-gray-100" />
                  }
                </div>
                <span className="text-sm text-muted-foreground flex-1">Photo {i + 1}</span>
                <div className="flex gap-1">
                  {photo ? (
                    <>
                      <button
                        onClick={() => downloadSingle(photo, i)}
                        className="p-1.5 rounded-full hover:bg-rose-50 text-rose-400 transition-colors"
                        title="Save this photo"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deletePhoto(i)}
                        className="p-1.5 rounded-full hover:bg-red-50 text-red-400 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => restorePhoto(i)}
                      className="p-1.5 rounded-full hover:bg-green-50 text-green-500 transition-colors"
                      title="Restore"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Border picker */}
        <div className="bg-white/70 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-purple-100">
          <button
            onClick={() => setShowBorders(v => !v)}
            className="flex items-center justify-between w-full font-semibold text-sm text-foreground"
          >
            Border Design
            {showBorders ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </button>
          <AnimatePresence>
            {showBorders && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {BORDER_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => setSelectedFrame(opt.id)}
                      className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl text-xs transition-all ${
                        selectedFrame === opt.id
                          ? 'ring-2 ring-purple-400 bg-purple-50'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-sm border border-gray-200"
                        style={{ background: opt.bg === 'transparent' ? 'repeating-linear-gradient(45deg, #e5e7eb 0px, #e5e7eb 2px, white 2px, white 8px)' : opt.bg }}
                      />
                      <span className="text-muted-foreground leading-none">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Filter picker */}
        <div className="bg-white/70 backdrop-blur-sm rounded-3xl p-5 shadow-sm border border-blue-100">
          <button
            onClick={() => setShowFilters(v => !v)}
            className="flex items-center justify-between w-full font-semibold text-sm text-foreground"
          >
            Photo Filter
            {showFilters ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
          </button>
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {FILTER_OPTIONS.map(f => (
                    <button
                      key={f.id}
                      onClick={() => setSelectedFilter(f.id)}
                      className={`py-2.5 px-3 rounded-xl text-sm font-medium transition-all ${
                        selectedFilter === f.id
                          ? 'bg-blue-400 text-white shadow-md scale-105'
                          : 'bg-white hover:bg-blue-50 text-foreground border border-blue-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Download & retake */}
        <div className="flex flex-col gap-3 pt-2">
          <Button
            size="lg"
            onClick={downloadStrip}
            disabled={isDownloading || localPhotos.every(p => !p)}
            className="w-full rounded-full py-6 text-base bg-rose-400 hover:bg-rose-500 text-white border-0 shadow-lg transition-all"
          >
            {isDownloading ? (
              'Preparing...'
            ) : (
              <span className="flex items-center gap-2"><Download className="w-5 h-5" /> Save Strip to Device</span>
            )}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={handleRetake}
            className="w-full rounded-full py-6 text-base border-rose-200 text-rose-500 hover:bg-rose-50"
          >
            <RefreshCcw className="w-4 h-4 mr-2" /> Start Over
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
