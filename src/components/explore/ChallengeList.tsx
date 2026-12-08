// CHALLENGE LIST
// The scrolling list of challenges, shared by the Explore tab, the Joined tab and the Completed page.
// It also owns the "Sort By..." control and the sheet of sort options, and can show a "Filter By..."
// button next to it. The actual sorting and filtering are the screen's job.
//
// It draws whatever it is given and reports taps back; loading the challenges is each screen's
// own job. That is why isLoading and errorMessage are passed in rather than fetched here, and
// it is what lets two tabs with completely different data share one list.

// KEY IMPORTS
import {useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, Text, View, Modal} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {router} from 'expo-router';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {ChallengeLocation, ChallengeSort, ChallengeSortOption} from '@/constants/types';
import {challengeListStyles as styles, sortStyles} from '@/constants/styles';
import {theme} from '@/constants/theme';
import type {ReactNode} from 'react';
import ChallengeTagPills from '@/components/ChallengeTagPill';
import { CHALLENGE_SORT_OPTIONS, sortTitle } from '@/lib/challenge-sort';

// The only fields this list actually reads. Asking for these four rather than a whole
// ChallengeLocation is what lets the Joined tab pass its own richer type straight in.
type ChallengeListItem = Pick<ChallengeLocation, 'id' | 'title' | 'description' | 'tags'>;


// PROPS
//   <T> is whatever kind of challenge the screen is holding, as long as it has the four
//   fields above. Keeping it generic means renderDetails below receives the screen's full
//   type, not a trimmed-down one, so it can read fields this file knows nothing about.
type Props<T extends ChallengeListItem> = {
    challenges: T[];
    isLoading: boolean;
    errorMessage: string | null;
    onRetry: () => void;
    searchQuery: string;                 // only used to word the "nothing found" message
    hasDateFilter?: boolean;             // same, so filters get a different message to a search
    emptyTitle?: string;                 // overrides that message
    emptyMessage?: string;
    layout?: 'cards' | 'rows';           // cards for Explore, rows for Joined
    renderDetails?: (challenge: T) => ReactNode;   // extra content under each row's description

    // The heading a challenge goes under, e.g. "Voting phase". Leave out for one plain list.
    //   The challenges must already be in section order: a heading is drawn wherever it changes.
    getSectionTitle?: (challenge: T) => string;

    hasHeader?: boolean;                 // the screen draws its own header above the list, so no status bar gap is needed

    // Sorting. Leave onSortChange out to hide the "Sort By..." control.
    sort?: ChallengeSort | null;
    onSortChange?: (sort: ChallengeSort | null) => void;
    sortOptions?: ChallengeSortOption[]; // determines which sorts are displayed on different pages. Default is the set of sorts on Explore

    // Filtering. Leave onFilterPress out to hide the "Filter By..." button (Explore has its own).
    onFilterPress?: () => void;
    activeFilterCount?: number;          // shown on the button
};


