'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { buildCustomUnit } from '@/ai/flows/admin-build-custom-unit';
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
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import * as React from 'react';

const FormSchema = z.object({
  unitDescription: z
    .string()
    .min(10, {
      message: 'Description must be at least 10 characters.',
    })
    .max(500, {
      message: 'Description must not be longer than 500 characters.',
    }),
});

export default function BuildCustomUnitForm() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
        unitDescription: ""
    }
  });

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    setIsSubmitting(true);
    try {
      const result = await buildCustomUnit(data);
      toast({
        title: result.success ? 'Success!' : 'Could Not Build Unit',
        description: result.message,
        variant: result.success ? 'default' : 'destructive',
      });
      if (result.success) {
        form.reset();
      }
    } catch (error) {
      console.error("Error building custom unit:", error);
      toast({
        title: 'An Unexpected Error Occurred',
        description: 'Please check the console for details and try again.',
        variant: 'destructive',
      });
    } finally {
        setIsSubmitting(false);
    }
  }

  return (
    <Card>
        <CardHeader>
            <CardTitle className="font-headline">Build Custom Unit</CardTitle>
            <CardDescription>
                Describe the unit conversion you want to create. The AI will parse the
                description and attempt to build a new conversion type.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="unitDescription"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Unit Description</FormLabel>
                        <FormControl>
                        <Textarea
                            placeholder="e.g., 'Create a conversion from Furlongs to Meters. 1 Furlong is 201.168 meters.'"
                            className="min-h-[150px]"
                            {...field}
                        />
                        </FormControl>
                        <FormDescription>
                            Provide as much detail as possible, including the 'from' unit, 'to' unit, and the conversion factor.
                        </FormDescription>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Building...' : 'Build Unit with AI'}
                </Button>
                </form>
            </Form>
        </CardContent>
    </Card>
  );
}
