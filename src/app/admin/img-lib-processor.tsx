
'use client';

import * as React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import ImgLibListing from './img-lib-listing';

export default function ImgLibProcessor() {
  return (
    <Accordion type="single" collapsible>
      <AccordionItem value="item-1">
        <AccordionTrigger className="text-xl font-headline">Image Library Manager</AccordionTrigger>
        <AccordionContent>
          <div style={{ backgroundColor: '#223761', padding: '20px', borderRadius: '8px' }}>
            <ImgLibListing />
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
