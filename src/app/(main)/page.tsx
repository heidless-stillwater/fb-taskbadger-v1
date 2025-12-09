import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function HomePage() {
  const heroImage = PlaceHolderImages.find(img => img.id === 'home-hero');

  return (
    <div className="container mx-auto px-4 py-8 md:py-12">
      <div className="grid gap-8 md:grid-cols-2 md:gap-12 items-center">
        <div className="order-2 md:order-1 text-center md:text-left">
          <h1 className="text-4xl font-extrabold tracking-tight font-headline lg:text-5xl">
            The Ultimate Conversion Tool
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Experience seamless and intuitive unit conversions. UniConverter Pro offers advanced features, custom units, and a powerful file management system.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-4">
            <Button size="lg" className="w-full sm:w-auto">
              Buy Now
            </Button>
            <div className="text-2xl font-bold font-headline">$9.99 <span className="text-sm font-normal text-muted-foreground">/ one-time</span></div>
          </div>
        </div>
        <div className="order-1 md:order-2">
          <Card className="overflow-hidden shadow-2xl">
            <CardContent className="p-0">
              {heroImage && (
                <Image
                  src={heroImage.imageUrl}
                  alt={heroImage.description}
                  width={1280}
                  height={720}
                  className="aspect-video w-full object-cover"
                  data-ai-hint={heroImage.imageHint}
                  priority
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
