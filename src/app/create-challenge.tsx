// CREATE CHALLENGE SCREEN
// The route that opens the new-challenge form as its own page (see CreateChallengeForm.tsx).
// Finishing or cancelling both go back to wherever the user opened it from.

import {router} from 'expo-router';
import CreateChallengeForm from '@/components/CreateChallengeForm';

export default function CreateChallengeScreen() {
    return <CreateChallengeForm onCreated={() => router.back()} onCancel={() => router.back()} />;
}
