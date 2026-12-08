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
import {Ionicons} from '@expo/vector-icons';
import {Image} from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
// Internal imports
import {theme} from '@/constants/theme';
import {createChallengeStyles as styles} from '@/constants/styles';
import {createChallenge} from '@/lib/challenges';
import {getPreviewFile} from '@/utils/media';
import {MAX_PRICE_CENTS, MIN_PRICE_CENTS, formatPrice, parsePrice} from '@/utils/price';
import DateSelector from '@/components/explore/DateSelector';
import ChallengeAreaMap, {formatRadius} from '@/components/ChallengeAreaMap';
import MediaTypePicker from '@/components/MediaTypePicker';
import ChallengeTagPicker from '@/components/ChallengeTagPicker';
import ExpandableText from '@/components/ExpandableText';
import PhotoLightbox from '@/components/PhotoLightbox';
import {ChallengeTags} from '@/components/ChallengeTags';
import {DEFAULT_VOTING_DAYS, addDays, getChallengeDate, getVotingStartDate} from '@/utils/challenge-dates';
import {MAX_LOCATION_NAME_LENGTH} from '@/utils/location-name';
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

// Shown as "350m", or "1km" once the radius reaches 1000 meters (used on the review step)
function formatRadiusShort(meters: number): string {
    if (meters >= 1000) {
        return `${meters / 1000}km`;
    }
    return `${meters}m`;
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

    // Step 2 sets only the radius and the nickname when the location was already chosen on the map
    let locationStepTitle = 'Location';
    if (fixedCoordinate) {
        locationStepTitle = 'Radius and name';
    }
    const stepTitles = ['Details', locationStepTitle, 'Review'];

    // Form state (name, description and categories may start filled in by "Give me a challenge")
    const [step, setStep] = useState(1);
    const [title, setTitle] = useState(initialTitle);
    const [description, setDescription] = useState(initialDescription);
    const [mediaType, setMediaType] = useState<MediaType>('photo');  // whether entries are photos or videos
    const [priceText, setPriceText] = useState('');                  // entry fee as typed, in dollars ('' = free)
    const [tags, setTags] = useState<ChallengeTagId[]>(initialTags); // 1 to 3 categories
    const [previewUri, setPreviewUri] = useState<string | null>(null);  // preview photo on the phone, uploaded on submit (null = none)
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);       // true while the enlarged preview photo is showing (review step)
    const [coordinate, setCoordinate] = useState(startCoordinate);   // the spot under the pin
    const [locationName, setLocationName] = useState('');            // what to call the spot, e.g. "The BU Beach" ('' = no nickname)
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

    // The line under the entry fee: the problem if there is one, otherwise what the fee means
    let priceHint = 'Leave this blank to let anyone enter for free.';
    if (priceError) {
        priceHint = priceError;
    } else if (priceCents) {
        priceHint = `People pay ${formatPrice(priceCents)} once to enter. This can’t be changed later.`;
    }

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

    // The preview photo: remove it, or show / hide it enlarged on the review step
    function removePreview() {
        setPreviewUri(null);
    }
    function openPreview() {
        setIsPreviewOpen(true);
    }
    function closePreview() {
        setIsPreviewOpen(false);
    }

    // Reset the form back to a blank step 1
    function resetForm() {
        setStep(1);
        setTitle('');
        setDescription('');
        setMediaType('photo');
        setPriceText('');
        setTags([]);
        setPreviewUri(null);
        setIsPreviewOpen(false);
        setCoordinate(startCoordinate);
        setLocationName('');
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

    // KEY HANDLER: PICK A PREVIEW PHOTO
    //   Opens the phone's photo library. No permission request: the system picker hands back
    //   only the photo chosen, so neither iOS nor Android asks for library access first.
    //   allowsEditing is what makes this safe to store: the editor returns a JPEG, so an
    //   iPhone's HEIC originals never reach a bucket that doesn't accept them.
    async function pickPreview() {
        try {
            // Step 1: Open the photo library and let the user crop to the card's shape
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [4, 3],     // the shape of the card the photo ends up in
                quality: 0.8,       // smaller files, no visible difference on a card
            });
            if (result.canceled) {
                return;
            }

            // Step 2: Refuse anything storage would reject, while the user can still pick another
            const picked = result.assets[0];
            if (!getPreviewFile(picked.uri)) {
                Alert.alert('Unsupported photo', 'A preview photo must be a JPEG, PNG or WebP image.');
                return;
            }

            // Step 3: Keep the photo; it's uploaded when the challenge is published
            setPreviewUri(picked.uri);
        } catch (err: any) {
            Alert.alert('Could not open your photos', err?.message ?? 'Something went wrong. Please try again.');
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
            // Step 2: Save the challenge, uploading the preview photo if one was picked
            //   priceCents is null only while the field is mid-edit, which isDetailsValid blocks
            const created = await createChallenge(
                {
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
                    location_name: locationName,
                },
                previewUri,
            );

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

    // FORM STEP 1: NAME, DESCRIPTION, CATEGORIES, PREVIEW PHOTO, FEE AND DATES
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

                    <Text style={styles.label}>Preview photo</Text>
                    {previewUri ? (
                        <>
                            <Image
                                source={{uri: previewUri}}
                                style={styles.previewImage}
                                contentFit="cover"
                                accessibilityLabel="Chosen preview photo"
                            />
                            <View style={styles.previewActions}>
                                <Pressable accessibilityRole="button" style={styles.previewAction} onPress={pickPreview}>
                                    <Text style={styles.previewActionText}>Change photo</Text>
                                </Pressable>
                                <Pressable accessibilityRole="button" style={styles.previewAction} onPress={removePreview}>
                                    <Text style={[styles.previewActionText, styles.previewActionRemove]}>Remove</Text>
                                </Pressable>
                            </View>
                        </>
                    ) : (
                        <Pressable accessibilityRole="button" accessibilityLabel="Add a preview photo" style={styles.previewPicker} onPress={pickPreview}>
                            <Ionicons name="image-outline" size={22} color={colors.inactive} />
                            <Text style={styles.previewPickerText}>Add a photo</Text>
                        </Pressable>
                    )}
                    <Text style={styles.hint}>Optional. Shown on the challenge’s card on the map, so people can see the spot.</Text>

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

    // FORM STEP 2: PICK LOCATION, NAME IT, AND SET THE RADIUS
    //   The pin never moves on screen. The user drags the map under it,
    //   and whatever is at the centre when they let go is the location.
    //   The slider below sets how far from the pin entries may be taken (drawn as a circle).
    //   With a fixedCoordinate the map is locked on that spot and zooms to fit the circle instead.
    //
    //   The nickname sits here rather than on step 1 because it names the spot the user is
    //   looking at. KeyboardAvoidingView lifts the panel clear of the keyboard; the map gives
    //   up the height, which is fine while they're typing rather than panning.
    function LocationStep() {
        return(
            <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ChallengeAreaMap
                    coordinate={coordinate}
                    radiusM={radiusM}
                    onCoordinateChange={fixedCoordinate ? undefined : setCoordinate}
                />

                {/* Nickname for the spot, then the radius slider */}
                <View style={styles.radiusPanel}>
                    <Text style={styles.label}>Name this spot</Text>
                    <TextInput
                        style={styles.input}
                        value={locationName}
                        onChangeText={setLocationName}
                        placeholder="e.g. The BU Beach"
                        placeholderTextColor={colors.inactive}
                        maxLength={MAX_LOCATION_NAME_LENGTH}
                        returnKeyType="done"
                    />
                    <Text style={styles.hint}>Optional. Shown instead of the coordinates, so people know the place by name.</Text>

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
            </KeyboardAvoidingView>
        )
    }

    // One category pill on the review step, stacked one per row
    function renderCategory(tag: ChallengeTagId) {
        return <ChallengeTags key={tag} tags={[tag]} />;
    }

    // FORM STEP 3: REVIEW EVERYTHING BEFORE SUBMITTING
    //   Title with an icon for the entry type, the map with a banner, the description, the key facts
    //   in two columns, then the dates (in cards) beside the categories.
    //   It's a ScrollView so small phones can scroll, but on most phones it fits without scrolling.
    function ReviewStep() {
        // 3a: the text shown in the review
        let entryText = 'Free';
        if (priceCents) {
            entryText = formatPrice(priceCents);
        }
        let entryTypeText = 'Photo';
        let titleIcon: 'camera-outline' | 'film-outline' = 'camera-outline';
        if (mediaType === 'video') {
            entryTypeText = 'Video';
            titleIcon = 'film-outline';
        }
        const mapBannerText = `${radiusLabel}: ${formatRadiusShort(radiusM)}`;   // e.g. "Photo radius: 300m"
        const spotName = locationName.trim();   // '' when the creator skipped the nickname

        return(
            <ScrollView style={styles.body} contentContainerStyle={styles.reviewContent}>
                {/* 3b: Title, with a camera icon for photo challenges or a film icon for video challenges */}
                <View style={styles.reviewTitleRow}>
                    <Text style={styles.reviewTitle}>{title.trim()}</Text>
                    <Ionicons
                        name={titleIcon}
                        size={40}
                        color={colors.active}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                    />
                </View>

                {/* 3b-ii: The nickname, under the title, where it reads as part of the challenge's identity */}
                {spotName !== '' && (
                    <View style={styles.reviewSpotRow}>
                        <Ionicons name="location" size={16} color={colors.active} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
                        <Text style={styles.reviewSpotName}>{spotName}</Text>
                    </View>
                )}

                {/* 3c: The map, with a banner along the bottom */}
                <View style={styles.reviewMapFrame}>
                    <ChallengeAreaMap coordinate={coordinate} radiusM={radiusM} showCoordinates={false} style={styles.reviewMapView} />
                    <View style={styles.reviewMapBanner}>
                        <Text style={styles.reviewMapBannerText}>{mapBannerText}</Text>
                    </View>
                </View>

                {/* 3d: Description, cut off after 4 lines until tapped */}
                <View style={styles.reviewSection}>
                    <Text style={styles.reviewLabel}>Description:</Text>
                    <ExpandableText text={description.trim()} />
                </View>

                {/* 3e: Key facts in two columns */}
                <View style={styles.reviewInfoRow}>
                    <View style={styles.reviewInfoLeft}>
                        <View style={styles.reviewSection}>
                            <Text style={styles.reviewLabel}>Challenge Center:</Text>
                            <Text style={styles.reviewText}>{coordinate.latitude.toFixed(6)}, {coordinate.longitude.toFixed(6)}</Text>
                        </View>
                        {/* Only if the creator picked a preview photo: a tiny thumbnail that opens it larger */}
                        {previewUri && (
                            <View style={styles.reviewPreviewRow}>
                                <Text style={styles.reviewLabel}>Preview Photo:</Text>
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="View preview photo larger"
                                    onPress={openPreview}
                                >
                                    <Image source={{uri: previewUri}} style={styles.reviewPreviewThumb} contentFit="cover" />
                                </Pressable>
                            </View>
                        )}
                    </View>
                    <View style={styles.reviewInfoRight}>
                        <View style={styles.reviewSection}>
                            <Text style={styles.reviewLabel}>Entry:</Text>
                            <Text style={styles.reviewText}>{entryText}</Text>
                        </View>
                        <View style={styles.reviewSection}>
                            <Text style={styles.reviewLabel}>Challenge Type:</Text>
                            <Text style={styles.reviewText}>{entryTypeText}</Text>
                        </View>
                    </View>
                </View>

                {/* 3f: Dates in cards on the left, categories stacked on the right */}
                <View style={styles.reviewBottomRow}>
                    <View style={styles.reviewPeriods}>
                        <View style={styles.reviewPeriodCard}>
                            <Text style={styles.reviewPeriodHeader}>ENTRY PERIOD</Text>
                            <Text style={styles.reviewPeriodDates} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                                {formatDate(startAt)} – {formatDate(endAt)}
                            </Text>
                        </View>
                        <View style={styles.reviewPeriodCard}>
                            <Text style={styles.reviewPeriodHeader}>VOTING PERIOD</Text>
                            <Text style={styles.reviewPeriodDates} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                                {formatDate(getVotingStartDate({end_at: endAt}))} – {formatDate(votingEndAt)}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.reviewCategoriesColumn}>
                        <Text style={styles.reviewLabel}>Categories:</Text>
                        <View style={styles.reviewCategories}>
                            {tags.map(renderCategory)}
                        </View>
                    </View>
                </View>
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

            {/* BODY: changes with the step.
                The steps are called as plain functions, not rendered as <DetailsStep />. They're defined
                inside this component, so every render creates them afresh; as components, React would
                see a new component type each time and rebuild the step, which would close the keyboard
                after every letter typed. Called as functions, their output is just part of this form. */}
            {step === 1 && DetailsStep()}
            {step === 2 && LocationStep()}
            {step === 3 && ReviewStep()}

            {/* FOOTER: back and next/submit (on the review step these read "Edit" and "Publish") */}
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
                        style={[styles.button, step === TOTAL_STEPS ? styles.buttonEdit : styles.buttonSecondary, isSubmitting && styles.buttonDisabled]}
                        onPress={goToPreviousStep}
                        disabled={isSubmitting}
                    >
                        <Text style={[styles.buttonText, step !== TOTAL_STEPS && styles.buttonTextSecondary]}>{step === TOTAL_STEPS ? 'Edit' : 'Back'}</Text>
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
                        {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Publish</Text>}
                    </Pressable>
                )}
            </View>

            {/* PREVIEW PHOTO, enlarged: opened from the thumbnail on the review step */}
            {previewUri && <PhotoLightbox uri={previewUri} visible={isPreviewOpen} onClose={closePreview} />}
        </SafeAreaView>
    )
}
