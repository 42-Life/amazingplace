// MANAGE CHALLENGE SCREEN
// Opened from a challenge's stats page to edit or delete it.
// The file is named [id].tsx, which is how Expo Router marks part of the path as a value:
// visiting /manage-challenge/abc123 gives this screen id = "abc123".
//
// It only loads the challenge and handles the waiting and error states; the form itself is
// EditChallengeForm. fetchCreatedChallengeById returns nothing unless the signed-in user
// created it, so nobody can reach this page for someone else's challenge.

// KEY IMPORTS
import {useEffect, useState} from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useLocalSearchParams} from 'expo-router';
import EditChallengeForm from '@/components/EditChallengeForm';
import {fetchCreatedChallengeById} from '@/lib/challenges';
import type {ChallengeLocation} from '@/constants/types';
import {theme} from '@/constants/theme';

export default function ManageChallengeScreen() {
    const {id} = useLocalSearchParams<{id: string}>();   // the challenge id from the address
    const [challenge, setChallenge] = useState<ChallengeLocation | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Bumped by "Try again" to run the load below a second time
    const [revision, setRevision] = useState(0);

    // LOAD THE CHALLENGE
    // Runs on open, and again whenever the id changes or Try again is pressed.
    useEffect(() => {
        // STEP 1: Track whether this screen is still showing, so a reply that arrives
        //   after the user has left is ignored instead of setting state on a gone screen
        let active = true;

        // STEP 2: Fetch it, keeping whatever message the error carried
        fetchCreatedChallengeById(id)
            .then((result) => {if (active) setChallenge(result);})
            .catch((err) => {if (active) setError(err instanceof Error ? err.message : 'Could not load this challenge.');});

        // STEP 3: Called when the screen closes; flips the flag checked above
        return () => {active = false;};
    }, [id, revision]);

    // LOADED: hand over to the form
    // Saving goes back to the stats page. Deleting skips past it (its challenge is gone) to the Create tab.
    if (challenge) return (
        <EditChallengeForm
            key={challenge.id}
            challenge={challenge}
            onClose={() => router.back()}
            onDeleted={() => router.dismissTo('/challenges')}
        />
    );

    // STILL LOADING, OR IT FAILED: a spinner, or the error with a Try again button
    //   Back stays available either way, so a failure can never trap the user here.
    return (
        <SafeAreaView style={styles.safe}>
            <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.button}><Text style={styles.text}>Back</Text></Pressable>
            <View style={styles.center}>
                {error ? <>
                    <Text style={styles.text} accessibilityRole="alert">{error}</Text>
                    <Pressable accessibilityRole="button" style={styles.button} onPress={() => {setError(null); setRevision((value) => value + 1);}}><Text style={styles.text}>Try again</Text></Pressable>
                </> : <ActivityIndicator color={theme.colors.active} accessibilityLabel="Loading challenge" />}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: {flex: 1, backgroundColor: theme.colors.background, padding: 20},
    center: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12},
    button: {minHeight: 44, justifyContent: 'center'},
    text: {fontSize: 16, color: theme.colors.text},
});
