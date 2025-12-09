
"use client";

import Image from "next/image";
import type { CustomUnit } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Ruler } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";

type UnitCardProps = {
  unit: CustomUnit;
  isSelected: boolean;
  onSelectionChange: (id: string, selected: boolean) => void;
  gridSize: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
};

const sizeClasses = {
    xs: { card: 'w-20 h-28', image: 'h-20', text: 'text-[10px]' },
    sm: { card: 'w-28 h-36', image: 'h-28', text: 'text-xs' },
    md: { card: 'w-36 h-44', image: 'h-36', text: 'text-xs' },
    lg: { card: 'w-48 h-56', image: 'h-44', text: 'text-sm' },
    xl: { card: 'w-60 h-68', image: 'h-56', text: 'text-base' },
  };

export default function UnitCard({ unit, isSelected, onSelectionChange, gridSize }: UnitCardProps) {
  const placeholderImg = PlaceHolderImages.find(p => p.id === 'file-1');

  return (
    <Card
      className={cn(
        "relative group overflow-hidden transition-all duration-200 ease-in-out cursor-pointer hover:shadow-md hover:border-primary",
        isSelected && "border-primary shadow-lg",
        sizeClasses[gridSize].card
      )}
      onClick={() => onSelectionChange(unit.id, !isSelected)}
    >
      <CardContent className="flex flex-col items-center justify-start p-0 h-full">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectionChange(unit.id, !!checked)}
          className="absolute top-2 left-2 z-10 bg-background/80 hover:bg-background transition-opacity"
          aria-label={`Select ${unit.customUnitName}`}
        />
        <div className={cn("relative w-full flex items-center justify-center", sizeClasses[gridSize].image)}>
          {unit.customUnitImg ? (
            <Image
              src={unit.customUnitImg}
              alt={unit.customUnitName}
              fill
              className="object-cover rounded-sm"
            />
          ) : (
             <div className="p-2 h-full w-full"><Ruler className="h-full w-full text-muted-foreground/50" /></div>
          )}
        </div>
        <div className="text-center w-full mt-1 px-1">
            <p className={cn("font-semibold break-all truncate", sizeClasses[gridSize].text)}>
                {unit.customUnitName}
            </p>
            <p className={cn("text-muted-foreground break-all", sizeClasses[gridSize].text)}>
                ({unit.customUnitSymbol})
            </p>
        </div>
      </CardContent>
    </Card>
  );
}
