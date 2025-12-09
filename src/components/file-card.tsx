"use client";

import Image from "next/image";
import type { FileItem } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { FileText, Folder, Film, Image as ImageIcon } from "lucide-react";

type FileCardProps = {
  file: FileItem;
  isSelected: boolean;
  onSelectionChange: (id: string, selected: boolean) => void;
  gridSize: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
};

const iconMap = {
  image: <ImageIcon className="h-full w-full text-muted-foreground/50" />,
  document: <FileText className="h-full w-full text-muted-foreground/50" />,
  video: <Film className="h-full w-full text-muted-foreground/50" />,
  folder: <Folder className="h-full w-full text-muted-foreground/50" />,
  other: <FileText className="h-full w-full text-muted-foreground/50" />,
};

const sizeClasses = {
  xs: { card: 'w-20 h-24', image: 'h-12', text: 'text-[10px]' },
  sm: { card: 'w-28 h-32', image: 'h-16', text: 'text-xs' },
  md: { card: 'w-36 h-40', image: 'h-20', text: 'text-xs' },
  lg: { card: 'w-48 h-52', image: 'h-28', text: 'text-sm' },
  xl: { card: 'w-60 h-64', image: 'h-36', text: 'text-base' },
};

export function FileCard({ file, isSelected, onSelectionChange, gridSize }: FileCardProps) {
  return (
    <Card
      className={cn(
        "relative group overflow-hidden transition-all duration-200 ease-in-out cursor-pointer hover:shadow-md hover:border-primary",
        isSelected && "border-primary shadow-lg",
        sizeClasses[gridSize].card
      )}
      onClick={() => onSelectionChange(file.id, !isSelected)}
    >
      <CardContent className="flex flex-col items-center justify-center p-2 h-full">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectionChange(file.id, !!checked)}
          className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity"
          aria-label={`Select ${file.name}`}
        />
        <div className={cn("relative w-full flex items-center justify-center", sizeClasses[gridSize].image)}>
          {file.type === 'image' ? (
            <Image
              src={file.url}
              alt={file.name}
              fill
              className="object-cover rounded-sm"
            />
          ) : (
             <div className="p-2 h-full w-full">{iconMap[file.type]}</div>
          )}
        </div>
        <p className={cn("mt-2 text-center break-all", sizeClasses[gridSize].text)}>
          {file.name}
        </p>
      </CardContent>
    </Card>
  );
}
