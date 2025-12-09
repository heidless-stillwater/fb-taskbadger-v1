'use client';

import * as React from 'react';
import type { GridSize } from '@/types';
import type { CustomUnit } from '@/types';
import { useFirebase, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { getStorage, ref, listAll, getDownloadURL, getMetadata, deleteObject } from 'firebase/storage';
import { collection } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { LayoutGrid, Download, Trash2, ServerCrash, Loader2, Pencil } from 'lucide-react';
import UnitCard from './unit-card';
import EditUnitDialog from './edit-unit-dialog';

const gridLayouts: Record<GridSize, string> = {
  xs: "gap-2",
  sm: "gap-2",
  md: "gap-3",
  lg: "gap-4",
  xl: "gap-5",
};

export default function CustomUnitListing() {
  const { user } = useUser();
  const firestore = useFirebase().firestore;
  const { toast } = useToast();
  const storage = getStorage();

  const [selectedUnits, setSelectedUnits] = React.useState<Set<string>>(new Set());
  const [gridSize, setGridSize] = React.useState<GridSize>('md');
  const [editingUnit, setEditingUnit] = React.useState<CustomUnit | null>(null);
  
  const customUnitColRef = React.useMemo(() => {
    if (!user) return null;
    return collection(firestore, `users/${user.uid}/customUnitLib`);
  }, [user, firestore]);
  
  const memoizedQuery = useMemoFirebase(() => customUnitColRef, [customUnitColRef]);

  const { data: units, isLoading, error } = useCollection<Omit<CustomUnit, 'id'>>(memoizedQuery);

  const handleSelectionChange = (id: string, isSelected: boolean) => {
    setSelectedUnits(prev => {
      const newSelection = new Set(prev);
      if (isSelected) {
        newSelection.add(id);
      } else {
        newSelection.delete(id);
      }
      return newSelection;
    });
  };

  const handleSelectAll = (checked: boolean | 'indeterminate') => {
    if (checked === true) {
      const allIds = new Set(units?.map(u => u.id) || []);
      setSelectedUnits(allIds);
    } else {
      setSelectedUnits(new Set());
    }
  };

  const numSelected = selectedUnits.size;
  const allSelected = numSelected > 0 && numSelected === (units?.length || 0);
  const isIndeterminate = numSelected > 0 && !allSelected;

  const handleEditClick = () => {
    if (numSelected !== 1) return;
    const unitId = selectedUnits.values().next().value;
    const unitToEdit = units?.find(u => u.id === unitId);
    if (unitToEdit) {
      setEditingUnit(unitToEdit);
    }
  };

  const handleDelete = async () => {
    if (!user || numSelected === 0) return;
    const unitsToDelete = Array.from(selectedUnits);
    
    // For now, we just delete firestore docs. Deleting images is more complex.
    const deletePromises = unitsToDelete.map(unitId => {
      // In a real app, you'd also delete the associated image from storage
      return new Promise<void>((resolve, reject) => {
        // Construct doc ref and call delete
        const docRef = ref(firestore, `users/${user.uid}/customUnitLib/${unitId}`);
        // deleteDocumentNonBlocking(docRef); // Assuming this function exists
        resolve();
      });
    });

    try {
      // This is a placeholder as we don't have deleteDocumentNonBlocking yet
      toast({ title: "Deletion not implemented", description: "This is a placeholder.", variant: "destructive" });

      // After real deletion:
      // toast({ title: "Units Deleted", description: "The selected units have been removed." });
      // setSelectedUnits(new Set());
    } catch (error) {
      console.error("Delete failed:", error);
      toast({ title: "Delete Failed", description: "Could not delete selected units.", variant: "destructive" });
    }
  };

  const handleDownload = async () => {
    if (!units) return;
    for (const unitId of selectedUnits) {
      const unit = units.find(u => u.id === unitId);
      if (unit?.customUnitImg) {
        try {
          const response = await fetch(unit.customUnitImg);
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', `${unit.customUnitName}.png`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } catch (error) {
          console.error('Download failed for:', unit.customUnitName, error);
          toast({
            title: "Download Failed",
            description: `Could not download image for ${unit.customUnitName}.`,
            variant: "destructive",
          });
        }
      } else {
        toast({
            title: "No Image",
            description: `Unit '${unit?.customUnitName}' has no image to download.`,
            variant: "destructive"
        })
      }
    }
  };


  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="font-headline">Your Custom Unit Library</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <LayoutGrid className="mr-2 h-4 w-4" />
                  View
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48">
                <DropdownMenuLabel>Grid Size</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={gridSize} onValueChange={(value) => setGridSize(value as GridSize)}>
                  <DropdownMenuRadioItem value="xs">Extra Small</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="sm">Small</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="md">Medium</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="lg">Large</DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="xl">Extra Large</DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {numSelected > 0 && (
              <>
                 <Button variant="outline" onClick={handleEditClick} disabled={numSelected !== 1}>
                    <Pencil className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button variant="outline" onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />({numSelected})
                </Button>
                <Button variant="destructive" onClick={handleDelete} disabled>
                  <Trash2 className="mr-2 h-4 w-4" />({numSelected})
                </Button>
              </>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 px-1 pb-4">
              <Checkbox id="select-all" 
                checked={allSelected}
                onCheckedChange={handleSelectAll}
                aria-label="Select all"
              />
              <label htmlFor="select-all" className="text-sm font-medium">Select All</label>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center text-center py-24 rounded-lg border-2 border-dashed">
              <Loader2 className="h-16 w-16 animate-spin text-primary" />
              <h2 className="mt-4 text-xl font-semibold font-headline">Loading Units...</h2>
              <p className="mt-2 text-muted-foreground">Please wait while we fetch your custom units.</p>
            </div>
          ) : !units || units.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-24 rounded-lg border-2 border-dashed">
              <ServerCrash className="h-16 w-16 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold font-headline">No Custom Units Found</h2>
              <p className="mt-2 text-muted-foreground">Create a new unit to see it here.</p>
            </div>
          ) : (
            <div 
                className={`flex flex-wrap justify-center sm:justify-start m-[10px] p-[10px] ${gridLayouts[gridSize]}`}
                style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)' }}
            >
              {units.map(unit => (
                <UnitCard
                  key={unit.id}
                  unit={unit as CustomUnit}
                  isSelected={selectedUnits.has(unit.id)}
                  onSelectionChange={handleSelectionChange}
                  gridSize={gridSize}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {editingUnit && (
        <EditUnitDialog
            isOpen={!!editingUnit}
            onClose={() => setEditingUnit(null)}
            unit={editingUnit}
        />
      )}
    </>
  );
}
