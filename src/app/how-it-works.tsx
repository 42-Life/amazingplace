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
        if (router.canGoBack()) router.back();
        else router.replace('/');
    }

    return <OnboardingCarousel onDone={close} />;
}
