'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, serverTimestamp } from 'firebase/firestore';
import Image from 'next/image';
import { generateUnitImage } from '@/ai/flows/unit-image-flow';
import { Loader2, Wand2 } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const FormSchema = z.object({
  customUnitName: z.string().min(2, { message: 'Unit name must be at least 2 characters.' }),
  customUnitSymbol: z.string().min(1, { message: 'Symbol is required.' }),
  customUnitImgFile: z.any().optional(),
  customUnitType: z.string({ required_error: 'Please select a unit type.' }),
  customUnitBase: z.string({ required_error: 'Please select a base unit.' }),
  customUnitBaseQty: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, {
    message: 'Base quantity must be a positive number.',
  }),
  customUnitPrompt: z.string().optional(),
});

type FormValues = z.infer<typeof FormSchema>;

const formDefaultValues: FormValues = {
  customUnitName: '',
  customUnitSymbol: '',
  customUnitType: 'length',
  customUnitBase: 'meters',
  customUnitBaseQty: '',
  customUnitPrompt: '',
  customUnitImgFile: undefined,
};

// Helper to convert data URI to File
function dataURItoFile(dataURI: string, filename: string): File {
    const arr = dataURI.split(',');
    if (arr.length < 2) {
        throw new Error('Invalid data URI');
    }
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch || mimeMatch.length < 2) {
        throw new Error('Could not find MIME type in data URI');
    }
    const mime = mimeMatch[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, {type: mime});
}


