import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowRightLeft, ChevronRight } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"


function UnitSelectorSheet() {
    const units = ["Meters", "Kilograms", "Celsius", "Liters", "Miles per Hour"];
    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button variant="outline" className="w-full justify-between">
                    <span>Select Unit</span>
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </SheetTrigger>
            <SheetContent side="bottom">
                <SheetHeader>
                    <SheetTitle>Select a Unit</SheetTitle>
                    <SheetDescription>
                        Choose a unit to convert from the list below.
                    </SheetDescription>
                </SheetHeader>
                <div className="py-4 space-y-2">
                    {units.map(unit => (
                        <Button key={unit} variant="ghost" className="w-full justify-start">{unit}</Button>
                    ))}
                </div>
            </SheetContent>
        </Sheet>
    )
}

export default function ConvertPage() {
  const fromImage = PlaceHolderImages.find(img => img.id === 'convert-from');
  const toImage = PlaceHolderImages.find(img => img.id === 'convert-to');

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 md:py-12">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight font-headline">
          Unit Converter
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Select units and enter a value to convert.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* From Section */}
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">From</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {fromImage && (
              <Image
                src={fromImage.imageUrl}
                alt={fromImage.description}
                width={400}
                height={300}
                className="rounded-lg object-cover w-full aspect-video"
                data-ai-hint={fromImage.imageHint}
              />
            )}
            <UnitSelectorSheet />
            <Input type="number" placeholder="Enter value" />
          </CardContent>
        </Card>

        {/* To Section */}
        <Card>
          <CardHeader>
            <CardTitle className="font-headline">To</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {toImage && (
              <Image
                src={toImage.imageUrl}
                alt={toImage.description}
                width={400}
                height={300}
                className="rounded-lg object-cover w-full aspect-video"
                data-ai-hint={toImage.imageHint}
              />
            )}
            <UnitSelectorSheet />
            <Input type="number" placeholder="Result" readOnly className="bg-muted" />
          </CardContent>
        </Card>
      </div>

      {/* Action Section */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
        <Button size="lg" className="w-full sm:w-auto">
          <ArrowRightLeft className="mr-2 h-4 w-4" /> Convert
        </Button>
        <Button size="lg" variant="secondary" asChild className="w-full sm:w-auto">
          <Link href="/admin">Admin Panel</Link>
        </Button>
      </div>
    </div>
  );
}
