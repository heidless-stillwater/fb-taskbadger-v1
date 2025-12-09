'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { processContactRequest } from '@/ai/flows/contact-flow';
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import * as React from 'react';
import { Send, Bot, Loader2, AlertCircle, Paperclip } from 'lucide-react';
import type { ProcessContactOutput } from '@/ai/flows/contact-flow';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, serverTimestamp } from 'firebase/firestore';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_FILE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];

const FormSchema = z.object({
  name: z.string().min(2, { message: 'Name must be at least 2 characters.' }),
  email: z.string().email({ message: 'Please enter a valid email.' }),
  subject: z.string().min(5, { message: 'Subject must be at least 5 characters.' }),
  message: z
    .string()
    .min(10, {
      message: 'Message must be at least 10 characters.',
    })
    .max(1000, {
      message: 'Message must not be longer than 1000 characters.',
    }),
  attachment: z
    .any()
    .refine(file => !file || file.length === 0 || file?.[0]?.size <= MAX_FILE_SIZE, `Max file size is 5MB.`)
    .refine(
      file => !file || file.length === 0 || ACCEPTED_FILE_TYPES.includes(file?.[0]?.type),
      ".jpg, .jpeg, .png, .webp and .pdf files are accepted."
    )
    .optional(),
});

export default function ContactProcessor() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<ProcessContactOutput | null>(null);
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = getStorage();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      name: user?.displayName || "",
      email: user?.email || "",
      subject: "",
      message: "",
      attachment: undefined,
    },
  });

  const fileRef = form.register("attachment");

  React.useEffect(() => {
    if (user) {
        form.reset({
            name: user.displayName || "",
            email: user.email || "",
            subject: "",
            message: "",
            attachment: undefined,
        })
    }
  }, [user, form])

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    if (!user) {
        toast({
            title: "Authentication Required",
            description: "You must be signed in to send a message.",
            variant: "destructive"
        });
        return;
    }
    setIsSubmitting(true);
    setResult(null);
    try {
      const response = await processContactRequest(data);
      let attachmentUrl = '';
      
      const file = data.attachment?.[0];

      if (file) {
        toast({ title: "Uploading attachment..." });
        const storageRef = ref(storage, `users/${user.uid}/tb-message-attachments/${Date.now()}-${file.name}`);
        const uploadResult = await uploadBytes(storageRef, file);
        attachmentUrl = await getDownloadURL(uploadResult.ref);
        toast({ title: "Attachment uploaded!" });
      }
      
      const messageData = {
        ...data,
        ...response,
        userId: user.uid,
        createdAt: serverTimestamp(),
        attachmentUrl: attachmentUrl || null,
        attachment: null, // Don't save the file object to Firestore
      };
      
      const messagesColRef = collection(firestore, 'users', user.uid, 'tbContactMessages');
      await addDocumentNonBlocking(messagesColRef, messageData);
      
      setResult(response);
      toast({
        title: 'Message Sent & Processed!',
        description: 'Your message has been saved and analyzed. See the results below.',
      });
      form.reset();
    } catch (error) {
      console.error("Error processing contact request:", error);
      toast({
        title: 'An Unexpected Error Occurred',
        description: 'There was an error processing your request. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!user) {
    return (
        <Card>
             <CardHeader>
                <CardTitle className="font-headline text-4xl flex items-center gap-2">
                    <Bot /> AI-Powered Contact
                </CardTitle>
             </CardHeader>
            <CardContent className="flex flex-col items-center justify-center text-center">
                <AlertCircle className="h-12 w-12 text-primary" />
                <p className="mt-4 text-lg text-muted-foreground">Please sign in to contact us.</p>
            </CardContent>
        </Card>
    )
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-4xl flex items-center gap-2">
            <Bot /> AI-Powered Contact
          </CardTitle>
          <CardDescription>
            Have questions or feedback? Fill out the form below. Our AI will analyze your message and save it to your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Your Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="john.doe@example.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <FormControl>
                      <Input placeholder="Regarding my account..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Message</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Please write your message here."
                        className="min-h-[150px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
               <FormField
                control={form.control}
                name="attachment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='flex items-center gap-2'><Paperclip className="h-4 w-4" />Attachment (Optional)</FormLabel>
                    <FormControl>
                      <Input type="file" {...fileRef} />
                    </FormControl>
                    <FormDescription>
                      You can attach a single image or PDF file (max 5MB).
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send & Process
                  </>
                )}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {isSubmitting && (
        <Card className="mt-8">
            <CardContent className="pt-6 flex flex-col items-center justify-center text-center">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="mt-4 text-muted-foreground">AI is analyzing your request...</p>
            </CardContent>
        </Card>
      )}

      {result && (
        <Card className="mt-8">
            <CardHeader>
                <CardTitle className="font-headline text-3xl">AI Analysis Result</CardTitle>
                <CardDescription>
                    Here is what our AI understood from your message. This has been saved to your account.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <h3 className="font-semibold text-lg">Summary</h3>
                    <p className="text-muted-foreground italic">"{result.summary}"</p>
                </div>
                 <div className="flex flex-wrap gap-4 pt-2">
                    <div className="flex-1 min-w-[150px]">
                        <h3 className="font-semibold text-lg">Category</h3>
                        <p className="text-muted-foreground">{result.category}</p>
                    </div>
                    <div className="flex-1 min-w-[150px]">
                        <h3 className="font-semibold text-lg">Priority</h3>
                        <p className="text-muted-foreground">{result.priority}</p>
                    </div>
                </div>
                <div className="text-sm text-muted-foreground pt-4">
                  <p><span className="font-semibold">Your request has been notionally sent to:</span> {result.suggested_department}</p>
                </div>
            </CardContent>
        </Card>
      )}
    </>
  );
}

    