export default function ChallengeList<T extends ChallengeListItem>(
    {challenges, isLoading, errorMessage, onRetry, searchQuery, hasDateFilter = false,
        emptyTitle, emptyMessage, layout = 'cards', renderDetails, getSectionTitle, hasHeader = false,
        sort = null, onSortChange, onFilterPress, activeFilterCount = 0
    }: Props<T>) {
    const insets = useSafeAreaInsets();   // status bar height

    // Controls whether the sort options are visible.
    const [sortVisible, setSortVisible] = useState(false);

    // Whether the sort and filter buttons show. Not on an empty list, unless filters are what emptied
    // it: then the filter button has to stay, or there'd be no way to turn them off.
    const showControls = !!onSortChange && (challenges.length > 0 || activeFilterCount > 0);

    // STILL LOADING: a spinner on its own
    if (isLoading) {
        return <ActivityIndicator style={styles.centered} color={theme.colors.active} accessibilityLabel="Loading challenges" />;
    }

    // FAILED: the message, and a way to try again
    if (errorMessage) {
        return (
            <View style={styles.centered}>
                <Text style={styles.message} accessibilityRole="alert">{errorMessage}</Text>
                <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
                    <Text style={styles.retryText}>Try again</Text>
                </Pressable>
            </View>
        );
    }

    // LOADED: the list itself
    //   FlatList only builds the rows currently on screen, so a long list stays smooth.
    return (
        <View style={styles.fill}>
            <FlatList
                style={styles.fill}
                contentContainerStyle={[styles.content, layout === 'rows' && styles.rowsContent, {paddingTop: (layout === 'rows' ? 20 : searchQuery.trim() ? 140 : 80) + (hasHeader ? 0 : insets.top)}]}   // card layout leaves room for Explore's floating search controls
                data={challenges}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                keyExtractor={(challenge) => challenge.id}
                ItemSeparatorComponent={layout === 'rows' ? () => <View style={styles.separator} /> : undefined}
                // Sorting
                //   The control sits inside the list rather than above it, so it scrolls
                //   away with the content instead of taking up room permanently.
                ListHeaderComponent={
                    showControls ? (
                        <View style={sortStyles.container}>
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={sort ? sortTitle(sort) : 'Sort By'}
                                accessibilityState={{expanded: sortVisible}}
                                onPress={() => setSortVisible(true)}
                                style={({pressed}) => [
                                    sortStyles.dropdown,
                                    pressed && styles.pressed,
                                ]}
                            >
                                <Text
                                    style={[
                                        sortStyles.dropdownText,
                                        sort && sortStyles.activeText,
                                    ]}
                                    // Half as wide next to the filter button, so a long choice wraps instead of being cut off
                                    numberOfLines={onFilterPress ? 2 : 1}
                                    adjustsFontSizeToFit={!!onFilterPress}
                                    minimumFontScale={0.8}
                                >
                                    {sort ? sortTitle(sort) : 'Sort By...'}
                                </Text>

                                {/* Once a sort is chosen the icon becomes an ✕ that clears it.
                                    stopPropagation keeps that tap from also reaching the button
                                    underneath, which would reopen the sheet we just acted on. */}
                                {sort ? (
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Clear sorting"
                                        hitSlop={10}
                                        onPress={(event) => {
                                            event.stopPropagation();
                                            onSortChange?.(null);
                                        }}
                                    >
                                        <Ionicons
                                            name="close"
                                            size={22}
                                            color={theme.colors.text}
                                        />
                                    </Pressable>
                                ) : (
                                    <Ionicons
                                        name="swap-vertical"
                                        size={20}
                                        color={theme.colors.inactive}
                                    />
                                )}
                            </Pressable>

                            {/* Filter: opens the screen's filter sheet */}
                            {onFilterPress && (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel={activeFilterCount > 0 ? `Filters, ${activeFilterCount} applied` : 'Filter By'}
                                    onPress={onFilterPress}
                                    style={({pressed}) => [sortStyles.dropdown, pressed && styles.pressed]}
                                >
                                    <Text style={[sortStyles.dropdownText, activeFilterCount > 0 && sortStyles.activeText]} numberOfLines={1}>
                                        {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : 'Filter By...'}
                                    </Text>
                                    <Ionicons
                                        name={activeFilterCount > 0 ? 'funnel' : 'funnel-outline'}
                                        size={20}
                                        color={activeFilterCount > 0 ? theme.colors.text : theme.colors.inactive}
                                    />
                                </Pressable>
                            )}
                        </View>
                    ):
                        <></> // if no challenges, show nothing for the sort and filter
                }
                // Rows: one more divider under the last challenge, so every challenge has one below it
                ListFooterComponent={layout === 'rows' && challenges.length > 0 ? <View style={styles.separator} /> : undefined}
                // Nothing to show. The wording depends on why: a search or filter that matched
                // nothing is a different problem to there being no challenges at all, and each
                // one suggests a different next step.
                ListEmptyComponent={
                    <View style={styles.centered}>
                        <Text style={styles.title}>{emptyTitle ?? (searchQuery.trim() || hasDateFilter ? 'No matching challenges' : 'No challenges yet')}</Text>
                        <Text style={styles.message}>
                            {emptyMessage ?? (searchQuery.trim() || hasDateFilter
                                ? 'Try a different search or reset your filters.'
                                : 'Switch to Map and hold a spot to create the first challenge.')}
                        </Text>
                    </View>
                }
                // ONE CHALLENGE
                // Tapping anywhere on it opens that challenge's page.
                renderItem={({item: challenge, index}) => {
                    // First challenge in its section? Then the section's heading goes above it.
                    const sectionTitle = getSectionTitle?.(challenge);
                    const startsSection = index === 0 || sectionTitle !== getSectionTitle?.(challenges[index - 1]);

                    return (
                        <>
                            {sectionTitle && startsSection && (
                                <Text style={[styles.sectionTitle, layout === 'cards' && styles.cardsSectionTitle]} accessibilityRole="header">{sectionTitle}</Text>
                            )}
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`View challenge: ${challenge.title}`}
                                onPress={() => router.push({pathname: '/challenge/[id]', params: {id: challenge.id}})}
                                style={({pressed}) => [layout === 'rows' ? styles.row : styles.card, pressed && styles.pressed]}
                            >
                                {/* Title & Description */}
                                <View style={styles.cardBody}>
                                    {/* Rows show the arrow on the title line; cards show it centered on the right (below) */}
                                    <View style={styles.titleRow}>
                                        <Text style={[styles.title, styles.titleText]}>{challenge.title}</Text>
                                        {layout === 'rows' && <Ionicons name="chevron-forward" size={22} color={theme.colors.inactive} />}
                                    </View>
                                    {/* Cut off after a couple of lines, so one long description
                                        can't push every other challenge off the screen */}
                                    <Text style={styles.description} numberOfLines={layout === 'rows' ? 2 : 3} ellipsizeMode="tail">{challenge.description}</Text>

                                    {/* Anything extra the screen wants here, e.g. the Joined tab's
                                        "Joined on" line. Screens that pass nothing get nothing. */}
                                    {renderDetails?.(challenge)}

                                    {/* Challenge tags */}
                                    <ChallengeTagPills
                                        tags={challenge.tags}
                                        compact
                                    />
                                </View>

                                {/* Cards put the arrow here instead, centred against the whole card */}
                                {layout === 'cards' && <Ionicons name="chevron-forward" size={22} color={theme.colors.inactive} />}
                            </Pressable>
                        </>
                    );
                }}
            />

            {/* THE SORT SHEET
                Opened by the control above. The showControls check closes it on its own if
                the control disappears while it is open, so it can't be left floating over nothing.
                onRequestClose handles Android's back button. */}
            <Modal
                visible={sortVisible && showControls}
                transparent
                animationType="fade"
                onRequestClose={() => setSortVisible(false)}
            >
                {/* Tapping the dimmed area closes the sheet */}
                <Pressable
                    style={sortStyles.modalOverlay}
                    onPress={() => setSortVisible(false)}
                >
                    <View style={sortStyles.modalContent}>
                        <View style={sortStyles.modalHeader}>
                            <Text style={sortStyles.modalTitle}>
                                Sort challenges
                            </Text>

                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel="Close sort options"
                                onPress={() => setSortVisible(false)}
                            >
                                <Ionicons
                                    name="close"
                                    size={24}
                                    color={theme.colors.text}
                                />
                            </Pressable>
                        </View>

                        {/* One row per sort option, from challenge-sort.ts.
                            Picking one applies it and closes the sheet. */}
                        {CHALLENGE_SORT_OPTIONS.map((option) => {
                            // An option is the chosen one only if the field and the
                            // direction both match, e.g. "Price, high to low"
                            const isSelected =
                                sort?.field === option.field &&
                                sort?.direction === option.direction;

                            return (
                                <Pressable
                                    key={`${option.field}-${option.direction}`}
                                    accessibilityRole="button"
                                    accessibilityState={{selected: isSelected}}
                                    onPress={() => {
                                        onSortChange?.({
                                            field: option.field,
                                            direction: option.direction,
                                        });
                                        setSortVisible(false);
                                    }}
                                    style={({pressed}) => [
                                        sortStyles.option,
                                        isSelected && sortStyles.selectedOption,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            sortStyles.optionText,
                                            isSelected && sortStyles.selectedOptionText,
                                        ]}
                                    >
                                        {option.fieldLabel} ({option.directionLabel})
                                    </Text>

                                    {isSelected && (
                                        <Ionicons
                                            name="checkmark"
                                            size={20}
                                            color={theme.colors.active}
                                        />
                                    )}
                                </Pressable>
                            );
                        })}
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
}
