'use client';

import { useState, useEffect, useMemo, ChangeEvent } from 'react';
import { Plus, Upload, Download, Trash2, MoreVertical, Loader2, Folder } from 'lucide-react';
import type { AppFile } from '@/types';
import { FileTypeIcon } from './file-type-icon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogClose } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

const initialFiles: AppFile[] = [
  { id: '1', name: 'project-brief.pdf', size: '2.3 MB', uploadDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), type: 'application/pdf' },
  { id: '2', name: 'logo-design.png', size: '856 KB', uploadDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), type: 'image/png' },
  { id: '3', name: 'quarterly-report.docx', size: '5.1 MB', uploadDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
  { id: '4', name: 'website-backup.zip', size: '54.2 MB', uploadDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), type: 'application/zip' },
  { id: '5', name: 'product-demo.mp4', size: '25.6 MB', uploadDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), type: 'video/mp4' },
];

function formatBytes(bytes: number, decimals = 2): string {
  if (!+bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

export default function FileManager() {
  const [files, setFiles] = useState<AppFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<AppFile | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    setFiles(initialFiles);
  }, []);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileToUpload(e.target.files[0]);
    } else {
      setFileToUpload(null);
    }
  };

  const handleUpload = async () => {
    if (!fileToUpload) return;
    setIsUploading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    const newFile: AppFile = {
      id: crypto.randomUUID(),
      name: fileToUpload.name,
      size: formatBytes(fileToUpload.size),
      uploadDate: new Date(),
      type: fileToUpload.type,
    };
    setFiles(prevFiles => [newFile, ...prevFiles]);
    setIsUploading(false);
    setFileToUpload(null);
    setIsUploadDialogOpen(false);
    toast({
      title: 'File Uploaded!',
      description: `${newFile.name} has been successfully uploaded.`,
      className: 'bg-accent text-accent-foreground',
    });
  };

  const handleDelete = () => {
    if (!fileToDelete) return;
    setFiles(prevFiles => prevFiles.filter(file => file.id !== fileToDelete.id));
    toast({
      title: 'File Deleted',
      description: `${fileToDelete.name} has been removed.`,
      variant: 'destructive',
    });
    setFileToDelete(null);
  };
  
  const handleDownload = (file: AppFile) => {
    toast({
      title: 'Preparing Download',
      description: `Your download for ${file.name} will start shortly.`,
    });
    const blob = new Blob([`This is a dummy file content for ${file.name}`], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const sortedFiles = useMemo(() => files.slice().sort((a,b) => b.uploadDate.getTime() - a.uploadDate.getTime()), [files]);

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="sticky top-0 z-10 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <Folder className="h-8 w-8 text-primary" />
              <h1 className="text-2xl font-bold text-foreground">
                fb-taskbadger-v1
              </h1>
            </div>
            <Dialog open={isUploadDialogOpen} onOpenChange={(isOpen) => { setIsUploadDialogOpen(isOpen); if(!isOpen) setFileToUpload(null); }}>
              <DialogTrigger asChild>
                <Button>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload File
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Upload File</DialogTitle>
                  <CardDescription>Drag and drop a file or click to select.</CardDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="flex items-center justify-center w-full">
                      <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted hover:bg-muted/80">
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                              <Upload className="w-8 h-8 mb-4 text-muted-foreground" />
                              <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                              {fileToUpload && <p className="text-xs text-muted-foreground">{fileToUpload.name}</p>}
                          </div>
                          <Input id="file-upload" type="file" className="hidden" onChange={handleFileSelect} disabled={isUploading} />
                      </label>
                  </div> 
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline" disabled={isUploading}>Cancel</Button>
                  </DialogClose>
                  <Button onClick={handleUpload} disabled={!fileToUpload || isUploading}>
                    {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Upload
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>
      
      <main className="flex-1 container mx-auto p-4 sm:p-6 lg:p-8">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle>My Files</CardTitle>
            <CardDescription>You have {files.length} file(s) in your storage.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Size</TableHead>
                    <TableHead>Date Uploaded</TableHead>
                    <TableHead className="w-12 text-right"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedFiles.length > 0 ? (
                    sortedFiles.map(file => (
                      <TableRow key={file.id} className="group">
                        <TableCell><FileTypeIcon type={file.type} /></TableCell>
                        <TableCell className="font-medium">{file.name}</TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground">{file.size}</TableCell>
                        <TableCell className="text-muted-foreground">{formatDistanceToNow(file.uploadDate, { addSuffix: true })}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">File actions for {file.name}</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleDownload(file)} className="cursor-pointer">
                                <Download className="mr-2 h-4 w-4" />
                                <span>Download</span>
                              </DropdownMenuItem>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} onClick={() => setFileToDelete(file)} className="cursor-pointer">
                                  <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                                  <span className="text-destructive">Delete</span>
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                        No files yet. Start by uploading a file.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>

      <AlertDialog open={!!fileToDelete} onOpenChange={(open) => !open && setFileToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete <strong>{fileToDelete?.name}</strong> from your storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
