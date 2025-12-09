
"use client";

import * as React from "react";
import type { FileItem, GridSize } from "@/types";
import { Button } from "@/components/ui/button";
import { FileCard } from "@/components/file-card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Upload, Download, Trash2, LayoutGrid, ServerCrash, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFirebase } from "@/firebase";
import { getStorage, ref, uploadBytes, listAll, getDownloadURL, getMetadata, deleteObject } from "firebase/storage";
import { useUser } from "@/firebase/provider";

const gridLayouts: Record<GridSize, string> = {
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-8",
};

export default function FileManagerPage() {
  const [files, setFiles] = React.useState<FileItem[]>([]);
  const [selectedFiles, setSelectedFiles] = React.useState<Set<string>>(new Set());
  const [gridSize, setGridSize] = React.useState<GridSize>("md");
  const [isLoading, setIsLoading] = React.useState(true);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useUser();
  const { firebaseApp } = useFirebase();
  const storage = getStorage(firebaseApp);

  const fetchFiles = React.useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    const userFilesRef = ref(storage, `users/${user.uid}/files`);
    try {
      const res = await listAll(userFilesRef);
      const filesData = await Promise.all(
        res.items.map(async (itemRef) => {
          const url = await getDownloadURL(itemRef);
          const metadata = await getMetadata(itemRef);
          const fileType = metadata.contentType?.startsWith("image/") ? "image" :
                           metadata.contentType?.startsWith("video/") ? "video" :
                           metadata.contentType === "application/pdf" ? "document" : "other";

          return {
            id: itemRef.name,
            name: metadata.name || "Unknown file",
            type: fileType,
            size: `${((metadata.size || 0) / 1024 / 1024).toFixed(2)} MB`,
            url: url,
            lastModified: metadata.timeCreated ? new Date(metadata.timeCreated).toLocaleDateString() : "Unknown",
          } as FileItem;
        })
      );
      setFiles(filesData);
    } catch (error) {
      console.error("Error fetching files:", error);
      toast({
        title: "Error fetching files",
        description: "Could not load your files from storage.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [storage, user, toast]);

  React.useEffect(() => {
    if (user) {
      fetchFiles();
    } else {
      setIsLoading(false);
      setFiles([]);
    }
  }, [user, fetchFiles]);
  
  const handleSelectionChange = (id: string, isSelected: boolean) => {
    setSelectedFiles(prev => {
      const newSelection = new Set(prev);
      if (isSelected) {
        newSelection.add(id);
      } else {
        newSelection.delete(id);
      }
      return newSelection;
    });
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) {
      toast({ title: "Not Authenticated", description: "You must be logged in to upload files.", variant: "destructive" });
      return;
    }
    const uploadedFiles = event.target.files;
    if (uploadedFiles) {
        setIsLoading(true);
        try {
            await Promise.all(Array.from(uploadedFiles).map(file => {
                const fileRef = ref(storage, `users/${user.uid}/files/${file.name}`);
                return uploadBytes(fileRef, file);
            }));
            toast({ title: "Upload successful!", description: "Your files have been uploaded." });
            fetchFiles(); // Refresh file list
        } catch (error) {
            console.error("Upload failed:", error);
            toast({ title: "Upload Failed", description: "There was an error uploading your files.", variant: "destructive"});
        } finally {
            setIsLoading(false);
        }
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    const filesToDelete = Array.from(selectedFiles);
    try {
        await Promise.all(filesToDelete.map(fileName => {
            const fileRef = ref(storage, `users/${user.uid}/files/${fileName}`);
            return deleteObject(fileRef);
        }));
        toast({ title: "Files Deleted", description: "The selected files have been removed."});
        setFiles(files.filter(file => !selectedFiles.has(file.id)));
        setSelectedFiles(new Set());
    } catch (error) {
        console.error("Delete failed:", error);
        toast({ title: "Delete Failed", description: "There was an error deleting the files.", variant: "destructive"});
    }
  };

  const handleDownload = async () => {
    for (const fileId of selectedFiles) {
      const file = files.find(f => f.id === fileId);
      if (file && file.url && file.type !== 'folder') {
        try {
          const response = await fetch(file.url);
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', file.name);
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } catch (error) {
          console.error('Download failed for:', file.name, error);
          toast({
            title: "Download Failed",
            description: `Could not download ${file.name}.`,
            variant: "destructive",
          });
        }
      }
    }
  };

  const numSelected = selectedFiles.size;

  if (!user) {
    return (
        <div className="container mx-auto px-4 py-8 text-center">
            <h1 className="text-3xl font-bold font-headline">File Manager</h1>
            <p className="mt-4 text-lg text-muted-foreground">Please sign in to manage your files.</p>
        </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold font-headline">File Manager</h1>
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

          <Button onClick={handleUploadClick}>
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </Button>
          <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" multiple />

          {numSelected > 0 && (
            <>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />({numSelected})
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                <Trash2 className="mr-2 h-4 w-4" />({numSelected})
              </Button>
            </>
          )}
        </div>
      </div>

      {isLoading ? (
         <div className="flex flex-col items-center justify-center text-center py-24 rounded-lg border-2 border-dashed">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
            <h2 className="mt-4 text-xl font-semibold font-headline">Loading Files...</h2>
            <p className="mt-2 text-muted-foreground">Please wait while we fetch your files.</p>
        </div>
      ) : files.length > 0 ? (
        <div className={`flex flex-wrap justify-center sm:justify-start ${gridLayouts[gridSize]}`}>
          {files.map(file => (
            <FileCard
              key={file.id}
              file={file}
              isSelected={selectedFiles.has(file.id)}
              onSelectionChange={handleSelectionChange}
              gridSize={gridSize}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center py-24 rounded-lg border-2 border-dashed">
            <ServerCrash className="h-16 w-16 text-muted-foreground" />
            <h2 className="mt-4 text-xl font-semibold font-headline">No Files Found</h2>
            <p className="mt-2 text-muted-foreground">Upload your first file to get started.</p>
            <Button className="mt-6" onClick={handleUploadClick}>
                <Upload className="mr-2 h-4 w-4" /> Upload File
            </Button>
        </div>
      )}
    </div>
  );
}
