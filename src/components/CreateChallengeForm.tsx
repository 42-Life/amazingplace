// CREATE CHALLENGE FORM
// Three-step form for making a new challenge: details, then location (and radius), then a final review.
// Used by the Create tab, by "Give me a challenge" (which fills in the name, description and category),
// and by the map's long-press (which passes in the location already chosen, so step 2 only sets the radius).

// KEY IMPORTS
import TextInput from '@/components/KeyboardTextInput';
// Hooks
import {useState} from 'react';
// React and Expo functions and components
import {ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View} from 'react-native';
import type {LatLng, Region} from 'react-native-maps';
import {Slider} from '@expo/ui/community/slider';
import {SafeAreaView} from 'react-native-safe-area-context';
// Internal imports
import {theme} from '@/constants/theme';
import {createChallengeStyles as styles} from '@/constants/styles';
import {createChallenge} from '@/lib/challenges';
import {MAX_PRICE_CENTS, MIN_PRICE_CENTS, formatPrice, parsePrice} from '@/utils/price';
import DateSelector from '@/components/explore/DateSelector';
import ChallengeAreaMap, {formatRadius} from '@/components/ChallengeAreaMap';
import MediaTypePicker from '@/components/MediaTypePicker';
import ChallengeTagPicker from '@/components/ChallengeTagPicker';
import {ChallengeTags} from '@/components/ChallengeTags';
import {DEFAULT_VOTING_DAYS, addDays, getChallengeDate, getVotingStartDate} from '@/utils/challenge-dates';
import type {ChallengeLocation, ChallengeTagId, MediaType} from '@/constants/types';

// Where the map starts on step 2: BU College of Arts and Sciences
const START_REGION: Region = {
    latitude: 42.350294,
    longitude: -71.105765,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
}

// Radius slider: how far from the pin photos and videos may be taken, in meters
const MIN_RADIUS_M = 25;
const MAX_RADIUS_M = 1000;
const RADIUS_STEP_M = 25;
const DEFAULT_RADIUS_M = 100;

// Shown as "Nov 20, 2026" (the date is read at midday so time zones can't shift it a day)
function formatDate(value: string): string {
    const date = new Date(`${value}T12:00:00`);
    return date.toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});
}

// ENTRY FEE CHECK
// Blank means free. Anything else has to be a real amount Stripe will accept,
// so a half-typed "0." can't become a challenge nobody can pay for.
// Returns null while the amount is fine, and the reason when it isn't.
function getPriceError(priceCents: number | null): string | null {
    // Step 1: Not a readable amount yet
    if (priceCents === null) {
        return 'Enter an amount like 5 or 5.50.';
    }
    // Step 2: Paid, but under Stripe's minimum charge
    if (priceCents > 0 && priceCents < MIN_PRICE_CENTS) {
        return `A paid challenge must cost at least ${formatPrice(MIN_PRICE_CENTS)}.`;
    }
    // Step 3: Over the app's maximum
    if (priceCents > MAX_PRICE_CENTS) {
        return `A challenge can't cost more than ${formatPrice(MAX_PRICE_CENTS)}.`;
    }
    // Step 4: Free, or a usable price
    return null;
}

const TOTAL_STEPS = 3;


// PROPS
// All optional, so the Challenges tab can keep rendering <CreateChallengeForm /> as before
type CreateChallengeFormProps = {
    fixedCoordinate?: LatLng,                           // location already chosen (map long-press); the user can't move it
    onCreated?: (created: ChallengeLocation) => void,   // called after a successful save; the form resets itself if absent
    onCancel?: () => void,                              // shows a Cancel button on step 1 when given
    initialTitle?: string,                              // starting name (from "Give me a challenge")
    initialDescription?: string,                        // starting description (from "Give me a challenge")
    initialTags?: ChallengeTagId[],                     // starting categories (from "Give me a challenge")
}


