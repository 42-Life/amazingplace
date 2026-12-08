// // CHALLENGE DASHBOARD (the Create tab)
// // Top: a "Create challenge" button and the "Give me a challenge" idea generator.
// // Below: every challenge the signed-in user has made.
// // Tapping a row opens its stats page, where editing and deleting live.
//
// // KEY IMPORTS
// import {useCallback, useState} from 'react';
// import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
// import {router, useFocusEffect} from 'expo-router';
// import {useSafeAreaInsets} from 'react-native-safe-area-context';
// import {Ionicons} from '@expo/vector-icons';
// import {fetchCreatedChallenges} from '@/lib/challenges';
// import type {ChallengeLocation} from '@/constants/types';
// import {theme} from '@/constants/theme';
// import {challengeListStyles as listStyles} from '@/constants/styles';
// import {describeChallengePhase, getChallengeDate} from '@/utils/challenge-dates';
// import {getChallengePhaseDisplay} from '@/utils/challenge-phase-display';
// import ChallengeIdeaGenerator from '@/components/ChallengeIdeaGenerator';
//
//
// // MAIN FUNCTION
// // This wrapper exists only to handle "Try again". `revision` is used as the list's key, and changing
// // a key makes React replace the component with a fresh one, which restarts its load.
// export default function ChallengeDashboard() {
//     const [revision, setRevision] = useState(0);
//
//     function handleRetry() {
//         setRevision(revision + 1);
//     }
//
//     return <DashboardList key={revision} onRetry={handleRetry} />;
// }
//
//
// // THE LIST
// function DashboardList({onRetry}: {onRetry: () => void}) {
//     // How far the screen's content must start below the notch or status bar
//     const insets = useSafeAreaInsets();
//     const [challenges, setChallenges] = useState<ChallengeLocation[]>([]);
//     const [loading, setLoading] = useState(true);
//     const [error, setError] = useState<string | null>(null);
//
//     // Reload the list every time this tab comes into view (e.g. after creating a challenge)
//     const loadOnFocus = useCallback(function loadChallenges() {
//         // Step 1: If the user leaves the tab before loading finishes, ignore the late result
//         let active = true;
//
//         // Step 2: Show the spinner and clear any old error
//         setLoading(true);
//         setError(null);
//
//         // Step 3: Fetch this user's challenges, then show them or an error
//         async function load() {
//             try {
//                 const result = await fetchCreatedChallenges();
//                 if (active) setChallenges(result);
//             } catch (err) {
//                 console.error('Could not load created challenges:', err);
//                 if (active) setError('Could not load your challenges. Please try again.');
//             } finally {
//                 if (active) setLoading(false);
//             }
//         }
//         load();
//
//         // Step 4: Runs when the user leaves the tab
//         return function stopLoading() {
//             active = false;
//         };
//     }, []);
//     useFocusEffect(loadOnFocus);
//
//     // Worked out once per render, then reused for every row's phase label
//     const today = getChallengeDate();
//
//     // Opens the "New Challenge" form with nothing filled in
//     function openCreateForm() {
//         router.push('/create-challenge');
//     }
//
//     // Each row is identified by its challenge id
//     function getChallengeKey(challenge: ChallengeLocation) {
//         return challenge.id;
//     }
//
//     // Thin line between rows
//     function renderSeparator() {
//         return <View style={listStyles.separator} />;
//     }
//
//     // One row: title, description, and which phase the challenge is in. Tapping opens its stats page.
//     function renderChallenge({item}: {item: ChallengeLocation}) {
//         // The phase's name and its color (e.g. "Voting" in its own color)
//         const phaseDisplay = getChallengePhaseDisplay(item, today);
//
//         function openStats() {
//             router.push({pathname: '/challenge-stats/[id]', params: {id: item.id}});
//         }
//
//         return (
//             <Pressable
//                 accessibilityRole="button"
//                 accessibilityLabel={`View stats: ${item.title}`}
//                 // Opens the stats page; editing is a button on that page
//                 onPress={openStats}
//                 style={({pressed}) => [listStyles.row, pressed && listStyles.pressed]}
//             >
//                 <View style={listStyles.cardBody}>
//                     <Text style={listStyles.title}>{item.title}</Text>
//                     <Text style={listStyles.description} numberOfLines={2} ellipsizeMode="tail">{item.description}</Text>
//                     {/* Challenge status with dynamic color rendering */}
//                     <Text style={[styles.phaseLabel, {color: phaseDisplay.color}]}>{phaseDisplay.label}</Text>
//                     <Text style={styles.hint}>{describeChallengePhase(item, today)}</Text>
//                 </View>
//                 <Ionicons name="chevron-forward" size={22} color={theme.colors.inactive} />
//             </Pressable>
//         );
//     }
//
//     // What shows when the list is empty: a spinner, an error with "Try again", or a friendly note
//     let emptyContent;
//     if (loading) {
//         emptyContent = <ActivityIndicator color={theme.colors.active} accessibilityLabel="Loading your challenges" />;
//     } else if (error) {
//         emptyContent = (
//             <View style={styles.status}>
//                 <Text style={styles.hint} accessibilityRole="alert">{error}</Text>
//                 <Pressable accessibilityRole="button" onPress={onRetry} style={listStyles.retry}><Text style={listStyles.retryText}>Try again</Text></Pressable>
//             </View>
//         );
//     } else {
//         emptyContent = <Text style={styles.hint}>You haven’t created any challenges yet.</Text>;
//     }
//
//     return (
//         <FlatList
//             style={listStyles.fill}
//             contentContainerStyle={[styles.content, {paddingTop: insets.top + 20}]}
//             keyboardShouldPersistTaps="handled"   // so the generate button works while the keyboard is open
//             data={challenges}
//             keyExtractor={getChallengeKey}
//             ItemSeparatorComponent={renderSeparator}
//             ListHeaderComponent={
//                 <View style={styles.header}>
//                     {/* Step 1: Title and the plain "Create challenge" button */}
//                     <Text style={styles.title}>Challenge dashboard</Text>
//                     <Text style={styles.hint}>Create a challenge or manage the ones you’ve made.</Text>
//                     <Pressable accessibilityRole="button" onPress={openCreateForm} style={({pressed}) => [styles.createButton, pressed && listStyles.pressed]}>
//                         <Ionicons name="add" size={24} color="#FFFFFF" />
//                         <Text style={styles.buttonText}>Create challenge</Text>
//                     </Pressable>
//
//                     {/* Step 2: Let OpenAI suggest a challenge idea */}
//                     <ChallengeIdeaGenerator />
//
//                     {/* Step 3: The user's own challenges are listed below this heading */}
//                     <Text style={styles.sectionTitle}>Your challenges</Text>
//                 </View>
//             }
//             ListEmptyComponent={emptyContent}
//             renderItem={renderChallenge}
//         />
//     );
// }
//
// const styles = StyleSheet.create({
//     content: {flexGrow: 1, padding: 20},
//     header: {gap: 12, paddingBottom: 16},
//     title: {fontSize: 24, fontWeight: '700', color: theme.colors.text},
//     sectionTitle: {fontSize: 20, fontWeight: '700', color: theme.colors.text, marginTop: 12},
//     hint: {fontSize: 14, lineHeight: 20, color: theme.colors.inactive},
//     phaseLabel: {fontSize: 14, lineHeight: 16, fontWeight: '600'},
//     createButton: {minHeight: 48, borderRadius: 12, padding: 12, backgroundColor: theme.colors.active, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8},
//     buttonText: {fontSize: 16, fontWeight: '700', color: '#FFFFFF'},
//     status: {alignItems: 'center', gap: 8},
// });

