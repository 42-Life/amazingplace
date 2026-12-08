// CHALLENGE FILTER MODAL
// The filter sheet on the Explore and Joined tabs: phase, submission and voting dates, categories, photo or video, entry fee,
// and distance from the user.
//
// The filters being edited are kept here in local state rather than applied as the user taps,
// so nothing changes behind them while they are still choosing. Only Apply (or Reset) sends
// anything back to the tab, which means Close leaves the list exactly as it was.

// KEY IMPORTS
import DateSelector from '@/components/explore/DateSelector';
import RangeSlider from '@/components/RangeSlider';
import { challengeFilterStyles } from '@/constants/styles';
import { theme } from '@/constants/theme';
import {
    DISTANCE_OPTIONS_MILES,
    NO_FILTERS,
    PRICE_STEPS_CENTS,
    describePriceRange,
    priceRangeFromSlider,
    priceStepLabel,
    sliderFromPriceRange,
    type ChallengeFilters,
    type MediaTypeFilter,
    type PhaseFilter,
} from '@/lib/challenge-filters';
import { getDateFilterError } from '@/utils/challenge-dates';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ChallengeTagPicker from '@/components/ChallengeTagPicker';
import type { ChallengeTagId } from '@/constants/types';

// PROPS
type Props = {
    filters: ChallengeFilters;      // what is currently applied, used as the starting point
    canFilterByDistance: boolean;   // false until we know where the user is
    onApply: (filters: ChallengeFilters) => void;
    onClose: () => void;
};

// The phase choices, in the order they appear
const PHASE_OPTIONS: {value: PhaseFilter; label: string}[] = [
    {value: 'all', label: 'All'},
    {value: 'submission', label: 'Submission'},
    {value: 'voting', label: 'Voting'},
];

// The submission-type choices, in the order they appear
const MEDIA_OPTIONS: {value: MediaTypeFilter; label: string}[] = [
    {value: 'any', label: 'Any'},
    {value: 'photo', label: 'Photo'},
    {value: 'video', label: 'Video'},
];

// CHIP
// One rounded, tappable option. Used for both the submission-type and distance rows.
function Chip({label, selected, disabled, onPress}: {label: string; selected: boolean; disabled?: boolean; onPress: () => void}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{selected, disabled: !!disabled}}
            disabled={disabled}
            onPress={onPress}
            style={[challengeFilterStyles.chip, selected && challengeFilterStyles.chipSelected, disabled && challengeFilterStyles.chipDisabled]}
        >
            <Text style={[challengeFilterStyles.chipText, selected && challengeFilterStyles.chipTextSelected]}>{label}</Text>
        </Pressable>
    );
}

// RADIO BUTTON
// One choice out of a group, where picking it unpicks the others. Used for the phase row.
function Radio({label, selected, onPress}: {label: string; selected: boolean; onPress: () => void}) {
    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityLabel={label}
            accessibilityState={{checked: selected}}
            onPress={onPress}
            style={challengeFilterStyles.radio}
        >
            <Ionicons
                name={selected ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={selected ? theme.colors.activePressed : theme.colors.inactive}
            />
            <Text style={challengeFilterStyles.radioText}>{label}</Text>
        </Pressable>
    );
}

