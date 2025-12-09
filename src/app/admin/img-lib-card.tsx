
"use client";

import Image from "next/image";
import type { ImageLibraryItem } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { ImageIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type ImgLibCardProps = {
  item: ImageLibraryItem;
  isSelected: boolean;
  onSelectionChange: (id: string, selected: boolean) => void;
  gridSize: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onCardClick: () => void;
};

const sizeClasses = {
    xs: { card: 'w-24', text: 'text-[10px]' },
    sm: { card: 'w-32', text: 'text-xs' },
    md: { card: 'w-40', text: 'text-sm' },
    lg: { card: 'w-56', text: 'text-base' },
    xl: { card: 'w-72', text: 'text-lg' },
};

export default function ImgLibCard({ item, isSelected, onSelectionChange, gridSize, onCardClick }: ImgLibCardProps) {

  const handleCardClick = (e: React.MouseEvent) => {
    // Allow clicking the checkbox without opening the modal
    if ((e.target as HTMLElement).closest('[role="checkbox"]')) {
      return;
    }
    onCardClick();
  }

  return (
    <div
        className={cn("w-full h-auto", sizeClasses[gridSize].card)}
        style={{ '--card-width': sizeClasses[gridSize].card } as React.CSSProperties}
    >
        <Card
        className={cn(
            "relative group overflow-hidden transition-all duration-200 ease-in-out cursor-pointer h-full bg-black/50 hover:shadow-lg hover:border-primary",
            isSelected && "border-primary ring-2 ring-primary"
        )}
        >
            <div className="absolute top-2 left-2 z-10">
                <Checkbox
                    checked={isSelected}
                    onCheckedChange={(checked) => onSelectionChange(item.id, !!checked)}
                    className="bg-background/80 hover:bg-background data-[state=checked]:bg-primary"
                    aria-label={`Select ${item.libImgName}`}
                />
            </div>
            <CardContent className="flex flex-col items-center justify-start p-0 h-full" onClick={handleCardClick}>
                <div className="relative w-full aspect-[4/3] bg-black">
                {item.libImg ? (
                    <Image
                    src={item.libImg}
                    alt={item.libImgName}
                    fill
                    className="object-contain" // Use contain to show the whole image
                    />
                ) : (
                    <div className="p-2 h-full w-full flex items-center justify-center">
                        <ImageIcon className="h-1/2 w-1/2 text-muted-foreground/50" />
                    </div>
                )}
                </div>
                <div className="text-left w-full mt-1 p-2">
                    <p className={cn("font-semibold break-words truncate text-white", sizeClasses[gridSize].text)}>
                        {item.libImgName}
                    </p>
                    {item.libImgCategory && (
                         <Badge variant="secondary" className={cn("mt-1", sizeClasses[gridSize].text)}>
                            {item.libImgCategory}
                        </Badge>
                    )}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
