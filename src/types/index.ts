
export type FileItem = {
  id: string;
  name: string;
  type: 'image' | 'document' | 'video' | 'other' | 'folder';
  size: string;
  url: string;
  lastModified: string;
};

export type GridSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type CustomUnit = {
    id: string;
    userId: string;
    customUnitName: string;
    customUnitSymbol: string;
    customUnitImg?: string;
    customUnitPrompt?: string;
    customUnitType: string;
    customUnitBase: string;
    customUnitBaseQty: string;
    timestamp: {
        seconds: number;
        nanoseconds: number;
    }
}

export type ImageLibraryItem = {
    id: string;
    userId: string;
    libImgName: string;
    libImgCategory?: string;
    libImg: string;
    libPrompt?: string;
    libImgDesc?: string;
    timestamp: {
        seconds: number;
        nanoseconds: number;
    }
}
