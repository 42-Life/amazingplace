
// COMPLETED SCREEN
// Every challenge the user joined that is now over. Opened from the Completed row on the
// Account screen. Tapping one opens its normal challenge page, which is view-only by then.
// (Challenges still running are on the Joined tab.)

// KEY IMPORTS
import {useCallback, useState} from 'react';
import {Pressable, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import ChallengeList from '@/components/explore/ChallengeList';
import {theme} from '@/constants/theme';
import {accountStyles, challengeListStyles, screenShellStyles} from '@/constants/styles';
import {fetchCompletedChallenges, type ParticipatingChallenge} from '@/lib/challenges';
import {formatChallengeDate} from '@/utils/challenge-dates';

// MAIN FUNCTION
export default function CompletedScreen() {
    // Step 1: State management
    const [challenges, setChallenges] = useState<ParticipatingChallenge[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Step 2: LOAD CHALLENGES: each time the screen comes into view, and on "Try again"
    const load = useCallback(async () => {
        setErrorMessage(null);
        try {
            setChallenges(await fetchCompletedChallenges());
        } catch (err) {
            console.error('Could not load completed challenges: ', err);
            setErrorMessage('Could not load your challenges. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Load challenges each time focus is set to this screen; same pattern w winnings * notifs
    useFocusEffect(useCallback(() => {load();}, [load]));

    // Try again btn -- show spinner for loading, reload after
    const handleRetry = () => {
        setIsLoading(true);
        load();
    };

    // Back button
    // Leaves the screen. Falls back to the account tab if there is nothing to go back to.
    const handleBack = () => {
        if (router.canGoBack()) router.back();
        else router.replace('/account');
    };

    // STEP 3: Draw Screen
    return (
        <SafeAreaView style={screenShellStyles.safe} edges={['top', 'bottom']}>
            {/* HEADER: back and title (reuses the inbox header, so the screens match) */}
            <View style={accountStyles.inboxHeader}>
                <Pressable style={accountStyles.inboxBack} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Back">
                    <Ionicons name="chevron-back" size={26} color={theme.colors.text} />
                </Pressable>
                <Text style={accountStyles.inboxTitle}>Completed</Text>
            </View>

            <ChallengeList
                layout="rows"
                hasHeader
                challenges={challenges}
                isLoading={isLoading}
                errorMessage={errorMessage}
                onRetry={handleRetry}
                searchQuery=""
                emptyTitle="Nothing completed yet"
                emptyMessage="Challenges you’ve joined show up here once they end."
                // Drawn under each row's title: when they joined, and when the challenge ended
                renderDetails={(challenge) => (
                    <View style={challengeListStyles.participationTags}>
                        <Text style={challengeListStyles.participationTag}>
                            Joined on: {new Date(challenge.joinedAt).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'})}
                        </Text>
                        <Text style={challengeListStyles.participationTag}>
                            Ended {formatChallengeDate(challenge.voting_end_at)}
                        </Text>
                    </View>
                )}
            />
        </SafeAreaView>
    );
}
