// CHALLENGE DASHBOARD
// The Create tab: a button for making a new challenge, and a list of the ones this user made.
// Tapping a row opens its stats page, where editing and deleting live.

// KEY IMPORTS
import {useCallback, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {router, useFocusEffect} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {fetchCreatedChallenges} from '@/lib/challenges';
import type {ChallengeLocation} from '@/constants/types';
import {theme} from '@/constants/theme';
import {challengeListStyles as listStyles} from '@/constants/styles';
import {describeChallengePhase, getChallengeDate, getChallengePhaseDisplay} from '@/utils/challenge-dates';

// MAIN FUNCTION
// This wrapper exists only to handle Retry. `revision` is used as the list's key, and changing
// a key makes React replace the component with a fresh one, which restarts its load.
export default function ChallengeDashboard() {
    const [revision, setRevision] = useState(0);
    return <DashboardList key={revision} onRetry={() => setRevision((value) => value + 1)} />;
}

// THE LIST
function DashboardList({onRetry}: {onRetry: () => void}) {
    // How far the screen's content must start below the notch or status bar
    const insets = useSafeAreaInsets();

    const [challenges, setChallenges] = useState<ChallengeLocation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // LOAD THE USER'S CHALLENGES
    // useFocusEffect runs each time the tab is opened, so a challenge created or deleted
    // elsewhere is reflected on returning here.
    useFocusEffect(useCallback(() => {
        // STEP 1: Track whether the tab is still open, so a reply that arrives after the user
        //   has moved on is ignored rather than setting state on a screen that is gone
        let active = true;
        setLoading(true);
        setError(null);

        // STEP 2: Fetch, logging the real error but showing the user a readable one
        fetchCreatedChallenges()
            .then((result) => {if (active) setChallenges(result);})
            .catch((err) => {
                console.error('Could not load created challenges:', err);
                if (active) setError('Could not load your challenges. Please try again.');
            })
            .finally(() => {if (active) setLoading(false);});

        // STEP 3: Called when the tab is left; flips the flag checked above
        return () => {active = false;};
    }, []));

    // Worked out once per render, then reused for every row's phase label
    const today = getChallengeDate();

    return (
        <FlatList
            style={listStyles.fill}
            contentContainerStyle={[styles.content, {paddingTop: insets.top + 20}]}
            data={challenges}
            keyExtractor={(challenge) => challenge.id}
            ItemSeparatorComponent={() => <View style={listStyles.separator} />}
            ListHeaderComponent={
                <View style={styles.header}>
                    <Text style={styles.title}>Challenge dashboard</Text>
                    <Text style={styles.hint}>Create a challenge or manage the ones you’ve made.</Text>
                    <Pressable accessibilityRole="button" onPress={() => router.push('/create-challenge')} style={({pressed}) => [styles.createButton, pressed && listStyles.pressed]}>
                        <Ionicons name="add" size={24} color="#FFFFFF" />
                        <Text style={styles.buttonText}>Create challenge</Text>
                    </Pressable>
                    <Text style={styles.sectionTitle}>Your challenges</Text>
                </View>
            }
            // Shown in place of the rows when there are none: a spinner while loading,
            // the error with a Try again button if it failed, or a nudge if there simply are none.
            ListEmptyComponent={loading ? <ActivityIndicator color={theme.colors.active} accessibilityLabel="Loading your challenges" />
                : error ? <View style={styles.status}>
                    <Text style={styles.hint} accessibilityRole="alert">{error}</Text>
                    <Pressable accessibilityRole="button" onPress={onRetry} style={listStyles.retry}><Text style={listStyles.retryText}>Try again</Text></Pressable>
                </View> : <Text style={styles.hint}>You haven’t created any challenges yet.</Text>}
            renderItem={({item}) => (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`View stats: ${item.title}`}
                    // Opens the stats page; editing is a button on that page
                    onPress={() => router.push({pathname: '/challenge-stats/[id]', params: {id: item.id}})}
                    style={({pressed}) => [listStyles.row, pressed && listStyles.pressed]}
                >
                    <View style={listStyles.cardBody}>
                        <Text style={listStyles.title}>{item.title}</Text>
                        <Text style={listStyles.description} numberOfLines={2} ellipsizeMode="tail">{item.description}</Text>
                        {/* Challenge status with dynamic color rendering */}
                        <Text style={[styles.phaseLabel, {color: getChallengePhaseDisplay(item, today).color}]}>{getChallengePhaseDisplay(item, today).label}</Text>
                        <Text style={styles.hint}>{describeChallengePhase(item, today)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={22} color={theme.colors.inactive} />
                </Pressable>
            )}
        />
    );
}

const styles = StyleSheet.create({
    content: {flexGrow: 1, padding: 20},
    header: {gap: 12, paddingBottom: 16},
    title: {fontSize: 24, fontWeight: '700', color: theme.colors.text},
    sectionTitle: {fontSize: 20, fontWeight: '700', color: theme.colors.text, marginTop: 12},
    hint: {fontSize: 14, lineHeight: 20, color: theme.colors.inactive},
    phaseLabel: {fontSize: 14, lineHeight: 16, fontWeight: '600'},
    createButton: {minHeight: 48, borderRadius: 12, padding: 12, backgroundColor: theme.colors.active, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
    buttonText: {fontSize: 16, fontWeight: '700', color: '#FFFFFF'},
    status: {alignItems: 'center', gap: 8},
});
