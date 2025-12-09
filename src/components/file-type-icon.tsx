'use client';

import { useMemo } from 'react';
import { File as FileIcon, FileText, Image as ImageIcon, Music, Video, FileArchive } from 'lucide-react';

export const FileTypeIcon = ({ type, className }: { type: string, className?: string }) => {
    const defaultClassName = "w-5 h-5 text-muted-foreground";
    const combinedClassName = className ? `${defaultClassName} ${className}` : defaultClassName;

    const icon = useMemo(() => {
        if (type.startsWith('image/')) return <ImageIcon className={combinedClassName} />;
        if (type.startsWith('video/')) return <Video className={combinedClassName} />;
        if (type.startsWith('audio/')) return <Music className={combinedClassName} />;
        if (type.includes('pdf')) return <FileText className={combinedClassName} />;
        if (type.includes('zip') || type.includes('archive')) return <FileArchive className={combinedClassName} />;
        if (type.includes('word')) return <FileText className={combinedClassName} />;
        return <FileIcon className={combinedClassName} />;
    }, [type, combinedClassName]);

    return icon;
};
