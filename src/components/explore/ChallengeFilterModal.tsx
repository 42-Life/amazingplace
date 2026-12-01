// CHALLENGE FILTER MODAL
// The filter sheet on the Explore tab: start-date range, categories, photo or video, entry fee,
// and distance from the user.
//
// The filters being edited are kept here in local state rather than applied as the user taps,
// so nothing changes behind them while they are still choosing. Only Apply (or Reset) sends
// anything back to Explore, which means Close leaves the list exactly as it was.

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
} from '@/lib/challenge-filters';
import { isValidChallengeDate } from '@/utils/challenge-dates';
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

export default function ChallengeFilterModal({filters, canFilterByDistance, onApply, onClose}: Props) {
    // Each filter starts from what is already applied, then is edited here until Apply
    const [from, setFrom] = useState(filters.from);
    const [through, setThrough] = useState(filters.through);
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
    // Checks the dates make sense, then hands everything back to Explore.
    function apply() {
        // STEP 1: Trim the dates. An empty string means "no limit", which is always allowed.
        const range = {from: from.trim(), through: through.trim()};

        // STEP 2: Refuse anything that isn't a real date, e.g. typed by hand on the web
        if ([range.from, range.through].some((date) => date && !isValidChallengeDate(date))) {
            setError('Select valid dates.');
            return;
        }

        // STEP 3: Refuse a backwards range, which could never match anything
        //   Comparing "YYYY-MM-DD" as text works because that format sorts in date order.
        if (range.from && range.through && range.from > range.through) {
            setError('From must be on or before Through.');
            return;
        }

        // STEP 4: Hand the filters back.
        //   Distance is dropped when the user's location isn't known, since there would be
        //   nothing to measure from and every challenge would be filtered out.
        //   With "free only" on, the price range is ignored when filtering, but kept here so
        //   switching it off again puts the handles back where they were.
        onApply({...range,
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

                            {/* Date Picker Filter
                                Each date limits the other's picker, so an impossible range
                                can't be chosen in the first place. The check in apply() still
                                runs, because the web build allows typing a date directly. */}
                            <Text style={challengeFilterStyles.fieldLabel}>Start date from</Text>
                            <DateSelector
                                label="Competition start date from"
                                value={from}
                                maximumDate={through || undefined}
                                onChange={(value) => {setFrom(value); setError(null);}}
                            />
                            <Text style={challengeFilterStyles.fieldLabel}>Start date through</Text>
                            <DateSelector
                                label="Competition start date through"
                                value={through}
                                minimumDate={from || undefined}
                                onChange={(value) => {setThrough(value); setError(null);}}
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