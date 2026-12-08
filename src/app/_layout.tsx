// ROOT LAYOUT
// The first thing that loads when the app opens. Wraps every screen in the app.
// Signed-out users only see the sign-in form; signed-in users see the tabs.
// New accounts see the onboarding tutorial once, between signing up and the tabs.

// KEY IMPORTS
import {useEffect, useState} from "react";
import {StatusBar} from "expo-status-bar";
import {Stack, router} from "expo-router";
import type {Session} from "@supabase/supabase-js";
import {StripeProvider} from "@stripe/stripe-react-native";
import {supabase} from "@/lib/supabase";
import {STRIPE_PUBLISHABLE_KEY, STRIPE_URL_SCHEME} from "@/lib/stripe";
import AuthForm from "@/components/auth/AuthForm";
import WelcomeScreen from "@/components/auth/AuthWelcome";
import OnboardingCarousel from "@/components/onboarding/OnboardingCarousel";
import WinnerPopup from "@/components/WinnerPopup";
import {fetchHasOnboarded, markOnboarded} from "@/lib/onboarding";
import {usePendingWins} from "@/hooks/use-pending-wins";

type AuthMode = 'signIn' | 'signUp';

// MAIN FUNCTION
export default function RootLayout() {
    // undefined = still checking for a saved session, null = signed out
    const [session, setSession] = useState<Session | null | undefined>(undefined);
    const [authMode, setAuthMode] = useState<AuthMode | null>(null);
    // Whether this user has finished the tutorial. Remembers which user it was checked for,
    // so signing out and into another account never reuses the last person's answer.
    const [onboarding, setOnboarding] = useState<{userId: string; done: boolean} | null>(null);
    const userId = session?.user.id;

    // Any challenge win this user hasn't been congratulated for yet. Checked here rather than
    // on a tab so a winner meets it wherever they land, and so it survives moving between tabs.
    const {win, dismiss: dismissWin} = usePendingWins();

    // ON APP LAUNCH: load the saved session, then keep it up to date as users sign in and out
    useEffect(() => {
        supabase.auth.getSession().then(({data}) => setSession(data.session));
        const {data: listener} = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
        return () => listener.subscription.unsubscribe();
    }, []);

    // ONCE SIGNED IN: check whether this account still needs the tutorial.
    //   Keyed on the user id, not the session, because the session object changes every time
    //   the login token refreshes and that shouldn't trigger another check.
    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        fetchHasOnboarded(userId).then((done) => {
            if (!cancelled) setOnboarding({userId, done});
        });
        return () => { cancelled = true; };
    }, [userId]);

    // FINISHED OR SKIPPED THE TUTORIAL: show the app straight away and save it in the background.
    //   If saving fails they just see the tutorial again next launch, which beats being stuck on it.
    function finishOnboarding() {
        if (!userId) return;
        setOnboarding({userId, done: true});
        markOnboarded(userId).catch((err) => console.error('Could not save onboarding status: ', err));
    }

    // Wait for the saved session to load, so signed-in users don't see the form flash up
    if (session === undefined) return null;
    // Same for the tutorial check, so the tabs don't flash up before the tutorial replaces them
    if (session && onboarding?.userId !== session.user.id) return null;

    // RENDER: status bar plus either the sign-in form or the screen stack
    //   (no top header, the tabs handle navigation)
    //   StripeProvider wraps everything so any screen can open the payment sheet.
    //   urlScheme is how a bank's 3D Secure page gets back to the app afterwards.
    //   With no key set the provider is harmless; paid challenges explain themselves instead.
    return(
        <StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY} urlScheme={STRIPE_URL_SCHEME}>
            <StatusBar style={"auto"}></StatusBar>
            {session
                ? (
                    onboarding?.done
                        ? <>
                            <Stack screenOptions={{headerShown: false}}/>
                            {/* Sits over the tabs. Only once the tutorial is done: a brand new
                                account has nothing to have won, and a popup over the carousel
                                would interrupt the one thing they have to finish. */}
                            <WinnerPopup
                                win={win}
                                onDismiss={dismissWin}
                                onViewChallenge={(challengeId) => router.push(`/challenge/${challengeId}`)}
                            />
                        </>
                        : <OnboardingCarousel onDone={finishOnboarding}/>
                ) : authMode !== null ? (
                    <AuthForm
                        key={authMode}
                        initialMode={authMode}
                        onBack={() => setAuthMode(null)}
                    />
                ) : (
                    <WelcomeScreen
                        onGetStarted={() => setAuthMode('signUp')}
                        onLogin={() => setAuthMode('signIn')}
                    />
                )
            }
        </StripeProvider>
    )
}
