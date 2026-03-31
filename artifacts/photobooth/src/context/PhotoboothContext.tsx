import React, { createContext, useContext, useState, ReactNode } from 'react';

export type FrameStyle = 'classic' | 'gold' | 'noir' | 'pastel-pink' | 'pastel-blue' | 'polka' | 'film' | 'none';
export type FilterStyle = 'none' | 'bw' | 'warm' | 'cool' | 'vivid' | 'fade';
export type AspectRatio = '1:1' | '4:3' | '16:9' | '9:16';
export type TimerDuration = 0 | 3 | 5 | 10;
export type GridLayoutId =
  | '2-side' | '2-stack'
  | '3-strip' | '3-footer'
  | '4-wide' | '4-medium' | '4-strip' | '4-strip-2'
  | '4-2x2' | '4-2x2-wide' | '4-2x2-v2'
  | '9-3x3';

export interface GridLayoutConfig {
  id: GridLayoutId;
  photoCount: number;
  cols: number;
  label: string;
  hasFooter?: boolean;
  thumbW: number;
  thumbH: number;
}

export const GRID_LAYOUTS: GridLayoutConfig[] = [
  { id: '2-side',     photoCount: 2, cols: 2, label: '2 Photos', thumbW: 5, thumbH: 3 },
  { id: '2-stack',    photoCount: 2, cols: 1, label: '2 Photos', thumbW: 3, thumbH: 5 },
  { id: '3-strip',    photoCount: 3, cols: 1, label: '3 Photos', thumbW: 2, thumbH: 5 },
  { id: '3-footer',   photoCount: 3, cols: 1, label: '3 Photos', hasFooter: true, thumbW: 2, thumbH: 5 },
  { id: '4-wide',     photoCount: 4, cols: 1, label: '4 Photos', thumbW: 3, thumbH: 7 },
  { id: '4-medium',   photoCount: 4, cols: 1, label: '4 Photos', thumbW: 2, thumbH: 6 },
  { id: '4-strip',    photoCount: 4, cols: 1, label: '4 Photos', thumbW: 1, thumbH: 4 },
  { id: '4-strip-2',  photoCount: 4, cols: 1, label: '4 Photos', thumbW: 2, thumbH: 7 },
  { id: '4-2x2',      photoCount: 4, cols: 2, label: '4 Photos', thumbW: 4, thumbH: 5 },
  { id: '4-2x2-wide', photoCount: 4, cols: 2, label: '4 Photos', thumbW: 5, thumbH: 6 },
  { id: '4-2x2-v2',   photoCount: 4, cols: 2, label: '4 Photos', thumbW: 1, thumbH: 1 },
  { id: '9-3x3',      photoCount: 9, cols: 3, label: '9 Photos', thumbW: 1, thumbH: 1 },
];

interface PhotoboothContextType {
  photos: string[];
  addPhoto: (photoDataUrl: string) => void;
  clearPhotos: () => void;
  selectedFrame: FrameStyle;
  setSelectedFrame: (frame: FrameStyle) => void;
  selectedFilter: FilterStyle;
  setSelectedFilter: (filter: FilterStyle) => void;
  aspectRatio: AspectRatio;
  setAspectRatio: (ratio: AspectRatio) => void;
  timerDuration: TimerDuration;
  setTimerDuration: (duration: TimerDuration) => void;
  cameraPermission: 'unknown' | 'granted' | 'denied';
  setCameraPermission: (status: 'unknown' | 'granted' | 'denied') => void;
  gridLayout: GridLayoutId;
  setGridLayout: (layout: GridLayoutId) => void;
}

const PhotoboothContext = createContext<PhotoboothContextType | undefined>(undefined);

export function PhotoboothProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedFrame, setSelectedFrame] = useState<FrameStyle>('classic');
  const [selectedFilter, setSelectedFilter] = useState<FilterStyle>('none');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [timerDuration, setTimerDuration] = useState<TimerDuration>(3);
  const [cameraPermission, setCameraPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [gridLayout, setGridLayout] = useState<GridLayoutId>('4-strip');

  const addPhoto = (photo: string) => setPhotos(prev => [...prev, photo]);
  const clearPhotos = () => setPhotos([]);

  return (
    <PhotoboothContext.Provider value={{
      photos, addPhoto, clearPhotos,
      selectedFrame, setSelectedFrame,
      selectedFilter, setSelectedFilter,
      aspectRatio, setAspectRatio,
      timerDuration, setTimerDuration,
      cameraPermission, setCameraPermission,
      gridLayout, setGridLayout,
    }}>
      {children}
    </PhotoboothContext.Provider>
  );
}

export function usePhotobooth() {
  const context = useContext(PhotoboothContext);
  if (context === undefined) throw new Error('usePhotobooth must be used within a PhotoboothProvider');
  return context;
}
