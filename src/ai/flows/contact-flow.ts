
'use server';

/**
 * @fileOverview An AI agent for processing contact form submissions.
 *
 * - processContactRequest - A function that handles the contact form processing.
 * - ProcessContactInput - The input type for the processContactRequest function.
 * - ProcessContactOutput - The return type for the processContactRequest function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

const ProcessContactInputSchema = z.object({
  name: z.string().describe('The name of the person submitting the form.'),
  email: z.string().email().describe('The email address of the person.'),
  subject: z.string().describe('The subject line of the message.'),
  message: z.string().describe('The content of the message from the user.'),
});
export type ProcessContactInput = z.infer<typeof ProcessContactInputSchema>;

const ProcessContactOutputSchema = z.object({
  summary: z.string().describe('A one-sentence summary of the user\'s message.'),
  category: z.enum(["General Inquiry", "Support Request", "Feedback", "Sales", "Other"]).describe('The category of the contact request.'),
  priority: z.enum(["Low", "Medium", "High"]).describe('The priority level of the request.'),
  suggested_department: z.string().describe('The internal department this request should be routed to (e.g., "Customer Support", "Technical Team", "Sales Department").'),
});
export type ProcessContactOutput = z.infer<typeof ProcessContactOutputSchema>;

export async function processContactRequest(input: ProcessContactInput): Promise<ProcessContactOutput> {
  return contactFlow(input);
}

const prompt = ai.definePrompt({
  name: 'contactRequestPrompt',
  input: { schema: ProcessContactInputSchema },
  output: { schema: ProcessContactOutputSchema },
  prompt: `You are an AI assistant responsible for processing incoming contact form submissions for a company called TaskBadger.
  Your task is to analyze the user's message and extract key information to help route it to the correct department efficiently.

  Analyze the following information:
  - Name: {{{name}}}
  - Email: {{{email}}}
  - Subject: {{{subject}}}
  - Message: {{{message}}}

  Based on the content of the subject and message, determine the category, priority, and a suggested department for routing.
  Provide a concise summary of the user's request.
  `,
});

const contactFlow = ai.defineFlow(
  {
    name: 'contactFlow',
    inputSchema: ProcessContactInputSchema,
    outputSchema: ProcessContactOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
