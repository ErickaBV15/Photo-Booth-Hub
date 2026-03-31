import React, { createContext, useContext, useState, ReactNode } from 'react';

export type FrameStyle = 'classic' | 'gold' | 'noir' | 'pastel' | 'none';
export type FilterStyle = 'none' | 'bw' | 'warm' | 'cool' | 'vivid' | 'fade';

interface PhotoboothContextType {
  photos: string[];
  addPhoto: (photoDataUrl: string) => void;
  clearPhotos: () => void;
  selectedFrame: FrameStyle;
  setSelectedFrame: (frame: FrameStyle) => void;
  selectedFilter: FilterStyle;
  setSelectedFilter: (filter: FilterStyle) => void;
}

const PhotoboothContext = createContext<PhotoboothContextType | undefined>(undefined);

export function PhotoboothProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<string[]>([]);
  const [selectedFrame, setSelectedFrame] = useState<FrameStyle>('classic');
  const [selectedFilter, setSelectedFilter] = useState<FilterStyle>('none');

  const addPhoto = (photo: string) => {
    setPhotos(prev => [...prev, photo]);
  };

  const clearPhotos = () => {
    setPhotos([]);
  };

  return (
    <PhotoboothContext.Provider value={{
      photos, addPhoto, clearPhotos,
      selectedFrame, setSelectedFrame,
      selectedFilter, setSelectedFilter
    }}>
      {children}
    </PhotoboothContext.Provider>
  );
}

export function usePhotobooth() {
  const context = useContext(PhotoboothContext);
  if (context === undefined) {
    throw new Error('usePhotobooth must be used within a PhotoboothProvider');
  }
  return context;
}
