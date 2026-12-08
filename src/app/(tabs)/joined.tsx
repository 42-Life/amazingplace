// JOINED SCREEN
// The "Joined" tab: every challenge the signed-in user has submitted to that isn't over yet,
// split into those still taking submissions and those in voting.
// The list itself is ChallengeList, shared with Explore; this screen loads the data, filters and
// sorts it, and says what each row should show underneath the title.

// KEY IMPORTS
import {useCallback, useState} from 'react';
import * as Location from 'expo-location';
import {useFocusEffect} from 'expo-router';
import ChallengeFilterModal from '@/components/explore/ChallengeFilterModal';
import ChallengeList from '@/components/explore/ChallengeList';
import {Text, View} from 'react-native';
import {challengeListStyles as styles} from '@/constants/styles';
import type {ChallengeSort, PhotoLocation} from '@/constants/types';
import {applyChallengeFilters, countActiveFilters, NO_FILTERS, type ChallengeFilters} from '@/lib/challenge-filters';
import {sortChallenges} from '@/lib/challenge-sort';
import {fetchParticipatingChallenges, type ParticipatingChallenge} from '@/lib/challenges';
import {describeChallengePhase, getChallengePhase} from '@/utils/challenge-dates';

// Submissions still open? If not, it's in voting: finished challenges aren't loaded on this tab.
//   (One that ends while the tab is open stays under voting until the tab is opened again.)
const isTakingSubmissions = (challenge: ParticipatingChallenge) =>
    ['upcoming', 'entry'].includes(getChallengePhase(challenge));

// WHERE IS THE USER? (for the distance filter)
// Never asks for permission, since Explore already does: without it, the distance filter is just greyed out.
async function findUser(): Promise<PhotoLocation | null> {
    const {status} = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    // A reading from the last 5 minutes is instant; otherwise wait for a new one
    const position = await Location.getLastKnownPositionAsync({maxAge: 5 * 60 * 1000})
        ?? await Location.getCurrentPositionAsync({accuracy: Location.LocationAccuracy.Balanced});
    return position.coords;
}

// PARTICIPATING CHALLENGE LIST
// Loads the user's challenges and draws them. Lives outside JoinedScreen on purpose:
// a component defined inside another one is a brand-new component on every render,
// so React would throw this list (and its loaded data) away each time the screen redrew.
function ParticipatingChallengeList({onRetry}: {onRetry: () => void}) {
    const [challenges, setChallenges] = useState<ParticipatingChallenge[]>([]);
    const [sort, setSort] = useState<ChallengeSort | null>(null);
    const [filters, setFilters] = useState<ChallengeFilters>(NO_FILTERS);
    const [filtersVisible, setFiltersVisible] = useState(false);
    const [userCoordinate, setUserCoordinate] = useState<PhotoLocation | null>(null);   // null = unknown
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // LOAD THE USER'S CHALLENGES
    // useFocusEffect runs every time the tab is opened, not just the first time, so a
    // challenge joined elsewhere in the app shows up on returning here.
    useFocusEffect(useCallback(() => {
        // STEP 1: Track whether this screen is still showing.
        //   If the user leaves before the request finishes, the reply arrives for a screen
        //   that is gone; writing state then would warn and waste work, so it is skipped.
        let active = true;
        setIsLoading(true);
        setErrorMessage(null);

        // STEP 2: Fetch, and show a readable message if it fails
        fetchParticipatingChallenges()
            .then((result) => {if (active) setChallenges(result);})
            .catch((error) => {
                console.error('Could not load participating challenges:', error);
                if (active) setErrorMessage('Could not load your challenges. Please try again.');
            })
            .finally(() => {if (active) setIsLoading(false);});

        // STEP 3: Called when the tab is left; flips the flag checked above
        return () => {active = false;};
    }, []));

    // FIND THE USER each time the tab is opened, separately so a slow GPS never holds up the list
    useFocusEffect(useCallback(() => {
        let active = true;
        findUser()
            .then((coordinate) => {if (active) setUserCoordinate(coordinate);})
            .catch((error) => console.error('Could not get user location:', error));
        return () => {active = false;};
    }, []));

    // WHAT TO SHOW
    // STEP 1: Keep the challenges that match the filters
    const activeFilterCount = countActiveFilters(filters);
    const hasActiveFilters = activeFilterCount > 0;
    const filteredChallenges = applyChallengeFilters(challenges, filters, userCoordinate);
    // STEP 2: Sort what's left
    const sortedChallenges = sortChallenges(filteredChallenges, sort);
    // STEP 3: Split into sections, each keeping that order: submission phase first, then voting.
    //   One with no challenges has no heading either.
    const sectionedChallenges = [
        ...sortedChallenges.filter(isTakingSubmissions),
        ...sortedChallenges.filter((challenge) => !isTakingSubmissions(challenge)),
    ];

    const applyFilters = (next: ChallengeFilters) => {
        setFilters(next);
        setFiltersVisible(false);
    };

    return (
        <>
            <ChallengeList
                layout="rows"
                challenges={sectionedChallenges}
                getSectionTitle={(challenge) => isTakingSubmissions(challenge) ? 'Submission phase' : 'Voting phase'}
                isLoading={isLoading}
                errorMessage={errorMessage}
                onRetry={onRetry}
                searchQuery=""
                sort={sort}
                onSortChange={setSort}
                onFilterPress={() => setFiltersVisible(true)}
                activeFilterCount={activeFilterCount}
                emptyTitle={hasActiveFilters ? 'No matching challenges' : 'No participating challenges yet'}
                emptyMessage={hasActiveFilters ? 'Change or reset your filters to see more.' : 'Submit a photo to a challenge in Explore to see it here.'}
                // Drawn under each row's title: when they joined, and where the challenge is up to
                renderDetails={(challenge) => (
                    <View style={styles.participationTags}>
                        <Text style={styles.participationTag}>
                            Joined on: {new Date(challenge.joinedAt).toLocaleString(undefined, {year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}
                        </Text>
                        <Text style={styles.participationTag}>
                            {describeChallengePhase(challenge)}
                        </Text>
                    </View>
                )}
            />
            {filtersVisible && (
                <ChallengeFilterModal
                    filters={filters}
                    canFilterByDistance={userCoordinate !== null}
                    onApply={applyFilters}
                    onClose={() => setFiltersVisible(false)}
                />
            )}
        </>
    );
}


// MAIN FUNCTION
export default function JoinedScreen() {
    // Bumped by Retry. It is used as the list's `key`, and changing a key makes React
    // throw the old list away and build a fresh one, which restarts its load.
    const [revision, setRevision] = useState(0);

    return (
        <View style={styles.fill}>
            <ParticipatingChallengeList key={revision} onRetry={() => setRevision((value) => value + 1)} />
        </View>
    );
}
