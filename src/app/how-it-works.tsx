// HOW IT WORKS SCREEN
// Replays the first-time tutorial, opened from "How Amazing Place works" on the Account page.
// Skip and Get started both just go back to where the user came from.

// KEY IMPORTS
import {useRouter} from 'expo-router';
import OnboardingCarousel from '@/components/onboarding/OnboardingCarousel';

// MAIN FUNCTION
export default function HowItWorksScreen() {
    const router = useRouter();

    // Opened by a link, so normally there's somewhere to go back to. If not (say, a deep link), go home.
    function close() {
        // Steps for function:
        // Step 1: Check whether Router can go back (is there a previous slide in the carousel?)
        // Case A: If yes, go to it. Accounts page if re-running tutorial
        if (router.canGoBack()) router.back();
        // Case B: Replace carousel with the homescreen. This is the case for when the tutorial is first run for a user
            // Ie, navigates to home
        else router.replace('/');
    }

    // Step 1: Show the Onboarding Carousel with the tutorial
    return <OnboardingCarousel onDone={close} />;
}