// CHALLENGE DASHBOARD (the Create tab)
// Top: a "Create challenge" button and the "Give me a challenge" idea generator.
// Below: every challenge the signed-in user has made, sortable, with closed ones hidden by default.
// Tapping a row opens its stats page, where editing and deleting live.

// KEY IMPORTS
import {useCallback, useMemo, useState} from 'react';
import {ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Switch, Text, View} from 'react-native';
import {router, useFocusEffect} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {fetchCreatedChallenges} from '@/lib/challenges';
import type {ChallengeLocation, ChallengeSort} from '@/constants/types';
import {theme} from '@/constants/theme';
import {challengeListStyles as listStyles, sortStyles} from '@/constants/styles';
import {describeChallengePhase, getChallengeDate} from '@/utils/challenge-dates';
import {getChallengePhaseDisplay} from '@/utils/challenge-phase-display';
import {CREATOR_SORT_OPTIONS, getChallengeStatus, sortChallenges, sortTitle} from '@/lib/challenge-sort';
import ChallengeIdeaGenerator from '@/components/ChallengeIdeaGenerator';


// MAIN FUNCTION
// This wrapper exists only to handle "Try again". `revision` is used as the list's key, and changing
// a key makes React replace the component with a fresh one, which restarts its load.
export default function ChallengeDashboard() {
    const [revision, setRevision] = useState(0);

    function handleRetry() {
        setRevision(revision + 1);
    }

    return <DashboardList key={revision} onRetry={handleRetry} />;
}


