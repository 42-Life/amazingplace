// // // CREATE CHALLENGE FORM
// // // Three-step form for making a new challenge: details, then location (and radius), then a final review.
// // // Used by the Challenges tab, and by the map's long-press (which passes in the location already chosen,
// // // so step 2 only sets the radius).
// //
// // // KEY IMPORTS
// // import TextInput from '@/components/KeyboardTextInput';
// // // Hooks
// // import {useState} from 'react';
// // // React and Expo functions and components
// // import {ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View} from 'react-native';
// // import type {LatLng, Region} from 'react-native-maps';
// // import {Slider} from '@expo/ui/community/slider';
// // import {SafeAreaView} from 'react-native-safe-area-context';
// // import {Ionicons} from '@expo/vector-icons';
// // import {Image} from 'expo-image';
// // import * as ImagePicker from 'expo-image-picker';
// // // Internal imports
// // import {theme} from '@/constants/theme';
// // import {createChallengeStyles as styles} from '@/constants/styles';
// // import {createChallenge} from '@/lib/challenges';
// // import {getPreviewFile} from '@/utils/media';
// // import {MAX_PRICE_CENTS, MIN_PRICE_CENTS, formatPrice, parsePrice} from '@/utils/price';
// // import DateSelector from '@/components/explore/DateSelector';
// // import ChallengeAreaMap, {formatRadius} from '@/components/ChallengeAreaMap';
// // import MediaTypePicker from '@/components/MediaTypePicker';
// // import ChallengeTagPicker from '@/components/ChallengeTagPicker';
// // import {ChallengeTags} from '@/components/ChallengeTags';
// // import {DEFAULT_VOTING_DAYS, addDays, getChallengeDate, getVotingStartDate} from '@/utils/challenge-dates';
// // import type {ChallengeLocation, ChallengeTagId, MediaType} from '@/constants/types';
// //
// // // Where the map starts on step 2: BU College of Arts and Sciences
// // const START_REGION: Region = {
// //     latitude: 42.350294,
// //     longitude: -71.105765,
// //     latitudeDelta: 0.01,
// //     longitudeDelta: 0.01,
// // }
// //
// // // Radius slider: how far from the pin photos and videos may be taken, in meters
// // const MIN_RADIUS_M = 25;
// // const MAX_RADIUS_M = 1000;
// // const RADIUS_STEP_M = 25;
// // const DEFAULT_RADIUS_M = 100;
// //
// // // Shown as "Nov 20, 2026" (the date is read at midday so time zones can't shift it a day)
// // const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});
// //
// // const TOTAL_STEPS = 3;
// //
// //
// // // PROPS
// // // All optional, so the Challenges tab can keep rendering <CreateChallengeForm /> as before
// // type CreateChallengeFormProps = {
// //     fixedCoordinate?: LatLng,                           // location already chosen (map long-press); the user can't move it
// //     onCreated?: (created: ChallengeLocation) => void,   // called after a successful save; the form resets itself if absent
// //     onCancel?: () => void,                              // shows a Cancel button on step 1 when given
// // }
// //
// //
// // // MAIN FUNCTION
// // export default function CreateChallengeForm({fixedCoordinate, onCreated, onCancel}: CreateChallengeFormProps) {
// //     const {colors} = theme;
// //     const startCoordinate = fixedCoordinate ?? {latitude: START_REGION.latitude, longitude: START_REGION.longitude};
// //     const stepTitles = ['Details', fixedCoordinate ? 'Radius' : 'Location', 'Review'];
// //
// //     // Form state
// //     const [step, setStep] = useState(1);
// //     const [title, setTitle] = useState('');
// //     const [description, setDescription] = useState('');
// //     const [mediaType, setMediaType] = useState<MediaType>('photo');  // whether entries are photos or videos
// //     const [priceText, setPriceText] = useState('');                  // entry fee as typed, in dollars ('' = free)
// //     const [tags, setTags] = useState<ChallengeTagId[]>([]);          // 1 to 3 categories
// //     const [previewUri, setPreviewUri] = useState<string | null>(null);  // preview photo on the phone, uploaded on submit (null = none)
// //     const [coordinate, setCoordinate] = useState(startCoordinate);   // the spot under the pin
// //     const [radiusM, setRadiusM] = useState(DEFAULT_RADIUS_M);        // entries must be taken within this many meters of the pin
// //     const [startAt, setStartAt] = useState(getChallengeDate());      // first day of the challenge, YYYY-MM-DD (starts as today)
// //     const [endAt, setEndAt] = useState('');                         // last day of entries, YYYY-MM-DD ('' = not picked yet)
// //     const [votingEndAt, setVotingEndAt] = useState('');              // last day of voting, YYYY-MM-DD ('' = not picked yet)
// //     const [isSubmitting, setIsSubmitting] = useState(false);         // true while saving; blocks double submits
// //
// //     // ENTRY FEE
// //     //   Blank means free. Anything else has to be a real amount Stripe will accept,
// //     //   so a half-typed "0." can't become a challenge nobody can pay for.
// //     //   priceError is null while the field is fine, and the reason when it isn't.
// //     const priceCents = priceText.trim() === '' ? 0 : parsePrice(priceText);
// //     const priceError = priceCents === null ? 'Enter an amount like 5 or 5.50.'
// //         : priceCents > 0 && priceCents < MIN_PRICE_CENTS ? `A paid challenge must cost at least ${formatPrice(MIN_PRICE_CENTS)}.`
// //         : priceCents > MAX_PRICE_CENTS ? `A challenge can't cost more than ${formatPrice(MAX_PRICE_CENTS)}.`
// //         : null;
// //
// //     // Step 1 is only done once both fields have text, a category is picked, all three dates are picked, and the fee is usable
// //     const isDetailsValid = title.trim().length > 0 && description.trim().length > 0 && tags.length > 0
// //         && startAt !== '' && endAt !== '' && votingEndAt !== '' && priceError === null;
// //
// //     // Changing the start date clears end dates that would now come before it
// //     const changeStartAt = (value: string) => {
// //         setStartAt(value);
// //         if (endAt && value && endAt < value) {
// //             setEndAt('');
// //             setVotingEndAt('');
// //         }
// //     }
// //
// //     // Picking when entries close also picks when voting ends (DEFAULT_VOTING_DAYS later),
// //     //   unless the user already chose a voting end date that still comes after it
// //     const changeEndAt = (value: string) => {
// //         setEndAt(value);
// //         if (value && (!votingEndAt || votingEndAt <= value)) setVotingEndAt(addDays(value, DEFAULT_VOTING_DAYS));
// //     }
// //     const canGoNext = step === 1 ? isDetailsValid : true;
// //
// //     // Wording that changes with the entry type
// //     const captureVerb = mediaType === 'video' ? 'film' : 'photograph';       // "What should people film?"
// //     const radiusLabel = `${mediaType === 'video' ? 'Video' : 'Photo'} radius`;
// //
// //     // Reset the form back to a blank step 1
// //     const resetForm = () => {
// //         setStep(1);
// //         setTitle('');
// //         setDescription('');
// //         setMediaType('photo');
// //         setPriceText('');
// //         setTags([]);
// //         setPreviewUri(null);
// //         setCoordinate(startCoordinate);
// //         setRadiusM(DEFAULT_RADIUS_M);
// //         setStartAt(getChallengeDate());
// //         setEndAt('');
// //         setVotingEndAt('');
// //     }
// //
// //     // Back to a blank form, unless the caller wants to take over
// //     const finish = (created: ChallengeLocation) => {
// //         if (onCreated) onCreated(created);
// //         else resetForm();
// //     }
// //
// //     // KEY HANDLER: PICK A PREVIEW PHOTO
// //     //   Opens the phone's photo library. No permission request: the system picker hands back
// //     //   only the photo chosen, so neither iOS nor Android asks for library access first.
// //     //   allowsEditing is what makes this safe to store: the editor returns a JPEG, so an
// //     //   iPhone's HEIC originals never reach a bucket that doesn't accept them.
// //     const pickPreview = async () => {
// //         try {
// //             const result = await ImagePicker.launchImageLibraryAsync({
// //                 mediaTypes: ['images'],
// //                 allowsEditing: true,
// //                 aspect: [4, 3],     // the shape of the card the photo ends up in
// //                 quality: 0.8,       // smaller files, no visible difference on a card
// //             });
// //             if (result.canceled) return;
// //
// //             // Refuse anything storage would reject, while the user can still pick another
// //             const picked = result.assets[0];
// //             if (!getPreviewFile(picked.uri)) {
// //                 Alert.alert('Unsupported photo', 'A preview photo must be a JPEG, PNG or WebP image.');
// //                 return;
// //             }
// //             setPreviewUri(picked.uri);
// //         } catch (err: any) {
// //             Alert.alert('Could not open your photos', err?.message ?? 'Something went wrong. Please try again.');
// //         }
// //     }
// //
// //     // KEY HANDLER: SUBMIT
// //     const submit = async () => {
// //         if (isSubmitting) return;
// //         setIsSubmitting(true);
// //         try {
// //             // STEP 1: Save the challenge, uploading the preview photo if one was picked
// //             //   priceCents is null only while the field is mid-edit, which isDetailsValid blocks
// //             const created = await createChallenge(
// //                 {title, description, ...coordinate, radius_m: radiusM, start_at: startAt, end_at: endAt, voting_end_at: votingEndAt, media_type: mediaType, price_cents: priceCents ?? 0, tags},
// //                 previewUri,
// //             );
// //
// //             // STEP 2: Confirm success
// //             Alert.alert('Challenge created', `"${created.title}" is now live on the map.`);
// //             finish(created);
// //         } catch (err: any) {
// //             Alert.alert('Could not create challenge', err?.message ?? 'Something went wrong. Please try again.');
// //         } finally {
// //             setIsSubmitting(false);
// //         }
// //     }
// //
// //     // STEP 1: NAME AND DESCRIPTION
// //     function DetailsStep() {
// //         return(
// //             <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
// //                 <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
// //                     <Text style={styles.label}>Name</Text>
// //                     <TextInput
// //                         style={styles.input}
// //                         value={title}
// //                         onChangeText={setTitle}
// //                         placeholder="e.g. Best photo of the Charles River"
// //                         placeholderTextColor={colors.inactive}
// //                         maxLength={80}
// //                     />
// //
// //                     <Text style={styles.label}>Entries</Text>
// //                     <MediaTypePicker value={mediaType} onChange={setMediaType} />
// //                     <Text style={styles.hint}>
// //                         {mediaType === 'video'
// //                             ? 'Record a video (up to 30 seconds) to enter.'
// //                             : 'Upload a photo to enter.'} This can’t be changed later.
// //                     </Text>
// //
// //                     <Text style={styles.label}>Description</Text>
// //                     <TextInput
// //                         style={[styles.input, styles.inputMultiline]}
// //                         value={description}
// //                         onChangeText={setDescription}
// //                         placeholder={`What should participants ${captureVerb}?`}
// //                         placeholderTextColor={colors.inactive}
// //                         multiline
// //                         maxLength={500}
// //                     />
// //                     <Text style={styles.hint}>{description.length}/500</Text>
// //
// //                     <Text style={styles.label}>Categories</Text>
// //                     <ChallengeTagPicker value={tags} onChange={setTags} />
// //
// //                     <Text style={styles.label}>Preview photo</Text>
// //                     {previewUri ? (
// //                         <>
// //                             <Image
// //                                 source={{uri: previewUri}}
// //                                 style={styles.previewImage}
// //                                 contentFit="cover"
// //                                 accessibilityLabel="Chosen preview photo"
// //                             />
// //                             <View style={styles.previewActions}>
// //                                 <Pressable accessibilityRole="button" style={styles.previewAction} onPress={pickPreview}>
// //                                     <Text style={styles.previewActionText}>Change photo</Text>
// //                                 </Pressable>
// //                                 <Pressable accessibilityRole="button" style={styles.previewAction} onPress={() => setPreviewUri(null)}>
// //                                     <Text style={[styles.previewActionText, styles.previewActionRemove]}>Remove</Text>
// //                                 </Pressable>
// //                             </View>
// //                         </>
// //                     ) : (
// //                         <Pressable accessibilityRole="button" accessibilityLabel="Add a preview photo" style={styles.previewPicker} onPress={pickPreview}>
// //                             <Ionicons name="image-outline" size={22} color={colors.inactive} />
// //                             <Text style={styles.previewPickerText}>Add a photo</Text>
// //                         </Pressable>
// //                     )}
// //                     <Text style={styles.hint}>Optional. Shown on the challenge’s card on the map, so people can see the spot.</Text>
// //
// //                     <Text style={styles.label}>Entry fee</Text>
// //                     <TextInput
// //                         style={styles.input}
// //                         value={priceText}
// //                         onChangeText={setPriceText}
// //                         placeholder="Free"
// //                         placeholderTextColor={colors.inactive}
// //                         keyboardType="decimal-pad"
// //                         maxLength={9}
// //                     />
// //                     <Text style={[styles.hint, priceError ? styles.errorHint : null]}>
// //                         {priceError ?? (priceCents
// //                             ? `People pay ${formatPrice(priceCents)} once to enter. This can’t be changed later.`
// //                             : 'Leave this blank to let anyone enter for free.')}
// //                     </Text>
// //
// //                     <Text style={styles.label}>Start date</Text>
// //                     <DateSelector
// //                         label="Start date"
// //                         value={startAt}
// //                         onChange={changeStartAt}
// //                         minimumDate={getChallengeDate()}
// //                     />
// //
// //                     <Text style={styles.label}>Entries close</Text>
// //                     <DateSelector
// //                         label="Entries close"
// //                         value={endAt}
// //                         onChange={changeEndAt}
// //                         minimumDate={startAt || getChallengeDate()}   // can't end before it starts
// //                     />
// //                     <Text style={styles.hint}>People can enter from the start of the first day through the end of this one.</Text>
// //
// //                     <Text style={styles.label}>Voting ends</Text>
// //                     <DateSelector
// //                         label="Voting ends"
// //                         value={votingEndAt}
// //                         onChange={setVotingEndAt}
// //                         minimumDate={endAt ? getVotingStartDate({end_at: endAt}) : startAt || getChallengeDate()}   // voting starts the day after entries close
// //                     />
// //                     <Text style={styles.hint}>
// //                         {endAt
// //                             ? `Voting opens ${formatDate(getVotingStartDate({end_at: endAt}))}, the day after entries close, and runs through the end of this day.`
// //                             : 'Voting opens the day after entries close.'}
// //                     </Text>
// //                 </ScrollView>
// //             </KeyboardAvoidingView>
// //         )
// //     }
// //
// //     // STEP 2: PICK LOCATION AND RADIUS
// //     //   The pin never moves on screen. The user drags the map under it,
// //     //   and whatever is at the centre when they let go is the location.
// //     //   The slider below sets how far from the pin entries may be taken (drawn as a circle).
// //     //   With a fixedCoordinate the map is locked on that spot and zooms to fit the circle instead.
// //     function LocationStep() {
// //         return(
// //             <View style={styles.body}>
// //             <ChallengeAreaMap
// //                 coordinate={coordinate}
// //                 radiusM={radiusM}
// //                 onCoordinateChange={fixedCoordinate ? undefined : setCoordinate}
// //             />
// //
// //             {/* Radius slider */}
// //             <View style={styles.radiusPanel}>
// //                 <Text style={styles.label}>{radiusLabel}: {formatRadius(radiusM)}</Text>
// //                 <Slider
// //                     value={radiusM}
// //                     minimumValue={MIN_RADIUS_M}
// //                     maximumValue={MAX_RADIUS_M}
// //                     step={RADIUS_STEP_M}
// //                     onValueChange={(value) => setRadiusM(Math.round(value / RADIUS_STEP_M) * RADIUS_STEP_M)}
// //                     minimumTrackTintColor={colors.active}
// //                     accessibilityLabel={radiusLabel}
// //                 />
// //                 <Text style={styles.hint}>{mediaType === 'video' ? 'Videos' : 'Photos'} must be taken within this distance of the pin.</Text>
// //             </View>
// //             </View>
// //         )
// //     }
// //
// //     // STEP 3: REVIEW EVERYTHING BEFORE SUBMITTING
// //     function ReviewStep() {
// //         return(
// //             <ScrollView style={styles.body} contentContainerStyle={styles.formContent}>
// //                 <Text style={styles.label}>Name</Text>
// //                 <Text style={styles.reviewValue}>{title.trim()}</Text>
// //
// //                 <Text style={styles.label}>Entries</Text>
// //                 <Text style={styles.reviewValue}>{mediaType === 'video' ? 'Videos (up to 30 seconds)' : 'Photos'}</Text>
// //
// //                 <Text style={styles.label}>Description</Text>
// //                 <Text style={styles.reviewValue}>{description.trim()}</Text>
// //
// //                 <Text style={styles.label}>Categories</Text>
// //                 <ChallengeTags tags={tags} />
// //
// //                 <Text style={styles.label}>Preview photo</Text>
// //                 {previewUri
// //                     ? <Image source={{uri: previewUri}} style={styles.previewImage} contentFit="cover" accessibilityLabel="Chosen preview photo" />
// //                     : <Text style={styles.reviewValue}>None</Text>}
// //
// //                 <Text style={styles.label}>Entry fee</Text>
// //                 <Text style={styles.reviewValue}>{priceCents ? formatPrice(priceCents) : 'Free'}</Text>
// //
// //                 <Text style={styles.label}>Latitude</Text>
// //                 <Text style={styles.reviewValue}>{coordinate.latitude.toFixed(6)}</Text>
// //
// //                 <Text style={styles.label}>Longitude</Text>
// //                 <Text style={styles.reviewValue}>{coordinate.longitude.toFixed(6)}</Text>
// //
// //                 <Text style={styles.label}>Starts</Text>
// //                 <Text style={styles.reviewValue}>{formatDate(startAt)}</Text>
// //
// //                 <Text style={styles.label}>Entries close</Text>
// //                 <Text style={styles.reviewValue}>{formatDate(endAt)}</Text>
// //
// //                 <Text style={styles.label}>Voting</Text>
// //                 <Text style={styles.reviewValue}>{formatDate(getVotingStartDate({end_at: endAt}))} – {formatDate(votingEndAt)}</Text>
// //
// //                 <Text style={styles.label}>{radiusLabel}</Text>
// //                 <Text style={styles.reviewValue}>{formatRadius(radiusM)}</Text>
// //
// //                 <Text style={styles.label}>Location</Text>
// //                 <ChallengeAreaMap coordinate={coordinate} radiusM={radiusM} showCoordinates={false} style={styles.reviewMap} />
// //             </ScrollView>
// //         )
// //     }
// //
// //     return(
// //         <SafeAreaView style={styles.safe} edges={['top']}>
// //             {/* HEADER: title, which step we're on, and a progress bar */}
// //             <View style={styles.header}>
// //                 <Text style={styles.title}>New Challenge</Text>
// //                 <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}: {stepTitles[step - 1]}</Text>
// //                 <View style={styles.progressTrack}>
// //                     {stepTitles.map((_, i) => (
// //                         <View key={i} style={[styles.progressSegment, i < step && styles.progressSegmentDone]} />
// //                     ))}
// //                 </View>
// //             </View>
// //
// //             {/* BODY: changes with the step */}
// //             {step === 1 && DetailsStep()}
// //             {step === 2 && LocationStep()}
// //             {step === 3 && ReviewStep()}
// //
// //             {/* FOOTER: back and next/submit */}
// //             <View style={styles.footer}>
// //                 {step === 1 && onCancel && (
// //                     <Pressable
// //                         style={[styles.button, styles.buttonSecondary]}
// //                         onPress={onCancel}
// //                     >
// //                         <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Cancel</Text>
// //                     </Pressable>
// //                 )}
// //                 {step > 1 && (
// //                     <Pressable
// //                         style={[styles.button, styles.buttonSecondary, isSubmitting && styles.buttonDisabled]}
// //                         onPress={() => setStep(step - 1)}
// //                         disabled={isSubmitting}
// //                     >
// //                         <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Back</Text>
// //                     </Pressable>
// //                 )}
// //                 {step < TOTAL_STEPS ? (
// //                     <Pressable
// //                         style={[styles.button, !canGoNext && styles.buttonDisabled]}
// //                         onPress={() => setStep(step + 1)}
// //                         disabled={!canGoNext}
// //                     >
// //                         <Text style={styles.buttonText}>Next</Text>
// //                     </Pressable>
// //                 ) : (
// //                     <Pressable
// //                         style={[styles.button, isSubmitting && styles.buttonDisabled]}
// //                         onPress={submit}
// //                         disabled={isSubmitting}
// //                     >
// //                         {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Create challenge</Text>}
// //                     </Pressable>
// //                 )}
// //             </View>
// //         </SafeAreaView>
// //     )
// // }
// // CREATE CHALLENGE FORM
// // Three-step form for making a new challenge: details, then location (and radius), then a final review.
// // Used by the Challenges tab, and by the map's long-press (which passes in the location already chosen,
// // so step 2 only sets the radius).
//
// // KEY IMPORTS
// import TextInput from '@/components/KeyboardTextInput';
// // Hooks
// import {useState} from 'react';
// // React and Expo functions and components
// import {ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View} from 'react-native';
// import type {LatLng, Region} from 'react-native-maps';
// import {Slider} from '@expo/ui/community/slider';
// import {SafeAreaView} from 'react-native-safe-area-context';
// import {Ionicons} from '@expo/vector-icons';
// import {Image} from 'expo-image';
// import * as ImagePicker from 'expo-image-picker';
// // Internal imports
// import {theme} from '@/constants/theme';
// import {createChallengeStyles as styles} from '@/constants/styles';
// import {createChallenge} from '@/lib/challenges';
// import {getPreviewFile} from '@/utils/media';
// import {MAX_PRICE_CENTS, MIN_PRICE_CENTS, formatPrice, parsePrice} from '@/utils/price';
// import DateSelector from '@/components/explore/DateSelector';
// import ChallengeAreaMap, {formatRadius} from '@/components/ChallengeAreaMap';
// import MediaTypePicker from '@/components/MediaTypePicker';
// import ChallengeTagPicker from '@/components/ChallengeTagPicker';
// import ExpandableText from '@/components/ExpandableText';
// import {ChallengeTags} from '@/components/ChallengeTags';
// import {DEFAULT_VOTING_DAYS, addDays, getChallengeDate, getVotingStartDate} from '@/utils/challenge-dates';
// import type {ChallengeLocation, ChallengeTagId, MediaType} from '@/constants/types';
//
// // Where the map starts on step 2: BU College of Arts and Sciences
// const START_REGION: Region = {
//     latitude: 42.350294,
//     longitude: -71.105765,
//     latitudeDelta: 0.01,
//     longitudeDelta: 0.01,
// }
//
// // Radius slider: how far from the pin photos and videos may be taken, in meters
// const MIN_RADIUS_M = 25;
// const MAX_RADIUS_M = 1000;
// const RADIUS_STEP_M = 25;
// const DEFAULT_RADIUS_M = 100;
//
// // Shown as "Nov 20, 2026" (the date is read at midday so time zones can't shift it a day)
// const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});
//
// // Shown as "350m", or "1km" once the radius reaches 1000 meters (used on the review step)
// const formatRadiusShort = (meters: number) => meters >= 1000 ? `${meters / 1000}km` : `${meters}m`;
//
// const TOTAL_STEPS = 3;
//
//
// // PROPS
// // All optional, so the Challenges tab can keep rendering <CreateChallengeForm /> as before
// type CreateChallengeFormProps = {
//     fixedCoordinate?: LatLng,                           // location already chosen (map long-press); the user can't move it
//     onCreated?: (created: ChallengeLocation) => void,   // called after a successful save; the form resets itself if absent
//     onCancel?: () => void,                              // shows a Cancel button on step 1 when given
// }
//
//
// // MAIN FUNCTION
// export default function CreateChallengeForm({fixedCoordinate, onCreated, onCancel}: CreateChallengeFormProps) {
//     const {colors} = theme;
//     const startCoordinate = fixedCoordinate ?? {latitude: START_REGION.latitude, longitude: START_REGION.longitude};
//     const stepTitles = ['Details', fixedCoordinate ? 'Radius' : 'Location', 'Review'];
//
//     // Form state
//     const [step, setStep] = useState(1);
//     const [title, setTitle] = useState('');
//     const [description, setDescription] = useState('');
//     const [mediaType, setMediaType] = useState<MediaType>('photo');  // whether entries are photos or videos
//     const [priceText, setPriceText] = useState('');                  // entry fee as typed, in dollars ('' = free)
//     const [tags, setTags] = useState<ChallengeTagId[]>([]);          // 1 to 3 categories
//     const [previewUri, setPreviewUri] = useState<string | null>(null);  // preview photo on the phone, uploaded on submit (null = none)
//     const [coordinate, setCoordinate] = useState(startCoordinate);   // the spot under the pin
//     const [radiusM, setRadiusM] = useState(DEFAULT_RADIUS_M);        // entries must be taken within this many meters of the pin
//     const [startAt, setStartAt] = useState(getChallengeDate());      // first day of the challenge, YYYY-MM-DD (starts as today)
//     const [endAt, setEndAt] = useState('');                         // last day of entries, YYYY-MM-DD ('' = not picked yet)
//     const [votingEndAt, setVotingEndAt] = useState('');              // last day of voting, YYYY-MM-DD ('' = not picked yet)
//     const [isSubmitting, setIsSubmitting] = useState(false);         // true while saving; blocks double submits
//
//     // ENTRY FEE
//     //   Blank means free. Anything else has to be a real amount Stripe will accept,
//     //   so a half-typed "0." can't become a challenge nobody can pay for.
//     //   priceError is null while the field is fine, and the reason when it isn't.
//     const priceCents = priceText.trim() === '' ? 0 : parsePrice(priceText);
//     const priceError = priceCents === null ? 'Enter an amount like 5 or 5.50.'
//         : priceCents > 0 && priceCents < MIN_PRICE_CENTS ? `A paid challenge must cost at least ${formatPrice(MIN_PRICE_CENTS)}.`
//             : priceCents > MAX_PRICE_CENTS ? `A challenge can't cost more than ${formatPrice(MAX_PRICE_CENTS)}.`
//                 : null;
//
//     // Step 1 is only done once both fields have text, a category is picked, all three dates are picked, and the fee is usable
//     const isDetailsValid = title.trim().length > 0 && description.trim().length > 0 && tags.length > 0
//         && startAt !== '' && endAt !== '' && votingEndAt !== '' && priceError === null;
//
//     // Changing the start date clears end dates that would now come before it
//     const changeStartAt = (value: string) => {
//         setStartAt(value);
//         if (endAt && value && endAt < value) {
//             setEndAt('');
//             setVotingEndAt('');
//         }
//     }
//
//     // Picking when entries close also picks when voting ends (DEFAULT_VOTING_DAYS later),
//     //   unless the user already chose a voting end date that still comes after it
//     const changeEndAt = (value: string) => {
//         setEndAt(value);
//         if (value && (!votingEndAt || votingEndAt <= value)) setVotingEndAt(addDays(value, DEFAULT_VOTING_DAYS));
//     }
//     const canGoNext = step === 1 ? isDetailsValid : true;
//
//     // Wording that changes with the entry type
//     const captureVerb = mediaType === 'video' ? 'film' : 'photograph';       // "What should people film?"
//     const radiusLabel = `${mediaType === 'video' ? 'Video' : 'Photo'} radius`;
//
//     // Reset the form back to a blank step 1
//     const resetForm = () => {
//         setStep(1);
//         setTitle('');
//         setDescription('');
//         setMediaType('photo');
//         setPriceText('');
//         setTags([]);
//         setPreviewUri(null);
//         setCoordinate(startCoordinate);
//         setRadiusM(DEFAULT_RADIUS_M);
//         setStartAt(getChallengeDate());
//         setEndAt('');
//         setVotingEndAt('');
//     }
//
//     // Back to a blank form, unless the caller wants to take over
//     const finish = (created: ChallengeLocation) => {
//         if (onCreated) onCreated(created);
//         else resetForm();
//     }
//
//     // KEY HANDLER: PICK A PREVIEW PHOTO
//     //   Opens the phone's photo library. No permission request: the system picker hands back
//     //   only the photo chosen, so neither iOS nor Android asks for library access first.
//     //   allowsEditing is what makes this safe to store: the editor returns a JPEG, so an
//     //   iPhone's HEIC originals never reach a bucket that doesn't accept them.
//     const pickPreview = async () => {
//         try {
//             const result = await ImagePicker.launchImageLibraryAsync({
//                 mediaTypes: ['images'],
//                 allowsEditing: true,
//                 aspect: [4, 3],     // the shape of the card the photo ends up in
//                 quality: 0.8,       // smaller files, no visible difference on a card
//             });
//             if (result.canceled) return;
//
//             // Refuse anything storage would reject, while the user can still pick another
//             const picked = result.assets[0];
//             if (!getPreviewFile(picked.uri)) {
//                 Alert.alert('Unsupported photo', 'A preview photo must be a JPEG, PNG or WebP image.');
//                 return;
//             }
//             setPreviewUri(picked.uri);
//         } catch (err: any) {
//             Alert.alert('Could not open your photos', err?.message ?? 'Something went wrong. Please try again.');
//         }
//     }
//
//     // KEY HANDLER: SUBMIT
//     const submit = async () => {
//         if (isSubmitting) return;
//         setIsSubmitting(true);
//         try {
//             // STEP 1: Save the challenge, uploading the preview photo if one was picked
//             //   priceCents is null only while the field is mid-edit, which isDetailsValid blocks
//             const created = await createChallenge(
//                 {title, description, ...coordinate, radius_m: radiusM, start_at: startAt, end_at: endAt, voting_end_at: votingEndAt, media_type: mediaType, price_cents: priceCents ?? 0, tags},
//                 previewUri,
//             );
//
//             // STEP 2: Confirm success
//             Alert.alert('Challenge created', `"${created.title}" is now live on the map.`);
//             finish(created);
//         } catch (err: any) {
//             Alert.alert('Could not create challenge', err?.message ?? 'Something went wrong. Please try again.');
//         } finally {
//             setIsSubmitting(false);
//         }
//     }
//
//     // STEP 1: NAME AND DESCRIPTION
//     function DetailsStep() {
//         return(
//             <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
//                 <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
//                     <Text style={styles.label}>Name</Text>
//                     <TextInput
//                         style={styles.input}
//                         value={title}
//                         onChangeText={setTitle}
//                         placeholder="e.g. Best photo of the Charles River"
//                         placeholderTextColor={colors.inactive}
//                         maxLength={80}
//                     />
//
//                     <Text style={styles.label}>Entries</Text>
//                     <MediaTypePicker value={mediaType} onChange={setMediaType} />
//                     <Text style={styles.hint}>
//                         {mediaType === 'video'
//                             ? 'Record a video (up to 30 seconds) to enter.'
//                             : 'Upload a photo to enter.'} This can’t be changed later.
//                     </Text>
//
//                     <Text style={styles.label}>Description</Text>
//                     <TextInput
//                         style={[styles.input, styles.inputMultiline]}
//                         value={description}
//                         onChangeText={setDescription}
//                         placeholder={`What should participants ${captureVerb}?`}
//                         placeholderTextColor={colors.inactive}
//                         multiline
//                         maxLength={500}
//                     />
//                     <Text style={styles.hint}>{description.length}/500</Text>
//
//                     <Text style={styles.label}>Categories</Text>
//                     <ChallengeTagPicker value={tags} onChange={setTags} />
//
//                     <Text style={styles.label}>Preview photo</Text>
//                     {previewUri ? (
//                         <>
//                             <Image
//                                 source={{uri: previewUri}}
//                                 style={styles.previewImage}
//                                 contentFit="cover"
//                                 accessibilityLabel="Chosen preview photo"
//                             />
//                             <View style={styles.previewActions}>
//                                 <Pressable accessibilityRole="button" style={styles.previewAction} onPress={pickPreview}>
//                                     <Text style={styles.previewActionText}>Change photo</Text>
//                                 </Pressable>
//                                 <Pressable accessibilityRole="button" style={styles.previewAction} onPress={() => setPreviewUri(null)}>
//                                     <Text style={[styles.previewActionText, styles.previewActionRemove]}>Remove</Text>
//                                 </Pressable>
//                             </View>
//                         </>
//                     ) : (
//                         <Pressable accessibilityRole="button" accessibilityLabel="Add a preview photo" style={styles.previewPicker} onPress={pickPreview}>
//                             <Ionicons name="image-outline" size={22} color={colors.inactive} />
//                             <Text style={styles.previewPickerText}>Add a photo</Text>
//                         </Pressable>
//                     )}
//                     <Text style={styles.hint}>Optional. Shown on the challenge’s card on the map, so people can see the spot.</Text>
//
//                     <Text style={styles.label}>Entry fee</Text>
//                     <TextInput
//                         style={styles.input}
//                         value={priceText}
//                         onChangeText={setPriceText}
//                         placeholder="Free"
//                         placeholderTextColor={colors.inactive}
//                         keyboardType="decimal-pad"
//                         maxLength={9}
//                     />
//                     <Text style={[styles.hint, priceError ? styles.errorHint : null]}>
//                         {priceError ?? (priceCents
//                             ? `People pay ${formatPrice(priceCents)} once to enter. This can’t be changed later.`
//                             : 'Leave this blank to let anyone enter for free.')}
//                     </Text>
//
//                     <Text style={styles.label}>Start date</Text>
//                     <DateSelector
//                         label="Start date"
//                         value={startAt}
//                         onChange={changeStartAt}
//                         minimumDate={getChallengeDate()}
//                     />
//
//                     <Text style={styles.label}>Entries close</Text>
//                     <DateSelector
//                         label="Entries close"
//                         value={endAt}
//                         onChange={changeEndAt}
//                         minimumDate={startAt || getChallengeDate()}   // can't end before it starts
//                     />
//                     <Text style={styles.hint}>People can enter from the start of the first day through the end of this one.</Text>
//
//                     <Text style={styles.label}>Voting ends</Text>
//                     <DateSelector
//                         label="Voting ends"
//                         value={votingEndAt}
//                         onChange={setVotingEndAt}
//                         minimumDate={endAt ? getVotingStartDate({end_at: endAt}) : startAt || getChallengeDate()}   // voting starts the day after entries close
//                     />
//                     <Text style={styles.hint}>
//                         {endAt
//                             ? `Voting opens ${formatDate(getVotingStartDate({end_at: endAt}))}, the day after entries close, and runs through the end of this day.`
//                             : 'Voting opens the day after entries close.'}
//                     </Text>
//                 </ScrollView>
//             </KeyboardAvoidingView>
//         )
//     }
//
//     // STEP 2: PICK LOCATION AND RADIUS
//     //   The pin never moves on screen. The user drags the map under it,
//     //   and whatever is at the centre when they let go is the location.
//     //   The slider below sets how far from the pin entries may be taken (drawn as a circle).
//     //   With a fixedCoordinate the map is locked on that spot and zooms to fit the circle instead.
//     function LocationStep() {
//         return(
//             <View style={styles.body}>
//                 <ChallengeAreaMap
//                     coordinate={coordinate}
//                     radiusM={radiusM}
//                     onCoordinateChange={fixedCoordinate ? undefined : setCoordinate}
//                 />
//
//                 {/* Radius slider */}
//                 <View style={styles.radiusPanel}>
//                     <Text style={styles.label}>{radiusLabel}: {formatRadius(radiusM)}</Text>
//                     <Slider
//                         value={radiusM}
//                         minimumValue={MIN_RADIUS_M}
//                         maximumValue={MAX_RADIUS_M}
//                         step={RADIUS_STEP_M}
//                         onValueChange={(value) => setRadiusM(Math.round(value / RADIUS_STEP_M) * RADIUS_STEP_M)}
//                         minimumTrackTintColor={colors.active}
//                         accessibilityLabel={radiusLabel}
//                     />
//                     <Text style={styles.hint}>{mediaType === 'video' ? 'Videos' : 'Photos'} must be taken within this distance of the pin.</Text>
//                 </View>
//             </View>
//         )
//     }
//
//     // STEP 3: REVIEW EVERYTHING BEFORE SUBMITTING
//     //   Laid out like a challenge page: title with an icon for the entry type, the map,
//     //   the dates beside the key facts, then the description and categories.
//     function ReviewStep() {
//         // 3a: the key facts shown as pills on the right
//         const feeText = priceCents ? `${formatPrice(priceCents)} Entry` : 'Free';
//         const entryTypeText = mediaType === 'video' ? 'Video Challenge' : 'Photo Challenge';
//         const radiusText = `${formatRadiusShort(radiusM)} radius`;
//
//         return(
//             <ScrollView style={styles.body} contentContainerStyle={styles.formContent}>
//                 {/* 3b: Title, with a camera icon for photo challenges or a film icon for video challenges */}
//                 <View style={styles.reviewTitleRow}>
//                     <Text style={styles.reviewTitle}>{title.trim()}</Text>
//                     <Ionicons
//                         name={mediaType === 'video' ? 'film-outline' : 'camera-outline'}
//                         size={40}
//                         color={colors.active}
//                         accessibilityElementsHidden
//                         importantForAccessibility="no-hide-descendants"
//                     />
//                 </View>
//
//                 {/* 3c: Where the challenge is, with its coordinates in the corner */}
//                 <View>
//                     <ChallengeAreaMap coordinate={coordinate} radiusM={radiusM} showCoordinates={false} style={styles.reviewMap} />
//                     <View style={styles.reviewCoordinateBadge}>
//                         <Text style={styles.reviewCoordinateText}>{coordinate.latitude.toFixed(6)}, {coordinate.longitude.toFixed(6)}</Text>
//                     </View>
//                 </View>
//
//                 {/* 3d: The preview photo, only if the creator picked one */}
//                 {previewUri && (
//                     <Image source={{uri: previewUri}} style={styles.previewImage} contentFit="cover" accessibilityLabel="Chosen preview photo" />
//                 )}
//
//                 {/* 3e: Dates on the left, key facts on the right */}
//                 <View style={styles.reviewDetailsRow}>
//                     <View style={styles.reviewPeriods}>
//                         <View>
//                             <Text style={styles.reviewLabel}>Entry Period:</Text>
//                             <Text style={styles.reviewPeriodValue}>{formatDate(startAt)} → {formatDate(endAt)}</Text>
//                         </View>
//                         <View>
//                             <Text style={styles.reviewLabel}>Voting Period:</Text>
//                             <Text style={styles.reviewPeriodValue}>{formatDate(getVotingStartDate({end_at: endAt}))} → {formatDate(votingEndAt)}</Text>
//                         </View>
//                     </View>
//                     <View style={styles.reviewPills}>
//                         <View style={styles.reviewPill}><Text style={styles.reviewPillText}>{feeText}</Text></View>
//                         <View style={styles.reviewPill}><Text style={styles.reviewPillText}>{entryTypeText}</Text></View>
//                         <View style={styles.reviewPill}><Text style={styles.reviewPillText}>{radiusText}</Text></View>
//                     </View>
//                 </View>
//
//                 {/* 3f: Description, cut off after 4 lines until tapped */}
//                 <View>
//                     <Text style={styles.reviewLabel}>Description:</Text>
//                     <ExpandableText text={description.trim()} />
//                 </View>
//
//                 {/* 3g: Categories */}
//                 <ChallengeTags tags={tags} />
//             </ScrollView>
//         )
//     }
//
//     return(
//         <SafeAreaView style={styles.safe} edges={['top']}>
//             {/* HEADER: title, which step we're on, and a progress bar */}
//             <View style={styles.header}>
//                 <Text style={styles.title}>New Challenge</Text>
//                 <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}: {stepTitles[step - 1]}</Text>
//                 <View style={styles.progressTrack}>
//                     {stepTitles.map((_, i) => (
//                         <View key={i} style={[styles.progressSegment, i < step && styles.progressSegmentDone]} />
//                     ))}
//                 </View>
//             </View>
//
//             {/* BODY: changes with the step */}
//             {step === 1 && DetailsStep()}
//             {step === 2 && LocationStep()}
//             {step === 3 && ReviewStep()}
//
//             {/* FOOTER: back and next/submit (on the review step these read "Edit" and "Publish") */}
//             <View style={styles.footer}>
//                 {step === 1 && onCancel && (
//                     <Pressable
//                         style={[styles.button, styles.buttonSecondary]}
//                         onPress={onCancel}
//                     >
//                         <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Cancel</Text>
//                     </Pressable>
//                 )}
//                 {step > 1 && (
//                     <Pressable
//                         style={[styles.button, styles.buttonSecondary, isSubmitting && styles.buttonDisabled]}
//                         onPress={() => setStep(step - 1)}
//                         disabled={isSubmitting}
//                     >
//                         <Text style={[styles.buttonText, styles.buttonTextSecondary]}>{step === TOTAL_STEPS ? 'Edit' : 'Back'}</Text>
//                     </Pressable>
//                 )}
//                 {step < TOTAL_STEPS ? (
//                     <Pressable
//                         style={[styles.button, !canGoNext && styles.buttonDisabled]}
//                         onPress={() => setStep(step + 1)}
//                         disabled={!canGoNext}
//                     >
//                         <Text style={styles.buttonText}>Next</Text>
//                     </Pressable>
//                 ) : (
//                     <Pressable
//                         style={[styles.button, isSubmitting && styles.buttonDisabled]}
//                         onPress={submit}
//                         disabled={isSubmitting}
//                     >
//                         {isSubmitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Publish</Text>}
//                     </Pressable>
//                 )}
//             </View>
//         </SafeAreaView>
//     )
// }
// CREATE CHALLENGE FORM
// Three-step form for making a new challenge: details, then location (and radius), then a final review.
// Used by the Challenges tab, and by the map's long-press (which passes in the location already chosen,
// so step 2 only sets the radius).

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
const formatDate = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});

