// JOINED SCREEN
// The "Joined" tab: every challenge the signed-in user has submitted to.
// The list itself is ChallengeList, shared with Explore; this screen only loads the data
// and says what each row should show underneath the title.

// KEY IMPORTS
import {useCallback, useState} from 'react';
import {useFocusEffect} from 'expo-router';
import ChallengeList from '@/components/explore/ChallengeList';
import {Text, View} from 'react-native';
import {challengeListStyles as styles} from '@/constants/styles';
import type {ChallengeSort} from '@/constants/types';
import {fetchParticipatingChallenges, type ParticipatingChallenge} from '@/lib/challenges';
import {describeChallengePhase} from '@/utils/challenge-dates';

// PARTICIPATING CHALLENGE LIST
// Loads the user's challenges and draws them. Lives outside JoinedScreen on purpose:
// a component defined inside another one is a brand-new component on every render,
// so React would throw this list (and its loaded data) away each time the screen redrew.
function ParticipatingChallengeList({onRetry}: {onRetry: () => void}) {
    const [challenges, setChallenges] = useState<ParticipatingChallenge[]>([]);
    const [sort, setSort] = useState<ChallengeSort | null>(null);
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

    return (
        <ChallengeList
            layout="rows"
            challenges={challenges}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onRetry={onRetry}
            searchQuery=""
            sort={sort}
            onSortChange={setSort}
            emptyTitle="No participating challenges yet"
            emptyMessage="Submit a photo to a challenge in Explore to see it here."
            // Drawn under each row's title: when they joined, and where the challenge is up to
            renderDetails={(challenge) => (
                <View style={styles.participationTags}>
                    <Text style={styles.participationTag}>
                        Joined on: {new Date(challenge.joinedAt).toLocaleString(undefined, {year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'})}
                    </Text>
                    <Text style={styles.participationTag}>
                        {describeChallengePhase({start_at: challenge.startAt, end_at: challenge.endAt, voting_end_at: challenge.votingEndAt})}
                    </Text>
                </View>
            )}
        />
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