export default function CreateUnitProcessor() {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [isSavingImage, setIsSavingImage] = React.useState(false);
  const [previewImage, setPreviewImage] = React.useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = React.useState<number | undefined>(16 / 9);
  const placeholderImg = PlaceHolderImages.find(p => p.id === 'file-1');

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: formDefaultValues,
  });

  const watchImageFile = form.watch('customUnitImgFile');

  const updateAspectRatio = (src: string) => {
    const img = document.createElement('img');
    img.onload = () => {
      setAspectRatio(img.naturalWidth / img.naturalHeight);
    };
    img.src = src;
  };

  React.useEffect(() => {
    if (watchImageFile && watchImageFile.length > 0) {
      const file = watchImageFile[0];
      if (ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          setPreviewImage(result);
          updateAspectRatio(result);
        };
        reader.readAsDataURL(file);
      } else {
        setPreviewImage(null);
        setAspectRatio(16/9);
        toast({
            variant: "destructive",
            title: "Invalid File Type",
            description: "Please select a valid image file (jpg, png, webp)."
        })
      }
    } else if (!form.formState.isSubmitSuccessful) {
        setPreviewImage(null);
        setAspectRatio(16/9);
    }
  }, [watchImageFile, toast, form.formState.isSubmitSuccessful]);

  const handleGenerateImage = async () => {
    if (!user) {
      toast({ title: 'Authentication Required', variant: 'destructive' });
      return;
    }
    const unitName = form.getValues('customUnitName');
    const aiPrompt = form.getValues('customUnitPrompt');

    if (!unitName) {
      toast({
        variant: 'destructive',
        title: 'Unit Name Required',
        description: 'Please enter a unit name before generating an image.',
      });
      return;
    }
    setIsGenerating(true);
    try {
      const result = await generateUnitImage({ name: unitName, prompt: aiPrompt || unitName });
      setPreviewImage(result.imageUrl);
      updateAspectRatio(result.imageUrl);
      
      const fileName = `${unitName.replace(/\s+/g, '_')}-ai.png`;
      const file = dataURItoFile(result.imageUrl, fileName);
      
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      form.setValue('customUnitImgFile', dataTransfer.files);
      
    } catch (error) {
      console.error('Error generating image:', error);
      toast({
        variant: 'destructive',
        title: 'AI Image Generation Failed',
        description: 'Could not generate image. Please try again.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveImage = async () => {
    if (!user) {
      toast({ title: 'Authentication Required', variant: 'destructive' });
      return;
    }
    const imageFile = form.getValues('customUnitImgFile')?.[0];
    if (!imageFile) {
      toast({ title: 'No Image to Save', description: 'Please upload or generate an image first.', variant: 'destructive' });
      return;
    }
    setIsSavingImage(true);
    try {
      const timestamp = Date.now();
      const fileName = form.getValues('customUnitName') || 'new-image';
      const badgerImgLibPath = `users/${user.uid}/badgerImgLib/${timestamp}-${fileName.replace(/\s+/g, '_')}.png`;
      const badgerStorageRef = ref(storage, badgerImgLibPath);
      await uploadBytes(badgerStorageRef, imageFile);
      const imageUrl = await getDownloadURL(badgerStorageRef);

      const badgerImgLibColRef = collection(firestore, 'users', user.uid, 'badgerImgLib');
      await addDocumentNonBlocking(badgerImgLibColRef, {
        userId: user.uid,
        libImgName: fileName,
        libImg: imageUrl,
        libPrompt: form.getValues('customUnitPrompt') || '',
        timestamp: serverTimestamp(),
      });
      toast({ title: 'Image Saved!', description: 'The preview image has been saved to your library.' });
    } catch (error) {
      console.error("Error saving image to library:", error);
      toast({ title: 'Save Failed', description: 'Could not save image to library.', variant: 'destructive' });
    } finally {
      setIsSavingImage(false);
    }
  };
  
  async function onSubmit(data: FormValues) {
    if (!user) {
      toast({ title: 'Authentication Required', description: 'Please sign in.', variant: 'destructive' });
      return;
    }
    setIsSubmitting(true);
    
    try {
        let imageUrl = '';
        const imageFile = data.customUnitImgFile?.[0];

        if (imageFile) {
            const timestamp = Date.now();
            const fileName = imageFile.name;
            const unitStoragePath = `users/${user.uid}/customUnitLib/${timestamp}-${fileName}`;
            const unitStorageRef = ref(storage, unitStoragePath);
            await uploadBytes(unitStorageRef, imageFile);
            imageUrl = await getDownloadURL(unitStorageRef);

            // Also save to general image library
            const badgerImgLibPath = `users/${user.uid}/badgerImgLib/${timestamp}-${fileName}`;
            const badgerStorageRef = ref(storage, badgerImgLibPath);
            await uploadBytes(badgerStorageRef, imageFile); // Duplicate upload
        }

        const unitData = {
            userId: user.uid,
            customUnitName: data.customUnitName,
            customUnitSymbol: data.customUnitSymbol,
            customUnitImg: imageUrl,
            customUnitPrompt: data.customUnitPrompt || '',
            customUnitType: data.customUnitType,
            customUnitBase: data.customUnitBase,
            customUnitBaseQty: data.customUnitBaseQty,
            timestamp: serverTimestamp(),
        };

        const customUnitColRef = collection(firestore, 'users', user.uid, 'customUnitLib');
        await addDocumentNonBlocking(customUnitColRef, unitData);

        toast({
            title: 'Unit Created!',
            description: `Successfully created the '${data.customUnitName}' unit.`,
        });

        form.reset(formDefaultValues);
        setPreviewImage(null);
        setAspectRatio(16/9);

    } catch (error) {
        console.error('Error creating unit:', error);
        toast({ title: 'Error', description: 'Failed to create custom unit.', variant: 'destructive' });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Accordion type="single" collapsible defaultValue="item-1">
      <AccordionItem value="item-1">
        <AccordionTrigger className="text-xl font-headline">Create New Unit</AccordionTrigger>
        <AccordionContent>
          <div style={{ padding: '20px', backgroundColor: 'red' }}>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Column 1 */}
                  <div className="space-y-4 flex flex-col">
                      <FormLabel>Preview Image</FormLabel>
                      <Card className="flex-grow">
                          <CardContent className="p-0 h-full">
                          <div
                              className="relative flex items-center justify-center bg-muted/50 rounded-lg overflow-hidden h-full min-h-[200px]"
                              style={{ aspectRatio: aspectRatio }}
                            >
                              {isGenerating ? (
                              <Loader2 className="h-16 w-16 animate-spin text-primary" />
                              ) : (
                                previewImage || placeholderImg ?
                                <Image
                                    src={previewImage || placeholderImg!.imageUrl}
                                    alt="Unit preview"
                                    fill
                                    className="object-contain"
                                /> :
                                <div className="p-4 text-center text-muted-foreground">Image preview will appear here.</div>
                              )}
                          </div>
                          </CardContent>
                      </Card>

                      <FormField
                          control={form.control}
                          name="customUnitPrompt"
                          render={({ field }) => (
                          <FormItem>
                              <FormLabel>AI Prompt</FormLabel>
                              <FormControl>
                              <Textarea placeholder="e.g., 'a shiny gold coin', 'in the style of a medieval manuscript'" {...field} />
                              </FormControl>
                              <FormMessage />
                          </FormItem>
                          )}
                      />
                      <div className="flex gap-2">
                        <Button type="button" onClick={handleGenerateImage} disabled={isGenerating || isSubmitting} className="w-3/4">
                            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Wand2 className="mr-2 h-4 w-4" />}
                            Gen Image with AI
                        </Button>
                        <Button type="button" onClick={handleSaveImage} variant="secondary" className="w-1/4" disabled={!previewImage || isSavingImage || isSubmitting}>
                           {isSavingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Img'}
                        </Button>
                    </div>
                  </div>

                  {/* Column 2 */}
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="customUnitName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit Name</FormLabel>
                          <FormControl><Input placeholder="e.g., Furlong" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customUnitSymbol"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit Symbol</FormLabel>
                          <FormControl><Input placeholder="e.g., fur" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customUnitImgFile"
                      render={({ field: { onChange, value, ...fieldProps } }) => (
                          <FormItem>
                              <FormLabel>Unit Image</FormLabel>
                              <FormControl>
                                  <Input type="file" accept="image/*" onChange={e => onChange(e.target.files)} {...fieldProps} />
                              </FormControl>
                              <FormDescription>Upload an image for your unit.</FormDescription>
                              <FormMessage />
                          </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="customUnitType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Unit Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="length">Length</SelectItem>
                                <SelectItem value="mass">Mass</SelectItem>
                                <SelectItem value="temperature">Temperature</SelectItem>
                                <SelectItem value="volume">Volume</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                       <FormField
                        control={form.control}
                        name="customUnitBase"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Base Unit</FormLabel>
                             <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger><SelectValue placeholder="Select base" /></SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                  <SelectItem value="meters">Meters</SelectItem>
                                  <SelectItem value="kilograms">Kilograms</SelectItem>
                                  <SelectItem value="celsius">Celsius</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                     <FormField
                      control={form.control}
                      name="customUnitBaseQty"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Base Qty</FormLabel>
                          <FormControl><Input type="number" placeholder="e.g., 201.168" {...field} /></FormControl>
                          <FormDescription>How many base units are in one of your units?</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                {/* Full-width submit button below columns */}
                <div className="pt-4">
                   <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
                      {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Creating...</> : 'Create Unit'}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

    