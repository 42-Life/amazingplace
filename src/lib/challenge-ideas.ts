// CHALLENGE IDEAS
// Asks the generate-challenge edge function for a challenge idea in one category.
// The function calls OpenAI on the server, so the OpenAI key never ships inside the app.

// KEY IMPORTS
import { supabase } from '@/lib/supabase';
import { readFunctionError } from '@/lib/payments';
import type { ChallengeTagId } from '@/constants/types';

// What the edge function sends back: an idea the user can still edit in the create form
export type ChallengeIdea = {
    title: string;
    description: string;
};

// The longest extra context the user can type (the edge function cuts anything longer)
export const MAX_IDEA_CONTEXT_LENGTH = 300;


// GENERATE A CHALLENGE IDEA
// category: one of the app's category ids, e.g. 'food_drink'
// context: optional extra detail from the user, e.g. "something to do near the Charles River"
export async function generateChallengeIdea(category: ChallengeTagId, context: string): Promise<ChallengeIdea> {
    // Step 1: Call the edge function with the category and the trimmed context
    const { data, error } = await supabase.functions.invoke('generate-challenge', {
        body: { category: category, context: context.trim() },
    });

    // Step 2: If the call failed, show the function's own reason when it sent one
    if (error) {
        const detail = await readFunctionError(error);
        if (detail) {
            throw new Error(detail);
        }
        throw new Error('Could not come up with a challenge. Please try again.');
    }

    // Step 3: Make sure the reply really has a title and a description
    if (typeof data?.title !== 'string' || typeof data?.description !== 'string') {
        throw new Error('Could not come up with a challenge. Please try again.');
    }

    // Step 4: Return the idea
    return { title: data.title, description: data.description };
}