export default function ChallengeFilterModal({filters, canFilterByDistance, onApply, onClose}: Props) {
    // Each filter starts from what is already applied, then is edited here until Apply
    const [phase, setPhase] = useState<PhaseFilter>(filters.phase);
    const [submissionsBegin, setSubmissionsBegin] = useState(filters.submissionsBegin);
    const [submissionsEnd, setSubmissionsEnd] = useState(filters.submissionsEnd);
    const [votingBegins, setVotingBegins] = useState(filters.votingBegins);
    const [votingEnds, setVotingEnds] = useState(filters.votingEnds);
    const [mediaType, setMediaType] = useState<MediaTypeFilter>(filters.mediaType);
    const [maxDistanceMiles, setMaxDistanceMiles] = useState<number | null>(filters.maxDistanceMiles);
    const [error, setError] = useState<string | null>(null);
    const [tags, setTags] = useState<ChallengeTagId[]>(
        filters.tags ?? []
    );

    // Entry fee: the free-only switch, and where the two slider handles sit (as step numbers, see PRICE_STEPS_CENTS)
    const startingSlider = sliderFromPriceRange(filters.minPriceCents, filters.maxPriceCents);
    const [freeOnly, setFreeOnly] = useState(filters.freeOnly);
    const [priceMinIndex, setPriceMinIndex] = useState(startingSlider.minIndex);
    const [priceMaxIndex, setPriceMaxIndex] = useState(startingSlider.maxIndex);
    const priceRange = priceRangeFromSlider(priceMinIndex, priceMaxIndex);   // the handles as prices in cents

    // APPLY THE FILTERS
    // Checks the dates make sense, then hands everything back to the tab.
    function apply() {
        // STEP 1: Trim the dates. An empty string means "no limit", which is always allowed.
        const dates = {
            submissionsBegin: submissionsBegin.trim(),
            submissionsEnd: submissionsEnd.trim(),
            votingBegins: votingBegins.trim(),
            votingEnds: votingEnds.trim(),
        };

        // STEP 2: Refuse dates that could never match anything, e.g. a backwards range
        const dateError = getDateFilterError(dates);
        if (dateError) {
            setError(dateError);
            return;
        }

        // STEP 3: Hand the filters back.
        //   Distance is dropped when the user's location isn't known, since there would be
        //   nothing to measure from and every challenge would be filtered out.
        //   With "free only" on, the price range is ignored when filtering, but kept here so
        //   switching it off again puts the handles back where they were.
        onApply({...dates,
            phase,
            mediaType,
            maxDistanceMiles: canFilterByDistance ? maxDistanceMiles : null,
            tags,
            freeOnly,
            ...priceRange,
        });
    }

    return (
        <Modal transparent animationType="fade" visible onRequestClose={onClose}>
            <View style={challengeFilterStyles.backdrop}>
                <SafeAreaView style={challengeFilterStyles.safe} pointerEvents="box-none">
                    <ScrollView contentContainerStyle={challengeFilterStyles.container} keyboardShouldPersistTaps="handled">
                        {/* The dimmed area above the sheet. Tapping it closes the filters,
                            which is the gesture people expect from a sheet like this. */}
                        <Pressable
                            style={challengeFilterStyles.dismissArea}
                            accessibilityRole="button"
                            accessibilityLabel="Close filters"
                            onPress={onClose}
                        />
                        <View style={challengeFilterStyles.sheet} accessibilityViewIsModal>
                            <View style={challengeFilterStyles.header}>
                                <Text style={challengeFilterStyles.title} accessibilityRole="header">Filter challenges</Text>
                                <Pressable accessibilityRole="button" accessibilityLabel="Close filters" onPress={onClose} style={challengeFilterStyles.close}>
                                    <Ionicons name="close-outline" size={26} color={theme.colors.text} />
                                </Pressable>
                            </View>

                            <Text style={challengeFilterStyles.fieldLabel}>Phase</Text>
                            <View style={challengeFilterStyles.radioRow} accessibilityRole="radiogroup" accessibilityLabel="Phase">
                                {PHASE_OPTIONS.map((option) => (
                                    <Radio
                                        key={option.value}
                                        label={option.label}
                                        selected={phase === option.value}
                                        onPress={() => setPhase(option.value)}
                                    />
                                ))}
                            </View>

                            {/* Date Picker Filters
                                Shows challenges whose submissions (or voting) begin on or after the
                                first date and end on or before the second.
                                Each date limits its partner's picker, so a backwards range can't be
                                chosen in the first place. The check in apply() still runs, because
                                the web build allows typing a date directly. */}
                            <Text style={challengeFilterStyles.fieldLabel}>Submissions begin</Text>
                            <DateSelector
                                label="Submissions begin"
                                value={submissionsBegin}
                                maximumDate={submissionsEnd || undefined}
                                onChange={(value) => {setSubmissionsBegin(value); setError(null);}}
                            />
                            <Text style={challengeFilterStyles.fieldLabel}>Submissions end</Text>
                            <DateSelector
                                label="Submissions end"
                                value={submissionsEnd}
                                minimumDate={submissionsBegin || undefined}
                                onChange={(value) => {setSubmissionsEnd(value); setError(null);}}
                            />
                            <Text style={challengeFilterStyles.fieldLabel}>Voting begins</Text>
                            <DateSelector
                                label="Voting begins"
                                value={votingBegins}
                                maximumDate={votingEnds || undefined}
                                onChange={(value) => {setVotingBegins(value); setError(null);}}
                            />
                            <Text style={challengeFilterStyles.fieldLabel}>Voting ends</Text>
                            <DateSelector
                                label="Voting ends"
                                value={votingEnds}
                                minimumDate={votingBegins || undefined}
                                onChange={(value) => {setVotingEnds(value); setError(null);}}
                            />

                            {/* Tags
                                The same picker the create form uses, but with the cap raised past
                                the number of categories: a challenge may only have 3, while
                                filtering should let you search for as many as you like. */}
                            <Text style={challengeFilterStyles.label}>Categories</Text>

                            <ChallengeTagPicker
                                value={tags}
                                onChange={setTags}
                                maxSelections={12}
                            />

                            <Text style={challengeFilterStyles.fieldLabel}>Submission type</Text>
                            <View style={challengeFilterStyles.chipRow}>
                                {MEDIA_OPTIONS.map((option) => (
                                    <Chip
                                        key={option.value}
                                        label={option.label}
                                        selected={mediaType === option.value}
                                        onPress={() => setMediaType(option.value)}
                                    />
                                ))}
                            </View>

                            {/* Entry fee Filter
                                STEP 1: a switch for free challenges only.
                                STEP 2: otherwise, a two-handle slider for the lowest and highest price.
                                        It is greyed out while "free only" is on.
                                STEP 3: a line underneath says what is chosen in words. */}
                            <Text style={challengeFilterStyles.fieldLabel}>Entry fee</Text>
                            <View style={challengeFilterStyles.switchRow}>
                                <Text style={challengeFilterStyles.switchLabel}>Free challenges only</Text>
                                <Switch
                                    value={freeOnly}
                                    onValueChange={setFreeOnly}
                                    trackColor={{false: theme.colors.tabBarBorder, true: theme.colors.active}}
                                    accessibilityLabel="Free challenges only"
                                />
                            </View>
                            <RangeSlider
                                minIndex={priceMinIndex}
                                maxIndex={priceMaxIndex}
                                stepCount={PRICE_STEPS_CENTS.length}
                                onChange={(min, max) => {setPriceMinIndex(min); setPriceMaxIndex(max);}}
                                getLabel={priceStepLabel}
                                minThumbLabel="Lowest price"
                                maxThumbLabel="Highest price"
                                disabled={freeOnly}
                            />
                            <View style={challengeFilterStyles.sliderEnds}>
                                <Text style={challengeFilterStyles.hint}>{priceStepLabel(0)}</Text>
                                <Text style={challengeFilterStyles.hint}>{priceStepLabel(PRICE_STEPS_CENTS.length - 1)}</Text>
                            </View>
                            <Text style={challengeFilterStyles.priceSummary} accessibilityLiveRegion="polite">
                                {describePriceRange(priceRange.minPriceCents, priceRange.maxPriceCents, freeOnly)}
                            </Text>

                            <Text style={challengeFilterStyles.fieldLabel}>Distance from Me</Text>
                            <View style={challengeFilterStyles.chipRow}>
                                <Chip
                                    label="Any"
                                    selected={maxDistanceMiles === null}
                                    disabled={!canFilterByDistance}
                                    onPress={() => setMaxDistanceMiles(null)}
                                />
                                {DISTANCE_OPTIONS_MILES.map((miles) => (
                                    <Chip
                                        key={miles}
                                        label={`${miles} mi`}
                                        selected={maxDistanceMiles === miles}
                                        disabled={!canFilterByDistance}
                                        onPress={() => setMaxDistanceMiles(miles)}
                                    />
                                ))}
                            </View>
                            {/* Says why the distance chips are greyed out, rather than
                                leaving the user to guess */}
                            {!canFilterByDistance && (
                                <Text style={challengeFilterStyles.hint}>Turn on location access to filter by distance.</Text>
                            )}

                            {error && <Text style={challengeFilterStyles.error} accessibilityRole="alert">{error}</Text>}
                            {/* Reset clears everything at once by applying the empty set of
                                filters, which also closes the sheet. */}
                            <View style={challengeFilterStyles.actions}>
                                <Pressable accessibilityRole="button" onPress={() => onApply(NO_FILTERS)} style={challengeFilterStyles.reset}>
                                    <Text style={challengeFilterStyles.resetText}>Reset filters</Text>
                                </Pressable>
                                <Pressable accessibilityRole="button" onPress={apply} style={challengeFilterStyles.apply}>
                                    <Text style={challengeFilterStyles.applyText}>Apply filters</Text>
                                </Pressable>
                            </View>
                        </View>
                    </ScrollView>
                </SafeAreaView>
            </View>
        </Modal>
    );
}