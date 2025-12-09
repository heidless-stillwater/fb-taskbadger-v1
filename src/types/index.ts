
export type FileItem = {
  id: string;
  name: string;
  type: 'image' | 'document' | 'video' | 'other' | 'folder';
  size: string;
  url: string;
  lastModified: string;
};

export type GridSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
