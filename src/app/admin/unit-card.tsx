'use client';

import Image from 'next/image';
import type { CustomUnit } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { Ruler } from 'lucide-react';

type UnitCardProps = {
  unit: CustomUnit;
  isSelected: boolean;
  onSelectionChange: (id: string, selected: boolean) => void;
  gridSize: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
};

const sizeClasses = {
  xs: { card: 'w-24', text: 'text-[10px]' },
  sm: { card: 'w-32', text: 'text-xs' },
  md: { card: 'w-40', text: 'text-sm' },
  lg: { card: 'w-56', text: 'text-base' },
  xl: { card: 'w-72', text: 'text-lg' },
};

export default function UnitCard({
  unit,
  isSelected,
  onSelectionChange,
  gridSize,
}: UnitCardProps) {

  return (
    <div className={cn(sizeClasses[gridSize].card)}>
      <Card
        className={cn(
          'relative group overflow-hidden transition-all duration-200 ease-in-out cursor-pointer h-full bg-card hover:shadow-lg hover:border-primary',
          isSelected && 'border-primary ring-2 ring-primary'
        )}
        onClick={() => onSelectionChange(unit.id, !isSelected)}
      >
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectionChange(unit.id, !!checked)}
          className="absolute top-2 left-2 z-10 bg-background/80 hover:bg-background data-[state=checked]:bg-primary"
          aria-label={`Select ${unit.customUnitName}`}
        />
        <CardContent className="flex flex-col items-center justify-start p-0 h-full">
          <div className="relative w-full aspect-[4/3] bg-muted/30">
            {unit.customUnitImg ? (
              <Image
                src={unit.customUnitImg}
                alt={unit.customUnitName}
                fill
                className="object-cover"
              />
            ) : (
              <div className="p-2 h-full w-full flex items-center justify-center">
                <Ruler className="h-1/2 w-1/2 text-muted-foreground/50" />
              </div>
            )}
          </div>
          <div className="text-left w-full mt-1 p-2">
            <p
              className={cn(
                'font-semibold break-words truncate',
                sizeClasses[gridSize].text
              )}
            >
              {unit.customUnitName}
            </p>
             <p className={cn("text-muted-foreground break-all", sizeClasses[gridSize].text)}>
                ({unit.customUnitSymbol})
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
