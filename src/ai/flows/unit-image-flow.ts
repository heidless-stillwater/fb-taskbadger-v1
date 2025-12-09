'use server';
/**
 * @fileOverview Generates an image for a custom unit using an AI model.
 *
 * - generateUnitImage - A function that handles the image generation process.
 * - GenerateUnitImageInput - The input type for the generateUnitImage function.
 * - GenerateUnitImageOutput - The return type for the generateUnitImage function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

export const GenerateUnitImageInputSchema = z.object({
  name: z.string().describe('The name of the custom unit.'),
  prompt: z.string().optional().describe('An optional user-provided prompt to guide the image generation.'),
});
export type GenerateUnitImageInput = z.infer<typeof GenerateUnitImageInputSchema>;

export const GenerateUnitImageOutputSchema = z.object({
  imageUrl: z.string().describe("The data URI of the generated image. Must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."),
});
export type GenerateUnitImageOutput = z.infer<typeof GenerateUnitImageOutputSchema>;

export async function generateUnitImage(input: GenerateUnitImageInput): Promise<GenerateUnitImageOutput> {
  return unitImageFlow(input);
}

const unitImageFlow = ai.defineFlow(
  {
    name: 'unitImageFlow',
    inputSchema: GenerateUnitImageInputSchema,
    outputSchema: GenerateUnitImageOutputSchema,
  },
  async (input) => {
    const generationPrompt = `A creative, visually appealing icon for a unit of measurement called "${input.name}". ${input.prompt || ''}. Clean, modern, vector art style.`;

    const { media } = await ai.generate({
      model: 'googleai/imagen-4.0-fast-generate-001',
      prompt: generationPrompt,
    });

    if (!media.url) {
      throw new Error('Image generation failed to produce a URL.');
    }

    return { imageUrl: media.url };
  }
);
