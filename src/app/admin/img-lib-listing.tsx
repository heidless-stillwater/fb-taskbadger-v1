
'use client';

import * as React from 'react';
import type { GridSize, ImageLibraryItem } from '@/types';
import { useFirebase, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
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
import { LayoutGrid, Download, Trash2, ServerCrash, Loader2, Pencil, Upload, Plus } from 'lucide-react';
import ImgLibCard from './img-lib-card';
import ImgLibEditDialog from './img-lib-edit-dialog';
import { deleteDocumentNonBlocking } from '@/firebase';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { addDocumentNonBlocking } from '@/firebase';
import { serverTimestamp } from 'firebase/firestore';


const gridLayouts: Record<GridSize, string> = {
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-5",
  xl: "gap-6",
};

export default function ImgLibListing() {
  const { user } = useUser();
  const firestore = useFirebase().firestore;
  const { toast } = useToast();
  const storage = getStorage();
  const fileInputRef = React.useRef<HTMLInputElement>(null);


  const [selectedItems, setSelectedItems] = React.useState<Set<string>>(new Set());
  const [gridSize, setGridSize] = React.useState<GridSize>('sm');
  const [editingItem, setEditingItem] = React.useState<ImageLibraryItem | null>(null);
  const [isCreatingNew, setIsCreatingNew] = React.useState(false);
  
  const imgLibColRef = React.useMemo(() => {
    if (!user) return null;
    return collection(firestore, `users/${user.uid}/badgerImgLib`);
  }, [user, firestore]);
  
  const memoizedQuery = useMemoFirebase(() => imgLibColRef, [imgLibColRef]);

  const { data: images, isLoading, error } = useCollection<Omit<ImageLibraryItem, 'id'>>(memoizedQuery);

  const handleSelectionChange = (id: string, isSelected: boolean) => {
    setSelectedItems(prev => {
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
      const allIds = new Set(images?.map(u => u.id) || []);
      setSelectedItems(allIds);
    } else {
      setSelectedItems(new Set());
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !imgLibColRef) {
      toast({ title: "Not Authenticated", description: "You must be logged in to upload files.", variant: "destructive" });
      return;
    }
    const uploadedFiles = event.target.files;
    if (uploadedFiles) {
        for (const file of Array.from(uploadedFiles)) {
            const timestamp = Date.now();
            const storageRef = ref(storage, `users/${user.uid}/badgerImgLib/${timestamp}-${file.name}`);
            const uploadResult = await uploadBytes(storageRef, file);
            const downloadURL = await getDownloadURL(uploadResult.ref);
            
            await addDocumentNonBlocking(imgLibColRef, {
                userId: user.uid,
                libImgName: file.name,
                libImg: downloadURL,
                timestamp: serverTimestamp(),
            });
        }
        toast({ title: "Upload successful!", description: `${uploadedFiles.length} file(s) have been uploaded.` });
        if(fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const numSelected = selectedItems.size;
  const allSelected = numSelected > 0 && numSelected === (images?.length || 0);
  const isIndeterminate = numSelected > 0 && !allSelected;

  const handleEditClick = () => {
    if (numSelected !== 1) return;
    const itemId = selectedItems.values().next().value;
    const itemToEdit = images?.find(u => u.id === itemId);
    if (itemToEdit) {
      setEditingItem(itemToEdit as ImageLibraryItem);
    }
  };

  const handleCreateClick = () => {
    setIsCreatingNew(true);
  };

  const handleDelete = async () => {
    if (!user || numSelected === 0) return;
    const itemsToDelete = Array.from(selectedItems);
    
    // In a real app, you'd also delete the associated image from storage
    const deletePromises = itemsToDelete.map(itemId => {
      const docRef = doc(firestore, `users/${user.uid}/badgerImgLib/${itemId}`);
      return deleteDocumentNonBlocking(docRef);
    });

    try {
      await Promise.all(deletePromises);
      toast({ title: "Items Deleted", description: "The selected items have been removed." });
      setSelectedItems(new Set());
    } catch (error) {
      console.error("Delete failed:", error);
      toast({ title: "Delete Failed", description: "Could not delete selected items.", variant: "destructive" });
    }
  };

  const handleDownload = async () => {
    if (!images) return;
    for (const itemId of selectedItems) {
      const item = images.find(u => u.id === itemId);
      if (item?.libImg) {
        try {
          const response = await fetch(item.libImg);
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', `${item.libImgName}.png`);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } catch (error) {
          console.error('Download failed for:', item.libImgName, error);
          toast({
            title: "Download Failed",
            description: `Could not download image for ${item.libImgName}.`,
            variant: "destructive",
          });
        }
      } else {
        toast({
            title: "No Image",
            description: `Item '${item?.libImgName}' has no image to download.`,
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
            <CardTitle className="font-headline text-foreground">Your Image Library</CardTitle>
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

            <Button variant="outline" onClick={handleUploadClick}><Upload className="mr-2 h-4 w-4" /> Upload</Button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple accept="image/*" />

            <Button onClick={handleCreateClick}><Plus className="mr-2 h-4 w-4" /> Create</Button>

            {numSelected > 0 && (
              <>
                 <Button variant="outline" onClick={handleEditClick} disabled={numSelected !== 1}>
                    <Pencil className="mr-2 h-4 w-4" /> Edit
                </Button>
                <Button variant="outline" onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />({numSelected})
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                      <Trash2 className="mr-2 h-4 w-4" />({numSelected})
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete {numSelected} image(s).
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete}>Continue</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 px-1 pb-4">
              <Checkbox id="select-all-images" 
                checked={allSelected || isIndeterminate}
                onCheckedChange={handleSelectAll}
                aria-label="Select all images"
                className='bg-background data-[state=checked]:bg-primary'
              />
              <label htmlFor="select-all-images" className="text-sm font-medium text-foreground">Select All</label>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center text-center py-24 rounded-lg border-2 border-dashed">
              <Loader2 className="h-16 w-16 animate-spin text-primary" />
              <h2 className="mt-4 text-xl font-semibold font-headline">Loading Images...</h2>
            </div>
          ) : !images || images.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-24 rounded-lg border-2 border-dashed">
              <ServerCrash className="h-16 w-16 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold font-headline">No Images Found</h2>
              <p className="mt-2 text-muted-foreground">Upload or create an image to get started.</p>
            </div>
          ) : (
            <div className={`grid grid-cols-[repeat(auto-fill,minmax(max(120px,var(--card-width)),1fr))] ${gridLayouts[gridSize]}`}>
              {images.map(image => (
                <ImgLibCard
                  key={image.id}
                  item={image as ImageLibraryItem}
                  isSelected={selectedItems.has(image.id)}
                  onSelectionChange={handleSelectionChange}
                  gridSize={gridSize}
                  onCardClick={() => setEditingItem(image as ImageLibraryItem)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      {(editingItem || isCreatingNew) && (
        <ImgLibEditDialog
            isOpen={!!editingItem || isCreatingNew}
            onClose={() => {
                setEditingItem(null);
                setIsCreatingNew(false);
            }}
            item={editingItem}
        />
      )}
    </>
  );
}