// THE LIST
function DashboardList({onRetry}: {onRetry: () => void}) {
    // How far the screen's content must start below the notch or status bar
    const insets = useSafeAreaInsets();
    const [challenges, setChallenges] = useState<ChallengeLocation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // SORT AND CLOSED-FILTER STATE
    const [sort, setSort] = useState<ChallengeSort>({field: 'status', direction: 'asc'});
    const [sortOpen, setSortOpen] = useState(false);
    const [showClosed, setShowClosed] = useState(false);   // closed challenges are hidden by default

    // Worked out once per render, then reused for the filter and every row's phase label
    const today = getChallengeDate();

    // Hide closed challenges (unless toggled on), then sort what is left.
    // Challenges whose dates can't be read have a null status, so they are never hidden.
    const visibleChallenges = useMemo(() => {
        const shown = showClosed
            ? challenges
            : challenges.filter((c) => getChallengeStatus(c, today) !== 'closed');
        return sortChallenges(shown, sort);
    }, [challenges, showClosed, sort, today]);

    const hiddenClosedCount = challenges.length - visibleChallenges.length;

    // Reload the list every time this tab comes into view (e.g. after creating a challenge)
    const loadOnFocus = useCallback(function loadChallenges() {
        // Step 1: If the user leaves the tab before loading finishes, ignore the late result
        let active = true;

        // Step 2: Show the spinner and clear any old error
        setLoading(true);
        setError(null);

        // Step 3: Fetch this user's challenges, then show them or an error
        async function load() {
            try {
                const result = await fetchCreatedChallenges();
                if (active) setChallenges(result);
            } catch (err) {
                console.error('Could not load created challenges:', err);
                if (active) setError('Could not load your challenges. Please try again.');
            } finally {
                if (active) setLoading(false);
            }
        }
        load();

        // Step 4: Runs when the user leaves the tab
        return function stopLoading() {
            active = false;
        };
    }, []);
    useFocusEffect(loadOnFocus);

    // Opens the "New Challenge" form with nothing filled in
    function openCreateForm() {
        router.push('/create-challenge');
    }

    // Each row is identified by its challenge id
    function getChallengeKey(challenge: ChallengeLocation) {
        return challenge.id;
    }

    // Thin line between rows
    function renderSeparator() {
        return <View style={listStyles.separator} />;
    }

    // One row: title, description, and which phase the challenge is in. Tapping opens its stats page.
    function renderChallenge({item}: {item: ChallengeLocation}) {
        // The phase's name and its color (e.g. "Voting" in its own color)
        const phaseDisplay = getChallengePhaseDisplay(item, today);

        function openStats() {
            router.push({pathname: '/challenge-stats/[id]', params: {id: item.id}});
        }

        return (
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View stats: ${item.title}`}
                // Opens the stats page; editing is a button on that page
                onPress={openStats}
                style={({pressed}) => [listStyles.row, pressed && listStyles.pressed]}
            >
                <View style={listStyles.cardBody}>
                    <Text style={listStyles.title}>{item.title}</Text>
                    <Text style={listStyles.description} numberOfLines={2} ellipsizeMode="tail">{item.description}</Text>
                    {/* Challenge status with dynamic color rendering */}
                    <Text style={[styles.phaseLabel, {color: phaseDisplay.color}]}>{phaseDisplay.label}</Text>
                    <Text style={styles.hint}>{describeChallengePhase(item, today)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={theme.colors.inactive} />
            </Pressable>
        );
    }

    // What shows when the list is empty: a spinner, an error with "Try again", or a friendly note
    let emptyContent;
    if (loading) {
        emptyContent = <ActivityIndicator color={theme.colors.active} accessibilityLabel="Loading your challenges" />;
    } else if (error) {
        emptyContent = (
            <View style={styles.status}>
                <Text style={styles.hint} accessibilityRole="alert">{error}</Text>
                <Pressable accessibilityRole="button" onPress={onRetry} style={listStyles.retry}><Text style={listStyles.retryText}>Try again</Text></Pressable>
            </View>
        );
    } else if (challenges.length > 0) {
        // Challenges exist, but every one of them is closed and hidden
        emptyContent = <Text style={styles.hint}>All of your challenges are closed. Turn on “Show closed challenges” to see them.</Text>;
    } else {
        emptyContent = <Text style={styles.hint}>You haven’t created any challenges yet.</Text>;
    }

    return (
        <>
            <FlatList
                style={listStyles.fill}
                contentContainerStyle={[styles.content, {paddingTop: insets.top + 20}]}
                keyboardShouldPersistTaps="handled"   // so the generate button works while the keyboard is open
                data={visibleChallenges}
                // FlatList skips redrawing (header included) unless its data or extraData changes.
                // The sort button and the closed switch live in the header, so list them here
                // to guarantee they redraw the moment either one changes.
                extraData={`${showClosed}-${sort.field}-${sort.direction}`}
                keyExtractor={getChallengeKey}
                ItemSeparatorComponent={renderSeparator}
                ListHeaderComponent={
                    <View style={styles.header}>
                        {/* Step 1: Title and the plain "Create challenge" button */}
                        <Text style={styles.title}>Challenge dashboard</Text>
                        <Text style={styles.hint}>Create a challenge or manage the ones you’ve made.</Text>
                        <Pressable accessibilityRole="button" onPress={openCreateForm} style={({pressed}) => [styles.createButton, pressed && listStyles.pressed]}>
                            <Ionicons name="add" size={24} color="#FFFFFF" />
                            <Text style={styles.buttonText}>Create challenge</Text>
                        </Pressable>

                        {/* Step 2: Let OpenAI suggest a challenge idea */}
                        <ChallengeIdeaGenerator />

                        {/* Step 3: The user's own challenges are listed below this heading */}
                        <Text style={styles.sectionTitle}>Your challenges</Text>

                        {/* Step 4: Sort dropdown */}
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={sortTitle(sort)}
                            onPress={() => setSortOpen(true)}
                            style={sortStyles.dropdown}
                        >
                            <Text style={[sortStyles.dropdownText, sortStyles.activeText]} numberOfLines={1}>{sortTitle(sort)}</Text>
                            <Ionicons name="chevron-down" size={20} color={theme.colors.text} />
                        </Pressable>

                        {/* Step 5: Show/hide closed challenges. The whole row is tappable, not just the switch. */}
                        <Pressable
                            accessibilityRole="switch"
                            accessibilityLabel="Show closed challenges"
                            accessibilityState={{checked: showClosed}}
                            onPress={() => setShowClosed((current) => !current)}
                            style={styles.switchRow}
                        >
                            <Text style={styles.switchLabel}>
                                Show closed challenges{!showClosed && hiddenClosedCount > 0 ? ` (${hiddenClosedCount} hidden)` : ''}
                            </Text>
                            {/* pointerEvents none: the row above handles the tap, so the two can't fight */}
                            <View pointerEvents="none">
                                <Switch
                                    value={showClosed}
                                    trackColor={{true: theme.colors.active}}
                                    ios_backgroundColor={theme.colors.surfaceMuted}
                                />
                            </View>
                        </Pressable>
                    </View>
                }
                ListEmptyComponent={emptyContent}
                renderItem={renderChallenge}
            />

            {/* Sort options popup */}
            <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
                <Pressable style={sortStyles.modalOverlay} onPress={() => setSortOpen(false)}>
                    <View style={sortStyles.modalContent}>
                        <View style={sortStyles.modalHeader}>
                            <Text style={sortStyles.modalTitle}>Sort by</Text>
                            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => setSortOpen(false)}>
                                <Ionicons name="close" size={24} color={theme.colors.text} />
                            </Pressable>
                        </View>
                        {CREATOR_SORT_OPTIONS.map((option) => {
                            const selected = option.field === sort.field && option.direction === sort.direction;
                            return (
                                <Pressable
                                    key={`${option.field}-${option.direction}`}
                                    accessibilityRole="button"
                                    accessibilityState={{selected}}
                                    onPress={() => {setSort({field: option.field, direction: option.direction}); setSortOpen(false);}}
                                    style={[sortStyles.option, selected && sortStyles.selectedOption]}
                                >
                                    <Text style={[sortStyles.optionText, selected && sortStyles.selectedOptionText]}>
                                        {option.fieldLabel} ({option.directionLabel})
                                    </Text>
                                    {selected && <Ionicons name="checkmark" size={20} color={theme.colors.active} />}
                                </Pressable>
                            );
                        })}
                    </View>
                </Pressable>
            </Modal>
        </>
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
    switchRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44},
    switchLabel: {flex: 1, fontSize: 15, color: theme.colors.text},
});