// MAIN FUNCTION
export default function CreateChallengeForm({fixedCoordinate, onCreated, onCancel, initialTitle = '', initialDescription = '', initialTags = []}: CreateChallengeFormProps) {
    const {colors} = theme;

    // Where the pin starts: the chosen spot if there is one, otherwise BU
    let startCoordinate = {latitude: START_REGION.latitude, longitude: START_REGION.longitude};
    if (fixedCoordinate) {
        startCoordinate = fixedCoordinate;
    }

    // Step 2 sets only the radius when the location was already chosen on the map
    let locationStepTitle = 'Location';
    if (fixedCoordinate) {
        locationStepTitle = 'Radius';
    }
    const stepTitles = ['Details', locationStepTitle, 'Review'];

    // Form state (name, description and categories may start filled in by "Give me a challenge")
    const [step, setStep] = useState(1);
    const [title, setTitle] = useState(initialTitle);
    const [description, setDescription] = useState(initialDescription);
    const [mediaType, setMediaType] = useState<MediaType>('photo');  // whether entries are photos or videos
    const [priceText, setPriceText] = useState('');                  // entry fee as typed, in dollars ('' = free)
    const [tags, setTags] = useState<ChallengeTagId[]>(initialTags); // 1 to 3 categories
    const [coordinate, setCoordinate] = useState(startCoordinate);   // the spot under the pin
    const [radiusM, setRadiusM] = useState(DEFAULT_RADIUS_M);        // entries must be taken within this many meters of the pin
    const [startAt, setStartAt] = useState(getChallengeDate());      // first day of the challenge, YYYY-MM-DD (starts as today)
    const [endAt, setEndAt] = useState('');                         // last day of entries, YYYY-MM-DD ('' = not picked yet)
    const [votingEndAt, setVotingEndAt] = useState('');              // last day of voting, YYYY-MM-DD ('' = not picked yet)
    const [isSubmitting, setIsSubmitting] = useState(false);         // true while saving; blocks double submits

    // ENTRY FEE
    //   Blank means free (0 cents). parsePrice gives null for anything it can't read.
    let priceCents: number | null = 0;
    if (priceText.trim() !== '') {
        priceCents = parsePrice(priceText);
    }
    const priceError = getPriceError(priceCents);

    // Step 1 is only done once both fields have text, a category is picked, all three dates are picked, and the fee is usable
    const hasText = title.trim().length > 0 && description.trim().length > 0;
    const hasDates = startAt !== '' && endAt !== '' && votingEndAt !== '';
    const isDetailsValid = hasText && tags.length > 0 && hasDates && priceError === null;

    // Changing the start date clears end dates that would now come before it
    function changeStartAt(value: string) {
        setStartAt(value);
        if (endAt && value && endAt < value) {
            setEndAt('');
            setVotingEndAt('');
        }
    }

    // Picking when entries close also picks when voting ends (DEFAULT_VOTING_DAYS later),
    //   unless the user already chose a voting end date that still comes after it
    function changeEndAt(value: string) {
        setEndAt(value);
        const needsVotingEnd = !votingEndAt || votingEndAt <= value;
        if (value && needsVotingEnd) {
            setVotingEndAt(addDays(value, DEFAULT_VOTING_DAYS));
        }
    }

    // The line under the entry fee: the problem if there is one, otherwise what the fee means
    let priceHint = 'Leave this blank to let anyone enter for free.';
    if (priceError) {
        priceHint = priceError;
    } else if (priceCents) {
        priceHint = `People pay ${formatPrice(priceCents)} once to enter. This can’t be changed later.`;
    }

    // Only step 1 can block the Next button
    let canGoNext = true;
    if (step === 1) {
        canGoNext = isDetailsValid;
    }

    // Wording that changes with the entry type, e.g. "What should participants film?"
    let captureVerb = 'photograph';
    let radiusLabel = 'Photo radius';
    if (mediaType === 'video') {
        captureVerb = 'film';
        radiusLabel = 'Video radius';
    }

    // The radius slider moves in steps of RADIUS_STEP_M meters
    function changeRadius(value: number) {
        const roundedRadius = Math.round(value / RADIUS_STEP_M) * RADIUS_STEP_M;
        setRadiusM(roundedRadius);
    }

    // Footer buttons move between steps
    function goToPreviousStep() {
        setStep(step - 1);
    }
    function goToNextStep() {
        setStep(step + 1);
    }

    // Reset the form back to a blank step 1
    function resetForm() {
        setStep(1);
        setTitle('');
        setDescription('');
        setMediaType('photo');
        setPriceText('');
        setTags([]);
        setCoordinate(startCoordinate);
        setRadiusM(DEFAULT_RADIUS_M);
        setStartAt(getChallengeDate());
        setEndAt('');
        setVotingEndAt('');
    }

    // Back to a blank form, unless the caller wants to take over
    function finish(created: ChallengeLocation) {
        if (onCreated) {
            onCreated(created);
        } else {
            resetForm();
        }
    }

    // KEY HANDLER: SUBMIT
    async function submit() {
        // Step 1: Ignore extra taps while a save is already running
        if (isSubmitting) {
            return;
        }
        setIsSubmitting(true);

        try {
            // Step 2: Save the challenge
            //   priceCents is null only while the field is mid-edit, which isDetailsValid blocks
            const created = await createChallenge({
                title: title,
                description: description,
                latitude: coordinate.latitude,
                longitude: coordinate.longitude,
                radius_m: radiusM,
                start_at: startAt,
                end_at: endAt,
                voting_end_at: votingEndAt,
                media_type: mediaType,
                price_cents: priceCents ?? 0,
                tags: tags,
            });

            // Step 3: Confirm success, then close or reset the form
            Alert.alert('Challenge created', `"${created.title}" is now live on the map.`);
            finish(created);
        } catch (err: any) {
            // Step 4: Show what went wrong
            Alert.alert('Could not create challenge', err?.message ?? 'Something went wrong. Please try again.');
        } finally {
            // Step 5: Let the user tap the button again
            setIsSubmitting(false);
        }
    }

    // FORM STEP 1: NAME, DESCRIPTION, CATEGORIES, FEE AND DATES
    function DetailsStep() {
        return(
            <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
                    <Text style={styles.label}>Name</Text>
                    <TextInput
                        style={styles.input}
                        value={title}
                        onChangeText={setTitle}
                        placeholder="e.g. Best photo of the Charles River"
                        placeholderTextColor={colors.inactive}
                        maxLength={80}
                    />

                    <Text style={styles.label}>Entries</Text>
                    <MediaTypePicker value={mediaType} onChange={setMediaType} />
                    <Text style={styles.hint}>
                        {mediaType === 'video'
                            ? 'Record a video (up to 30 seconds) to enter.'
                            : 'Upload a photo to enter.'} This can’t be changed later.
                    </Text>

                    <Text style={styles.label}>Description</Text>
                    <TextInput
                        style={[styles.input, styles.inputMultiline]}
                        value={description}
                        onChangeText={setDescription}
                        placeholder={`What should participants ${captureVerb}?`}
                        placeholderTextColor={colors.inactive}
                        multiline
                        maxLength={500}
                    />
                    <Text style={styles.hint}>{description.length}/500</Text>

                    <Text style={styles.label}>Categories</Text>
                    <ChallengeTagPicker value={tags} onChange={setTags} />

                    <Text style={styles.label}>Entry fee</Text>
                    <TextInput
                        style={styles.input}
                        value={priceText}
                        onChangeText={setPriceText}
                        placeholder="Free"
                        placeholderTextColor={colors.inactive}
                        keyboardType="decimal-pad"
                        maxLength={9}
                    />
                    <Text style={[styles.hint, priceError ? styles.errorHint : null]}>{priceHint}</Text>

                    <Text style={styles.label}>Start date</Text>
                    <DateSelector
                        label="Start date"
                        value={startAt}
                        onChange={changeStartAt}
                        minimumDate={getChallengeDate()}
                    />

                    <Text style={styles.label}>Entries close</Text>
                    <DateSelector
                        label="Entries close"
                        value={endAt}
                        onChange={changeEndAt}
                        minimumDate={startAt || getChallengeDate()}   // can't end before it starts
                    />
                    <Text style={styles.hint}>People can enter from the start of the first day through the end of this one.</Text>

                    <Text style={styles.label}>Voting ends</Text>
                    <DateSelector
                        label="Voting ends"
                        value={votingEndAt}
                        onChange={setVotingEndAt}
                        minimumDate={endAt ? getVotingStartDate({end_at: endAt}) : startAt || getChallengeDate()}   // voting starts the day after entries close
                    />
                    <Text style={styles.hint}>
                        {endAt
                            ? `Voting opens ${formatDate(getVotingStartDate({end_at: endAt}))}, the day after entries close, and runs through the end of this day.`
                            : 'Voting opens the day after entries close.'}
                    </Text>
                </ScrollView>
            </KeyboardAvoidingView>
        )
    }

    // FORM STEP 2: PICK LOCATION AND RADIUS
    //   The pin never moves on screen. The user drags the map under it,
    //   and whatever is at the centre when they let go is the location.
    //   The slider below sets how far from the pin entries may be taken (drawn as a circle).
    //   With a fixedCoordinate the map is locked on that spot and zooms to fit the circle instead.
    function LocationStep() {
        return(
            <View style={styles.body}>
            <ChallengeAreaMap
                coordinate={coordinate}
                radiusM={radiusM}
                onCoordinateChange={fixedCoordinate ? undefined : setCoordinate}
            />

            {/* Radius slider */}
            <View style={styles.radiusPanel}>
                <Text style={styles.label}>{radiusLabel}: {formatRadius(radiusM)}</Text>
                <Slider
                    value={radiusM}
                    minimumValue={MIN_RADIUS_M}
                    maximumValue={MAX_RADIUS_M}
                    step={RADIUS_STEP_M}
                    onValueChange={changeRadius}
                    minimumTrackTintColor={colors.active}
                    accessibilityLabel={radiusLabel}
                />
                <Text style={styles.hint}>{mediaType === 'video' ? 'Videos' : 'Photos'} must be taken within this distance of the pin.</Text>
            </View>
            </View>
        )
    }

    // FORM STEP 3: REVIEW EVERYTHING BEFORE SUBMITTING
    function ReviewStep() {
        return(
            <ScrollView style={styles.body} contentContainerStyle={styles.formContent}>
                <Text style={styles.label}>Name</Text>
                <Text style={styles.reviewValue}>{title.trim()}</Text>

                <Text style={styles.label}>Entries</Text>
                <Text style={styles.reviewValue}>{mediaType === 'video' ? 'Videos (up to 30 seconds)' : 'Photos'}</Text>

                <Text style={styles.label}>Description</Text>
                <Text style={styles.reviewValue}>{description.trim()}</Text>

                <Text style={styles.label}>Categories</Text>
                <ChallengeTags tags={tags} />

                <Text style={styles.label}>Entry fee</Text>
                <Text style={styles.reviewValue}>{priceCents ? formatPrice(priceCents) : 'Free'}</Text>

                <Text style={styles.label}>Latitude</Text>
                <Text style={styles.reviewValue}>{coordinate.latitude.toFixed(6)}</Text>

                <Text style={styles.label}>Longitude</Text>
                <Text style={styles.reviewValue}>{coordinate.longitude.toFixed(6)}</Text>

                <Text style={styles.label}>Starts</Text>
                <Text style={styles.reviewValue}>{formatDate(startAt)}</Text>

                <Text style={styles.label}>Entries close</Text>
                <Text style={styles.reviewValue}>{formatDate(endAt)}</Text>

                <Text style={styles.label}>Voting</Text>
                <Text style={styles.reviewValue}>{formatDate(getVotingStartDate({end_at: endAt}))} – {formatDate(votingEndAt)}</Text>

                <Text style={styles.label}>{radiusLabel}</Text>
                <Text style={styles.reviewValue}>{formatRadius(radiusM)}</Text>

                <Text style={styles.label}>Location</Text>
                <ChallengeAreaMap coordinate={coordinate} radiusM={radiusM} showCoordinates={false} style={styles.reviewMap} />
            </ScrollView>
        )
    }

    // One piece of the progress bar per step, filled in for steps already reached
    function renderProgressSegment(stepTitle: string, index: number) {
        return <View key={stepTitle} style={[styles.progressSegment, index < step && styles.progressSegmentDone]} />;
    }

    return(
        <SafeAreaView style={styles.safe} edges={['top']}>
            {/* HEADER: title, which step we're on, and a progress bar */}
            <View style={styles.header}>
                <Text style={styles.title}>New Challenge</Text>
                <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}: {stepTitles[step - 1]}</Text>
                <View style={styles.progressTrack}>
                    {stepTitles.map(renderProgressSegment)}
                </View>
            </View>

            {/* BODY: changes with the step */}
            {step === 1 && DetailsStep()}
            {step === 2 && LocationStep()}
            {step === 3 && ReviewStep()}

            {/* FOOTER: back and next/submit */}
            <View style={styles.footer}>
                {step === 1 && onCancel && (
                    <Pressable
                        style={[styles.button, styles.buttonSecondary]}
                        onPress={onCancel}
                    >
                        <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Cancel</Text>
                    </Pressable>
                )}
                {step > 1 && (
                    <Pressable
                        style={[styles.button, styles.buttonSecondary, isSubmitting && styles.buttonDisabled]}
                        onPress={goToPreviousStep}
                        disabled={isSubmitting}
                    >
                        <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Back</Text>
                    </Pressable>
                )}
                {step < TOTAL_STEPS ? (
                    <Pressable
                        style={[styles.button, !canGoNext && styles.buttonDisabled]}
                        onPress={goToNextStep}
                        disabled={!canGoNext}
                    >
                        <Text style={styles.buttonText}>Next</Text>
                    </Pressable>
                ) : (
                    <Pressable
                        style={[styles.button, isSubmitting && styles.buttonDisabled]}
                        onPress={submit}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Create challenge</Text>}
                    </Pressable>
                )}
            </View>
        </SafeAreaView>
    )
}
