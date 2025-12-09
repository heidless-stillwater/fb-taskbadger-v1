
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
import { initiateEmailSignIn, useAuth } from '@/firebase';
import { FirebaseError } from 'firebase/app';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

const FormSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

export function SignInForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const auth = useAuth();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  function onSubmit(data: z.infer<typeof FormSchema>) {
    setIsSubmitting(true);
    // Non-blocking call
    initiateEmailSignIn(auth, data.email, data.password);

    // We don't need to handle success here, the onAuthStateChanged listener will do that.
    // However, we should handle submission state and potential *immediate* client-side errors.
    // For simplicity in this example, we assume errors are caught by a global listener
    // or displayed via toast on a higher level. Let's add a timeout to simulate the process
    // and re-enable the form. A real implementation might use onAuthStateChanged to know when login is complete.
     setTimeout(() => {
        setIsSubmitting(false);
        // A global listener should catch auth errors and display them.
        // For example, if the password is wrong.
        // We'll add a toast here for demonstration.
        // NOTE: This is a simplified error handling. A robust app would have a centralized system.
        auth.onAuthStateChanged(user => {
            if (!user) {
                toast({
                    title: "Sign-in Failed",
                    description: "Please check your credentials and try again.",
                    variant: "destructive"
                });
            }
        })
     }, 3000);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl font-headline">Sign In</CardTitle>
        <CardDescription>
          Enter your email and password to access your account.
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
              Sign In
            </Button>
          </form>
        </Form>
      </CardContent>
       <CardFooter className="text-center text-sm">
          Don't have an account?{' '}
          <Link href="/auth/sign-up" className="ml-1 underline">
            Sign up
          </Link>
        </CardFooter>
    </Card>
  );
}
