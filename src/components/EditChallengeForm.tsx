// EDIT CHALLENGE FORM
// Lets a creator change or delete a challenge they made. Opened from its stats page.
//
// Unlike the create form this is a single page, because most of a running challenge is already
// fixed. What may still be changed depends on how far along it is: once entries have opened the
// start date and location are settled, and each end date locks once its period has passed.
// Those rules are enforced by the database as well (see validate_challenge_edit in
// supabase/schema/functions.sql); the checks here are so the user sees them as greyed-out
// fields rather than an error after pressing Save.

// KEY IMPORTS
import {useEffect, useState} from 'react';
import {ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import TextInput from '@/components/KeyboardTextInput';
import DateSelector from '@/components/explore/DateSelector';
import ChallengeAreaMap from '@/components/ChallengeAreaMap';
import {PAID_ENTRIES_MESSAGE, deleteChallenge, updateChallenge} from '@/lib/challenges';
import {hasPaidEntries, isPaidChallenge} from '@/lib/payments';
import {DEFAULT_VOTING_DAYS, addDays, formatChallengeDate, getChallengeDate, getVotingStartDate} from '@/utils/challenge-dates';
import {MAX_LOCATION_NAME_LENGTH} from '@/utils/location-name';
import type {ChallengeLocation, ChallengeTagId} from '@/constants/types';
import {createChallengeStyles as formStyles} from '@/constants/styles';
import {theme} from '@/constants/theme';
import ChallengeTagPicker from '@/components/ChallengeTagPicker';

// onClose: back out, or done saving. onDeleted: the challenge is gone, so the page that
// opened this form (its stats page) has nothing left to show.
export default function EditChallengeForm({challenge, onClose, onDeleted}: {challenge: ChallengeLocation; onClose: () => void; onDeleted: () => void}) {
    const [title, setTitle] = useState(challenge.title);
    const [description, setDescription] = useState(challenge.description ?? '');
    const [startAt, setStartAt] = useState(challenge.start_at);
    const [endAt, setEndAt] = useState(challenge.end_at);
    const [votingEndAt, setVotingEndAt] = useState(challenge.voting_end_at);
    const [latitude, setLatitude] = useState(String(challenge.latitude));
    const [longitude, setLongitude] = useState(String(challenge.longitude));
    const [locationName, setLocationName] = useState(challenge.location_name ?? '');
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [tags, setTags] = useState<ChallengeTagId[]>(
        challenge.tags ?? []
    );

    // MAY THIS CHALLENGE BE DELETED?
    // Not once someone has paid to enter. null = still checking; a free challenge needs no check.
    const isPaid = isPaidChallenge(challenge);
    const [canDelete, setCanDelete] = useState<boolean | null>(isPaid ? null : true);
    useEffect(() => {
        if (!isPaid) return;
        let active = true;
        hasPaidEntries(challenge.id)
            .then((paid) => {if (active) setCanDelete(!paid);})
            .catch((err) => {
                // Couldn't tell, so offer it: deleteChallenge and the database both check again
                console.error('Could not check for paid entries:', err);
                if (active) setCanDelete(true);
            });
        return () => {active = false;};
    }, [challenge.id, isPaid]);

    // WHAT MAY STILL BE CHANGED
    // All dates are "YYYY-MM-DD" text, which compares correctly with < and > because
    // that format sorts in date order.
    const today = getChallengeDate();

    // Once entries have opened, moving the start or the location would change the challenge
    // out from under anyone who has already entered, so both are locked from then on.
    const canChangeStartAndLocation = challenge.start_at > today;

    // Entries must run at least until tomorrow, so there is always a day left to enter
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const minimumEnd = startAt > getChallengeDate(tomorrow) ? startAt : getChallengeDate(tomorrow);

    // Each end date locks once its period is over (the database enforces this too)
    const canChangeEnd = challenge.end_at >= today;
    const canChangeVotingEnd = challenge.voting_end_at >= today;

    // Voting starts the day after entries close, and can't be moved to end in the past
    const votingStart = getVotingStartDate({end_at: endAt});
    const minimumVotingEnd = votingStart > today ? votingStart : today;

    // Moving the entry end date past the voting end date pushes voting back to keep its default length
    function changeEndAt(value: string) {
        setEndAt(value);
        if (value && votingEndAt <= value) setVotingEndAt(addDays(value, DEFAULT_VOTING_DAYS));
    }

    // The coordinates are typed as text, so they have to be checked before being trusted:
    // not blank, actually numbers, and within the real range of latitude and longitude.
    const coordinate = {latitude: Number(latitude), longitude: Number(longitude)};
    const validCoordinate = latitude.trim() !== '' && longitude.trim() !== ''
        && Number.isFinite(coordinate.latitude) && Math.abs(coordinate.latitude) <= 90
        && Number.isFinite(coordinate.longitude) && Math.abs(coordinate.longitude) <= 180;

    // SAVE THE CHANGES
    async function save() {
        // STEP 1: Ignore a second press while the first is still going
        if (busy) return;
        setError(null);

        // STEP 2: Check the coordinates, but only if they could have been edited
        if (canChangeStartAndLocation && !validCoordinate) {
            setError('Enter valid latitude and longitude coordinates.');
            return;
        }

        setBusy(true);
        try {
            // STEP 3: Send only the fields that were actually editable.
            //   The `...(condition ? {field} : {})` spreads nothing when the condition is false,
            //   so a locked field is left out of the request rather than sent back unchanged.
            //   location_name is always sent: it's a label, not part of the challenge's terms,
            //   so it stays editable even once the coordinates it describes are locked.
            await updateChallenge(challenge.id, {
                title, description, tags, location_name: locationName,
                ...(canChangeEnd ? {end_at: endAt} : {}),
                ...(canChangeVotingEnd ? {voting_end_at: votingEndAt} : {}),
                ...(canChangeStartAndLocation ? {start_at: startAt, ...coordinate} : {}),
            });

            // STEP 4: Saved, so close the form
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save this challenge.');
        } finally {
            // Runs whether it worked or not, so the button can never stay stuck
            setBusy(false);
        }
    }

    // DELETE THE CHALLENGE
    // Only reached after the user confirms (see confirmDelete below).
    async function remove() {
        if (busy) return;
        setBusy(true);
        setError(null);
        try {
            await deleteChallenge(challenge.id);

            // Its stats page has nothing left to show, so the caller sends the user elsewhere
            onDeleted();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not delete this challenge.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <SafeAreaView style={formStyles.safe} edges={['top', 'bottom']}>
            <View style={styles.header}>
                <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onClose} disabled={busy} style={styles.back}>
                    <Ionicons name="chevron-back" size={28} color={theme.colors.text} />
                </Pressable>
                <Text style={formStyles.title}>Edit challenge</Text>
            </View>
            <KeyboardAvoidingView style={formStyles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={formStyles.formContent} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
                    {/* While saving or deleting, pointerEvents="none" makes the whole form
                        ignore taps, so nothing can be changed mid-request */}
                    <View pointerEvents={busy ? 'none' : 'auto'} style={styles.fields}>
                        <Text style={formStyles.label}>Title</Text>
                        <TextInput accessibilityLabel="Challenge title" value={title} onChangeText={setTitle} maxLength={80} style={formStyles.input} />
                        <Text style={formStyles.label}>Description</Text>
                        <TextInput accessibilityLabel="Challenge description" value={description} onChangeText={setDescription} maxLength={500} multiline style={[formStyles.input, formStyles.inputMultiline]} />

                        {/* TODO: Check if formStyles.label is fine for categories */}
                        <Text style={formStyles.label}>Categories</Text>

                        <ChallengeTagPicker
                            value={tags}
                            onChange={setTags}
                            disabled={busy}
                        />

                        <Text style={formStyles.label}>Entries</Text>
                        <Text style={formStyles.reviewValue}>{challenge.media_type === 'video' ? 'Videos (up to 30 seconds)' : 'Photos'}</Text>
                        <Text style={formStyles.hint}>Whether entries are photos or videos can’t be changed after a challenge is created.</Text>

                        <Text style={formStyles.label}>Start date</Text>
                        {canChangeStartAndLocation
                            ? <DateSelector label="Start date" value={startAt} onChange={setStartAt} minimumDate={today} />
                            : <Text style={formStyles.reviewValue}>{new Date(`${startAt}T12:00:00`).toLocaleDateString()}</Text>}
                        <Text style={formStyles.label}>Entries close</Text>
                        {canChangeEnd ? <>
                            <DateSelector label="Entries close" value={endAt} onChange={changeEndAt} minimumDate={minimumEnd} />
                            <Text style={formStyles.hint}>A changed end date must be after today and on or after the start date.</Text>
                        </> : <>
                            <Text style={formStyles.reviewValue}>{formatChallengeDate(endAt)}</Text>
                            <Text style={formStyles.hint}>Entries have closed, so this date is locked.</Text>
                        </>}

                        <Text style={formStyles.label}>Voting ends</Text>
                        {canChangeVotingEnd ? <>
                            <DateSelector label="Voting ends" value={votingEndAt} onChange={setVotingEndAt} minimumDate={minimumVotingEnd} />
                            <Text style={formStyles.hint}>Voting opens {formatChallengeDate(votingStart)}, the day after entries close.</Text>
                        </> : <>
                            <Text style={formStyles.reviewValue}>{formatChallengeDate(votingEndAt)}</Text>
                            <Text style={formStyles.hint}>Voting has closed, so this date is locked.</Text>
                        </>}

                        <Text style={formStyles.label}>Location</Text>
                        <Text style={formStyles.label}>Name of this spot</Text>
                        <TextInput
                            accessibilityLabel="Name of this spot"
                            value={locationName}
                            onChangeText={setLocationName}
                            placeholder="e.g. The BU Beach"
                            placeholderTextColor={theme.colors.inactive}
                            maxLength={MAX_LOCATION_NAME_LENGTH}
                            style={formStyles.input}
                        />
                        <Text style={formStyles.hint}>Optional. Shown instead of the coordinates. Clear it to go back to showing them.</Text>

                        {!canChangeStartAndLocation && <Text style={formStyles.hint}>The challenge has begun. Its start date and coordinates are locked, but the name above can still change.</Text>}
                        {canChangeStartAndLocation && <>
                            <Text style={formStyles.hint}>Update the coordinates to change the challenge location.</Text>
                            <Text style={formStyles.label}>Latitude</Text>
                            <TextInput accessibilityLabel="Latitude" value={latitude} onChangeText={setLatitude} keyboardType="numbers-and-punctuation" style={formStyles.input} />
                            <Text style={formStyles.label}>Longitude</Text>
                            <TextInput accessibilityLabel="Longitude" value={longitude} onChangeText={setLongitude} keyboardType="numbers-and-punctuation" style={formStyles.input} />
                        </>}
                        {validCoordinate && <ChallengeAreaMap coordinate={coordinate} radiusM={challenge.radius_m} style={formStyles.reviewMap} />}
                    </View>

                    {error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
                    <Pressable accessibilityRole="button" onPress={save} disabled={busy || confirmDelete} style={[formStyles.button, styles.action, (busy || confirmDelete) && formStyles.buttonDisabled]}>
                        {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={formStyles.buttonText}>Save changes</Text>}
                    </Pressable>
                    {/* Deleting takes two steps: the Delete button only swaps in this warning,
                        and nothing is removed until the second button is pressed. Saving is
                        disabled meanwhile, so the two actions can't be confused for each other.
                        Once someone has paid to enter, a note takes the button's place. */}
                    {canDelete === null ? null
                    : !canDelete ? <Text style={formStyles.hint}>{PAID_ENTRIES_MESSAGE}</Text>
                    : confirmDelete ? <View style={styles.deleteConfirmation}>
                        <Text style={styles.error}>Delete “{challenge.title}”? Its submission records will also be deleted. This cannot be undone.</Text>
                        <Pressable accessibilityRole="button" onPress={remove} disabled={busy} style={[styles.deleteButton, busy && formStyles.buttonDisabled]}>
                            <Text style={styles.deleteText}>Delete challenge permanently</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(false)} disabled={busy} style={styles.back}>
                            <Text style={formStyles.reviewValue}>Cancel</Text>
                        </Pressable>
                    </View> : <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} disabled={busy} style={styles.deleteButton}>
                        <Text style={styles.deleteText}>Delete challenge</Text>
                    </Pressable>}
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    header: {flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12},
    back: {minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center'},
    fields: {gap: 8},
    action: {flex: 0, minHeight: 48, marginTop: 16},
    error: {color: theme.colors.danger, fontSize: 14, lineHeight: 20},
    deleteButton: {minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: theme.colors.danger, padding: 12, marginTop: 12},
    deleteText: {color: theme.colors.danger, fontSize: 16, fontWeight: '600'},
    deleteConfirmation: {gap: 8, paddingTop: 12},
});
