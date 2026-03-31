import React, { createContext, useContext, useState, ReactNode } from 'react';

export type FrameStyle = 'classic' | 'gold' | 'noir' | 'pastel-pink' | 'pastel-blue' | 'polka' | 'film' | 'none';
export type FilterStyle = 'none' | 'bw' | 'warm' | 'cool' | 'vivid' | 'fade';
export type AspectRatio = '1:1' | '4:3' | '16:9' | '9:16';
export type TimerDuration = 0 | 3 | 5 | 10;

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
}

const PhotoboothContext = createContext<PhotoboothContextType | undefined>(undefined);

export function PhotoboothProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedFrame, setSelectedFrame] = useState<FrameStyle>('classic');
  const [selectedFilter, setSelectedFilter] = useState<FilterStyle>('none');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [timerDuration, setTimerDuration] = useState<TimerDuration>(3);
  const [cameraPermission, setCameraPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');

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
