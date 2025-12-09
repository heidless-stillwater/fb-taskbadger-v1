
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import * as React from 'react';
import { initiateEmailSignUp, useAuth, setDocumentNonBlocking } from '@/firebase';
import { doc, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase/provider';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

const FormSchema = z.object({
    email: z.string().email({ message: 'Please enter a valid email.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

export function SignUpForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const auth = useAuth();
  const firestore = useFirestore();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    setIsSubmitting(true);
    
    // This is a non-blocking call. We get the user from the auth state listener.
    initiateEmailSignUp(auth, data.email, data.password);

    const unsubscribe = auth.onAuthStateChanged(user => {
        if (user) {
            // Create user document in Firestore.
            const userRef = doc(firestore, 'users', user.uid);
            setDocumentNonBlocking(userRef, {
                id: user.uid,
                email: user.email,
                createdAt: serverTimestamp(),
            }, { merge: true });
            
            toast({
                title: "Account Created!",
                description: "You've been successfully signed up.",
            });
            setIsSubmitting(false);
            unsubscribe(); // Stop listening after we've handled the new user.
        }
    });

    // Handle cases where sign-up might fail before onAuthStateChanged is triggered
    // e.g., email already in use. A global error handler is better for this.
    // For now, let's assume a global handler exists and just manage UI state.
    setTimeout(() => {
        if (!auth.currentUser) { // If after some time there's still no user, assume failure.
            setIsSubmitting(false);
            toast({
                title: "Sign-up Failed",
                description: "This email might already be in use. Please try again.",
                variant: "destructive"
            });
            unsubscribe();
        }
    }, 5000);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl font-headline">Create an Account</CardTitle>
        <CardDescription>
          Enter your email and a password to get started.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="john.doe@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Sign Up
            </Button>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="text-center text-sm">
          Already have an account?{' '}
          <Link href="/auth/sign-in" className="ml-1 underline">
            Sign in
          </Link>
      </CardFooter>
    </Card>
  );
}
