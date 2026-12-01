// CREATE CHALLENGE SCREEN
// The route that opens the new-challenge form as its own page (see CreateChallengeForm.tsx).
// Opened by the "Create challenge" button (blank form) and by "Give me a challenge"
// (form filled in with the generated title, description and category).
// Finishing or cancelling both go back to wherever the user opened it from.

// KEY IMPORTS
import {router, useLocalSearchParams} from 'expo-router';
import CreateChallengeForm from '@/components/CreateChallengeForm';
import type {ChallengeTagId} from '@/constants/types';
import {isChallengeTagId} from '@/utils/challenge-tags';

// What the idea generator may pass in (all optional, and always text in the URL)
type CreateChallengeParams = {
    title?: string;
    description?: string;
    category?: string;
};

export default function CreateChallengeScreen() {
    // Step 1: Read anything the idea generator passed in
    const params = useLocalSearchParams<CreateChallengeParams>();

    // Step 2: Only keep the category if it's one the app knows about
    let initialTags: ChallengeTagId[] = [];
    if (isChallengeTagId(params.category)) {
        initialTags = [params.category];
    }

    // Step 3: Leave the screen once the challenge is saved, or when the user cancels
    function goBack() {
        router.back();
    }

    // Step 4: Show the normal form, starting from the generated idea if there is one
    return (
        <CreateChallengeForm
            initialTitle={params.title ?? ''}
            initialDescription={params.description ?? ''}
            initialTags={initialTags}
            onCreated={goBack}
            onCancel={goBack}
        />
    );
}
