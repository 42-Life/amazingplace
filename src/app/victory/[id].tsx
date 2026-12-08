// VICTORY SCREEN
// One challenge the user won: their winning photo or video, the prize, how many people took part,
// how many votes they got, and the comments on their entry. Opened by tapping a row on the
// Victories screen. The id in the route is the challenge's, e.g. /victory/marsh-plaza-freeze-frame.
//
// Comments are read-only here; writing them happens on the submission page (submission/[id]).

// KEY IMPORTS
import {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {Image} from 'expo-image';
import {Ionicons} from '@expo/vector-icons';
import {router, useLocalSearchParams} from 'expo-router';
// Internal imports
import CommentItem from '@/components/comments/CommentItem';
import SubmissionVideo from '@/components/capture/SubmissionVideo';
import {accountStyles, screenShellStyles, winningsStyles} from '@/constants/styles';
import {theme} from '@/constants/theme';
import type {Comment} from '@/constants/types';
import {fetchCommentsPage} from '@/lib/comments';
import {fetchVictory, type Victory} from '@/lib/winnings';
import {formatPrice} from '@/utils/price';

// How many comments each trip to the database brings back
const COMMENTS_PER_PAGE = 20;

// Where the comment list stands
//   idle: more may exist, waiting for the user to scroll   loading: fetching a page
//   done: every comment is on screen                       error: the last fetch failed
type CommentsStatus = 'idle' | 'loading' | 'done' | 'error';


// MAIN FUNCTION
export default function VictoryScreen() {
    const {colors} = theme;
    const {width, height: windowHeight} = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const {id} = useLocalSearchParams<{id: string}>();

    const [victory, setVictory] = useState<Victory | null>(null);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);   // bumped by "Try again" to load a second time

    const [comments, setComments] = useState<Comment[]>([]);
    const [commentsStatus, setCommentsStatus] = useState<CommentsStatus>('idle');
    // Refs, because scrolling can ask for the next page several times before the screen has
    // redrawn, and it must not fetch the same page twice
    const isFetchingComments = useRef(false);
    const loadedCount = useRef(0);
    const hasMoreComments = useRef(true);

    // LOAD THE NEXT PAGE OF COMMENTS
    const loadMoreComments = useCallback(async (submissionId: string) => {
        if (isFetchingComments.current || !hasMoreComments.current) return;
        isFetchingComments.current = true;
        setCommentsStatus('loading');
        try {
            const page = await fetchCommentsPage(submissionId, loadedCount.current, COMMENTS_PER_PAGE);
            loadedCount.current += page.length;
            hasMoreComments.current = page.length === COMMENTS_PER_PAGE;
            setComments((current) => [...current, ...page]);
            setCommentsStatus(hasMoreComments.current ? 'idle' : 'done');
        } catch (err) {
            console.error('Could not load comments:', err);
            setCommentsStatus('error');
        } finally {
            isFetchingComments.current = false;
        }
    }, []);

    // LOAD THE VICTORY, THEN ITS FIRST COMMENTS
    useEffect(() => {
        let isMounted = true;

        (async () => {
            try {
                const result = await fetchVictory(id);
                if (!isMounted) return;
                if (!result) {
                    setErrorMessage('Could not find this victory.');
                    return;
                }
                setVictory(result);
                if (result.submission) loadMoreComments(result.submission.id);
            } catch (err) {
                console.error('Could not load victory:', err);
                if (isMounted) setErrorMessage('Could not load this victory. Please try again.');
            }
        })();

        return () => { isMounted = false; };
    }, [id, attempt, loadMoreComments]);

    const tryAgain = () => {
        setErrorMessage(null);
        setAttempt((value) => value + 1);
    };

    // Leaves the screen. Falls back to the Victories screen if there is nothing to go back to.
    const handleBack = () => {
        if (router.canGoBack()) router.back();
        else router.replace('/winnings');
    };

    const submission = victory?.submission ?? null;

    // No taller than 60% of the screen, so the prize and comments stay within reach
    const mediaHeight = Math.min(width * 4 / 3, windowHeight * 0.6);

    // TOP OF THE LIST: everything above the comments
    const top = victory ? (
        <View>
            {/* 1. The winning photo or video */}
            {!submission ? (
                <Text style={styles.missing}>Your submission is no longer available.</Text>
            ) : submission.mediaType === 'video' ? (
                <SubmissionVideo videoUrl={submission.imageUrl} width={width} height={mediaHeight} />
            ) : (
                <Image
                    source={{uri: submission.imageUrl}}
                    style={{width, height: mediaHeight}}
                    contentFit="contain"
                    accessibilityLabel="Your winning photo"
                />
            )}

            {/* 2. The prize */}
            <View style={winningsStyles.summary}>
                <View style={winningsStyles.summaryCell}>
                    <Text style={[winningsStyles.summaryValue, victory.winning.amountCents > 0 && styles.prize]}>
                        {formatPrice(victory.winning.amountCents)}
                    </Text>
                    <Text style={winningsStyles.summaryLabel}>Won</Text>
                </View>
            </View>

            {/* 3. How many took part, and the votes this entry got */}
            <View style={winningsStyles.summary}>
                <View style={winningsStyles.summaryCell}>
                    <Text style={winningsStyles.summaryValue}>{victory.participantCount.toLocaleString()}</Text>
                    <Text style={winningsStyles.summaryLabel}>{victory.participantCount === 1 ? 'Participant' : 'Participants'}</Text>
                </View>
                <View style={[winningsStyles.summaryCell, winningsStyles.summaryCellDivider]}>
                    <Text style={winningsStyles.summaryValue}>{victory.voteCount.toLocaleString()}</Text>
                    <Text style={winningsStyles.summaryLabel}>{victory.voteCount === 1 ? 'Vote received' : 'Votes received'}</Text>
                </View>
            </View>

            {/* 4. Heading for the comments, which are the list's rows */}
            {submission && <Text style={styles.heading}>Comments</Text>}
        </View>
    ) : undefined;

    // BOTTOM OF THE LIST: spinner, retry, or the "nothing here" message
    const footer = submission ? (
        <View style={styles.status}>
            {commentsStatus === 'loading' ? (
                <ActivityIndicator color={colors.active} accessibilityLabel="Loading comments" />
            ) : commentsStatus === 'error' ? (
                <>
                    <Text style={styles.message}>Could not load comments.</Text>
                    <Pressable onPress={() => loadMoreComments(submission.id)} accessibilityRole="button" style={styles.retry}>
                        <Text style={styles.link}>Try again</Text>
                    </Pressable>
                </>
            ) : commentsStatus === 'done' && comments.length === 0 ? (
                <Text style={styles.message}>No comments yet.</Text>
            ) : null}
        </View>
    ) : undefined;

    return (
        <SafeAreaView style={screenShellStyles.safe} edges={['top']}>
            {/* HEADER: back and the challenge's name (reuses the inbox header, so the screens match) */}
            <View style={accountStyles.inboxHeader}>
                <Pressable style={accountStyles.inboxBack} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Back">
                    <Ionicons name="chevron-back" size={26} color={colors.text} />
                </Pressable>
                <Text style={accountStyles.inboxTitle} numberOfLines={2}>{victory?.winning.challengeTitle ?? ''}</Text>
            </View>

            {/* BODY: error, spinner, or the victory with its comments */}
            {errorMessage ? (
                <View style={styles.centered}>
                    <Text style={styles.message} accessibilityRole="alert">{errorMessage}</Text>
                    <Pressable onPress={tryAgain} accessibilityRole="button" style={styles.retry}>
                        <Text style={styles.link}>Try again</Text>
                    </Pressable>
                </View>
            ) : !victory ? (
                <View style={styles.centered}>
                    <ActivityIndicator color={colors.active} accessibilityLabel="Loading victory" />
                </View>
            ) : (
                <FlatList
                    data={comments}
                    keyExtractor={(comment) => comment.id}
                    renderItem={({item}) => <CommentItem comment={item} />}
                    ListHeaderComponent={top}
                    ListFooterComponent={footer}
                    contentContainerStyle={{paddingBottom: insets.bottom + 24}}
                    // Fetch the next page when the user is within half a screen of the bottom
                    onEndReached={() => {if (submission) loadMoreComments(submission.id);}}
                    onEndReachedThreshold={0.5}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    centered: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24},
    missing: {padding: 32, fontSize: 15, textAlign: 'center', color: theme.colors.inactive},
    prize: {color: theme.colors.success},
    heading: {fontSize: 20, fontWeight: '700', color: theme.colors.text, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 4},
    status: {alignItems: 'center', paddingVertical: 16, gap: 8},
    message: {color: theme.colors.inactive, fontSize: 15, textAlign: 'center'},
    retry: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 16},
    link: {color: theme.colors.active, fontSize: 16, fontWeight: '600'},
});