// Shown as "350m", or "1km" once the radius reaches 1000 meters (used on the review step)
const formatRadiusShort = (meters: number) => meters >= 1000 ? `${meters / 1000}km` : `${meters}m`;

const TOTAL_STEPS = 3;


// PROPS
// All optional, so the Challenges tab can keep rendering <CreateChallengeForm /> as before
type CreateChallengeFormProps = {
    fixedCoordinate?: LatLng,                           // location already chosen (map long-press); the user can't move it
    onCreated?: (created: ChallengeLocation) => void,   // called after a successful save; the form resets itself if absent
    onCancel?: () => void,                              // shows a Cancel button on step 1 when given
}


// MAIN FUNCTION
export default function CreateChallengeForm({fixedCoordinate, onCreated, onCancel}: CreateChallengeFormProps) {
    const {colors} = theme;
    const startCoordinate = fixedCoordinate ?? {latitude: START_REGION.latitude, longitude: START_REGION.longitude};
    const stepTitles = ['Details', fixedCoordinate ? 'Radius' : 'Location', 'Review'];

    // Form state
    const [step, setStep] = useState(1);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [mediaType, setMediaType] = useState<MediaType>('photo');  // whether entries are photos or videos
    const [priceText, setPriceText] = useState('');                  // entry fee as typed, in dollars ('' = free)
    const [tags, setTags] = useState<ChallengeTagId[]>([]);          // 1 to 3 categories
    const [previewUri, setPreviewUri] = useState<string | null>(null);  // preview photo on the phone, uploaded on submit (null = none)
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);       // true while the enlarged preview photo is showing (review step)
    const [coordinate, setCoordinate] = useState(startCoordinate);   // the spot under the pin
    const [radiusM, setRadiusM] = useState(DEFAULT_RADIUS_M);        // entries must be taken within this many meters of the pin
    const [startAt, setStartAt] = useState(getChallengeDate());      // first day of the challenge, YYYY-MM-DD (starts as today)
    const [endAt, setEndAt] = useState('');                         // last day of entries, YYYY-MM-DD ('' = not picked yet)
    const [votingEndAt, setVotingEndAt] = useState('');              // last day of voting, YYYY-MM-DD ('' = not picked yet)
    const [isSubmitting, setIsSubmitting] = useState(false);         // true while saving; blocks double submits

    // ENTRY FEE
    //   Blank means free. Anything else has to be a real amount Stripe will accept,
    //   so a half-typed "0." can't become a challenge nobody can pay for.
    //   priceError is null while the field is fine, and the reason when it isn't.
    const priceCents = priceText.trim() === '' ? 0 : parsePrice(priceText);
    const priceError = priceCents === null ? 'Enter an amount like 5 or 5.50.'
        : priceCents > 0 && priceCents < MIN_PRICE_CENTS ? `A paid challenge must cost at least ${formatPrice(MIN_PRICE_CENTS)}.`
            : priceCents > MAX_PRICE_CENTS ? `A challenge can't cost more than ${formatPrice(MAX_PRICE_CENTS)}.`
                : null;

    // Step 1 is only done once both fields have text, a category is picked, all three dates are picked, and the fee is usable
    const isDetailsValid = title.trim().length > 0 && description.trim().length > 0 && tags.length > 0
        && startAt !== '' && endAt !== '' && votingEndAt !== '' && priceError === null;

    // Changing the start date clears end dates that would now come before it
    const changeStartAt = (value: string) => {
        setStartAt(value);
        if (endAt && value && endAt < value) {
            setEndAt('');
            setVotingEndAt('');
        }
    }

    // Picking when entries close also picks when voting ends (DEFAULT_VOTING_DAYS later),
    //   unless the user already chose a voting end date that still comes after it
    const changeEndAt = (value: string) => {
        setEndAt(value);
        if (value && (!votingEndAt || votingEndAt <= value)) setVotingEndAt(addDays(value, DEFAULT_VOTING_DAYS));
    }
    const canGoNext = step === 1 ? isDetailsValid : true;

    // Wording that changes with the entry type
    const captureVerb = mediaType === 'video' ? 'film' : 'photograph';       // "What should people film?"
    const radiusLabel = `${mediaType === 'video' ? 'Video' : 'Photo'} radius`;

    // Reset the form back to a blank step 1
    const resetForm = () => {
        setStep(1);
        setTitle('');
        setDescription('');
        setMediaType('photo');
        setPriceText('');
        setTags([]);
        setPreviewUri(null);
        setIsPreviewOpen(false);
        setCoordinate(startCoordinate);
        setRadiusM(DEFAULT_RADIUS_M);
        setStartAt(getChallengeDate());
        setEndAt('');
        setVotingEndAt('');
    }

    // Back to a blank form, unless the caller wants to take over
    const finish = (created: ChallengeLocation) => {
        if (onCreated) onCreated(created);
        else resetForm();
    }

    // KEY HANDLER: PICK A PREVIEW PHOTO
    //   Opens the phone's photo library. No permission request: the system picker hands back
    //   only the photo chosen, so neither iOS nor Android asks for library access first.
    //   allowsEditing is what makes this safe to store: the editor returns a JPEG, so an
    //   iPhone's HEIC originals never reach a bucket that doesn't accept them.
    const pickPreview = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [4, 3],     // the shape of the card the photo ends up in
                quality: 0.8,       // smaller files, no visible difference on a card
            });
            if (result.canceled) return;

            // Refuse anything storage would reject, while the user can still pick another
            const picked = result.assets[0];
            if (!getPreviewFile(picked.uri)) {
                Alert.alert('Unsupported photo', 'A preview photo must be a JPEG, PNG or WebP image.');
                return;
            }
            setPreviewUri(picked.uri);
        } catch (err: any) {
            Alert.alert('Could not open your photos', err?.message ?? 'Something went wrong. Please try again.');
        }
    }

    // KEY HANDLER: SUBMIT
    const submit = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        try {
            // STEP 1: Save the challenge, uploading the preview photo if one was picked
            //   priceCents is null only while the field is mid-edit, which isDetailsValid blocks
            const created = await createChallenge(
                {title, description, ...coordinate, radius_m: radiusM, start_at: startAt, end_at: endAt, voting_end_at: votingEndAt, media_type: mediaType, price_cents: priceCents ?? 0, tags},
                previewUri,
            );

            // STEP 2: Confirm success
            Alert.alert('Challenge created', `"${created.title}" is now live on the map.`);
            finish(created);
        } catch (err: any) {
            Alert.alert('Could not create challenge', err?.message ?? 'Something went wrong. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    }

    // STEP 1: NAME AND DESCRIPTION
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
                                <Pressable accessibilityRole="button" style={styles.previewAction} onPress={() => setPreviewUri(null)}>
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
                    <Text style={[styles.hint, priceError ? styles.errorHint : null]}>
                        {priceError ?? (priceCents
                            ? `People pay ${formatPrice(priceCents)} once to enter. This can’t be changed later.`
                            : 'Leave this blank to let anyone enter for free.')}
                    </Text>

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

    // STEP 2: PICK LOCATION AND RADIUS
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
                        onValueChange={(value) => setRadiusM(Math.round(value / RADIUS_STEP_M) * RADIUS_STEP_M)}
                        minimumTrackTintColor={colors.active}
                        accessibilityLabel={radiusLabel}
                    />
                    <Text style={styles.hint}>{mediaType === 'video' ? 'Videos' : 'Photos'} must be taken within this distance of the pin.</Text>
                </View>
            </View>
        )
    }

    // STEP 3: REVIEW EVERYTHING BEFORE SUBMITTING
    //   Title with an icon for the entry type, the map with a banner, the description, the key facts
    //   in two columns, then the dates (in cards) beside the categories.
    //   It's a ScrollView so small phones can scroll, but on most phones it fits without scrolling.
    function ReviewStep() {
        // 3a: the text shown in the review
        const entryText = priceCents ? formatPrice(priceCents) : 'Free';
        const entryTypeText = mediaType === 'video' ? 'Video' : 'Photo';
        const mapBannerText = `${radiusLabel}: ${formatRadiusShort(radiusM)}`;   // e.g. "Photo radius: 300m"

        return(
            <ScrollView style={styles.body} contentContainerStyle={styles.reviewContent}>
                {/* 3b: Title, with a camera icon for photo challenges or a film icon for video challenges */}
                <View style={styles.reviewTitleRow}>
                    <Text style={styles.reviewTitle}>{title.trim()}</Text>
                    <Ionicons
                        name={mediaType === 'video' ? 'film-outline' : 'camera-outline'}
                        size={40}
                        color={colors.active}
                        accessibilityElementsHidden
                        importantForAccessibility="no-hide-descendants"
                    />
                </View>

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
                                    onPress={() => setIsPreviewOpen(true)}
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
                            {tags.map((tag) => <ChallengeTags key={tag} tags={[tag]} />)}
                        </View>
                    </View>
                </View>
            </ScrollView>
        )
    }

    return(
        <SafeAreaView style={styles.safe} edges={['top']}>
            {/* HEADER: title, which step we're on, and a progress bar */}
            <View style={styles.header}>
                <Text style={styles.title}>New Challenge</Text>
                <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}: {stepTitles[step - 1]}</Text>
                <View style={styles.progressTrack}>
                    {stepTitles.map((_, i) => (
                        <View key={i} style={[styles.progressSegment, i < step && styles.progressSegmentDone]} />
                    ))}
                </View>
            </View>

            {/* BODY: changes with the step */}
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
                        onPress={() => setStep(step - 1)}
                        disabled={isSubmitting}
                    >
                        <Text style={[styles.buttonText, step !== TOTAL_STEPS && styles.buttonTextSecondary]}>{step === TOTAL_STEPS ? 'Edit' : 'Back'}</Text>
                    </Pressable>
                )}
                {step < TOTAL_STEPS ? (
                    <Pressable
                        style={[styles.button, !canGoNext && styles.buttonDisabled]}
                        onPress={() => setStep(step + 1)}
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
            {previewUri && <PhotoLightbox uri={previewUri} visible={isPreviewOpen} onClose={() => setIsPreviewOpen(false)} />}
        </SafeAreaView>
    )
}