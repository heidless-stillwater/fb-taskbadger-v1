'use server';

/**
 * @fileOverview An AI agent for building custom unit conversion types.
 *
 * - buildCustomUnit - A function that handles the creation of custom unit conversion types.
 * - BuildCustomUnitInput - The input type for the buildCustomUnit function.
 * - BuildCustomUnitOutput - The return type for the BuildCustomUnit function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const BuildCustomUnitInputSchema = z.object({
  unitDescription: z
    .string()
    .describe(
      'A detailed description of the unit conversion, including examples or specific conversion factors.'
    ),
});
export type BuildCustomUnitInput = z.infer<typeof BuildCustomUnitInputSchema>;

const BuildCustomUnitOutputSchema = z.object({
  success: z.boolean().describe('Indicates whether the custom unit was successfully built.'),
  message: z.string().describe('A message providing feedback on the unit creation process.'),
});
export type BuildCustomUnitOutput = z.infer<typeof BuildCustomUnitOutputSchema>;

export async function buildCustomUnit(input: BuildCustomUnitInput): Promise<BuildCustomUnitOutput> {
  return buildCustomUnitFlow(input);
}

const prompt = ai.definePrompt({
  name: 'buildCustomUnitPrompt',
  input: {schema: BuildCustomUnitInputSchema},
  output: {schema: BuildCustomUnitOutputSchema},
  prompt: `You are an expert in defining custom unit conversions.

  Based on the user's description, create a new unit conversion type. The description may include the name of the new unit, how it relates to existing units, and examples of conversions.
  Your goal is to determine, from the description, whether you can successfully build the unit and provide confirmation messages for the admin user.

  Description: {{{unitDescription}}}
  \n  If the provided description lacks key information (from unit, to unit, conversion factor), respond with success=false and the message indicating what information is still needed.
  If the provided description is valid, set success=true and construct a confirmation message including details about the new unit and its conversion factor to existing units.
  `,
});

const buildCustomUnitFlow = ai.defineFlow(
  {
    name: 'buildCustomUnitFlow',
    inputSchema: BuildCustomUnitInputSchema,
    outputSchema: BuildCustomUnitOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
