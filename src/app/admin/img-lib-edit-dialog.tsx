
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, updateDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, serverTimestamp, collection } from 'firebase/firestore';
import Image from 'next/image';
import { generateUnitImage } from '@/ai/flows/unit-image-flow';
import { Loader2, Wand2 } from 'lucide-react';
import type { ImageLibraryItem } from '@/types';

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const FormSchema = z.object({
  libImgName: z.string().min(2, { message: 'Image name must be at least 2 characters.' }),
  libImgCategory: z.string().optional(),
  libImgFile: z.any().optional(),
  libPrompt: z.string().optional(),
  libImgDesc: z.string().optional(),
});

type FormValues = z.infer<typeof FormSchema>;

interface ImgLibEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: ImageLibraryItem | null; // Null when creating a new item
}

function dataURItoFile(dataURI: string, filename: string): File {
    const arr = dataURI.split(',');
    if (arr.length < 2) throw new Error('Invalid data URI');
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch) throw new Error('Could not find MIME type');
    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
}

export default function ImgLibEditDialog({ isOpen, onClose, item }: ImgLibEditDialogProps) {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [previewImage, setPreviewImage] = React.useState<string | null>(item?.libImg || null);

  const isCreateMode = item === null;

  const formDefaultValues: FormValues = React.useMemo(() => ({
    libImgName: item?.libImgName || '',
    libImgCategory: item?.libImgCategory || '',
    libPrompt: item?.libPrompt || '',
    libImgDesc: item?.libImgDesc || '',
    libImgFile: undefined,
  }), [item]);

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: formDefaultValues,
  });

  React.useEffect(() => {
    form.reset(formDefaultValues);
    setPreviewImage(item?.libImg || null);
  }, [item, form, formDefaultValues]);


  const watchImageFile = form.watch('libImgFile');

  React.useEffect(() => {
    if (watchImageFile && watchImageFile.length > 0) {
      const file = watchImageFile[0];
      if (ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        const reader = new FileReader();
        reader.onloadend = () => setPreviewImage(reader.result as string);
        reader.readAsDataURL(file);
      } else {
        toast({ variant: 'destructive', title: 'Invalid File Type' });
      }
    }
  }, [watchImageFile, toast]);

  const handleGenerateImage = async () => {
    if (!user) return toast({ title: 'Authentication Required', variant: 'destructive' });

    const imgName = form.getValues('libImgName');
    const aiPrompt = form.getValues('libPrompt') || 'Brooding Hamster Gangster';

    if (!imgName && isCreateMode) return toast({ variant: 'destructive', title: 'Image Name Required' });
    
    setIsGenerating(true);
    try {
      const result = await generateUnitImage({ name: imgName || 'Generated Image', prompt: aiPrompt });
      setPreviewImage(result.imageUrl);
      const file = dataURItoFile(result.imageUrl, `${imgName || 'ai-gen'}.png`);
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      form.setValue('libImgFile', dataTransfer.files);
    } catch (error) {
      console.error('Error generating image:', error);
      toast({ variant: 'destructive', title: 'AI Image Generation Failed' });
    } finally {
      setIsGenerating(false);
    }
  };

  async function onSubmit(data: FormValues) {
    if (!user) return toast({ title: 'Authentication Required', variant: 'destructive' });
    setIsSubmitting(true);

    try {
      let imageUrl = item?.libImg;
      const imageFile = data.libImgFile?.[0];

      if (imageFile) {
        const timestamp = Date.now();
        const storagePath = `users/${user.uid}/badgerImgLib/${timestamp}-${imageFile.name}`;
        const storageRef = ref(storage, storagePath);
        const uploadResult = await uploadBytes(storageRef, imageFile);
        imageUrl = await getDownloadURL(uploadResult.ref);
      }

      if (!imageUrl && isCreateMode) {
        toast({ title: 'Image Required', description: 'Please upload or generate an image.', variant: 'destructive' });
        setIsSubmitting(false);
        return;
      }

      const itemData = {
        userId: user.uid,
        libImgName: data.libImgName,
        libImgCategory: data.libImgCategory || '',
        libPrompt: data.libPrompt || '',
        libImgDesc: data.libImgDesc || '',
        libImg: imageUrl,
        timestamp: serverTimestamp(),
      };

      if (isCreateMode) {
        const colRef = collection(firestore, 'users', user.uid, 'badgerImgLib');
        await addDocumentNonBlocking(colRef, itemData);
        toast({ title: 'Image Added!', description: `Successfully added '${data.libImgName}' to library.` });
      } else if(item) {
        const docRef = doc(firestore, 'users', user.uid, 'badgerImgLib', item.id);
        updateDocumentNonBlocking(docRef, itemData);
        toast({ title: 'Image Updated!', description: `Successfully updated '${data.libImgName}'.` });
      }

      onClose();
    } catch (error) {
      console.error('Error submitting form:', error);
      toast({ title: 'Error', description: 'Failed to save image details.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-headline text-2xl">
            {isCreateMode ? 'Create New Library Image' : 'Edit Image Details'}
          </DialogTitle>
          <DialogDescription>
            {isCreateMode ? 'Add a new image to your library.' : `Modify the details for "${item?.libImgName}".`}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form id="img-lib-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="aspect-[4/3] w-full bg-muted rounded-md flex items-center justify-center overflow-hidden">
                   {isGenerating ? (
                      <Loader2 className="h-16 w-16 animate-spin text-primary" />
                    ) : (
                      <Image
                          src={previewImage || 'https://placehold.co/800x600'}
                          alt="Image preview"
                          width={800}
                          height={600}
                          className="object-cover w-full h-full"
                      />
                    )}
                </div>
                 <FormField
                  control={form.control}
                  name="libImgFile"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Upload Image</FormLabel>
                      <FormControl>
                        <Input type="file" accept="image/*" onChange={e => field.onChange(e.target.files)} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <FormField control={form.control} name="libImgName" render={({ field }) => (<FormItem><FormLabel>Image Name</FormLabel><FormControl><Input placeholder="e.g., My Cool Image" {...field} /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="libImgCategory" render={({ field }) => (<FormItem><FormLabel>Category</FormLabel><FormControl><Input placeholder="e.g., Icons, Thumbnails" {...field} /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="libImgDesc" render={({ field }) => (<FormItem><FormLabel>Description</FormLabel><FormControl><Textarea placeholder="A short description of the image." {...field} /></FormControl><FormMessage /></FormItem>)} />
                <FormField control={form.control} name="libPrompt" render={({ field }) => (<FormItem><FormLabel>AI Prompt</FormLabel><FormControl><Textarea placeholder="e.g., a shiny gold coin, vector art style" {...field} /></FormControl><FormMessage /></FormItem>)} />
                 <Button type="button" onClick={handleGenerateImage} disabled={isGenerating}>
                    {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Wand2 className="mr-2 h-4 w-4" />}
                    Gen Image with AI
                </Button>
              </div>
            </div>
          </form>
        </Form>
        <DialogFooter className="pt-4 mt-4 border-t">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
             <Button type="submit" form="img-lib-form" size="lg" disabled={isSubmitting}>
                {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : (isCreateMode ? 'Create Image' : 'Save Changes')}
            </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
