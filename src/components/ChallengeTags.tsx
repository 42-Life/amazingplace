// CHALLENGE TAGS
// Shows a challenge's categories as coloured pills. Used on the review step of the
// new-challenge form.
//
// Read-only: to let someone pick categories, use ChallengeTagPicker.tsx.

// KEY IMPORTS
import {Ionicons} from '@expo/vector-icons';
import {StyleSheet, Text, View} from 'react-native';
import {getChallengeTag} from '@/utils/challenge-tags';

// PROPS
type ChallengeTagsProps = {
    tags: readonly string[] | null | undefined;
    /** Use optionA=true to switch to the stronger Option A colour treatment. */
    optionA?: boolean;
    compact?: boolean;      // smaller pills, for tighter spaces
};

export function ChallengeTags({tags, optionA = false, compact = false}: ChallengeTagsProps) {
    // STEP 1: Look up each id, dropping any the app doesn't recognise
    //   (a category removed since the challenge was saved would otherwise crash the map below)
    const validTags = (tags ?? []).map(getChallengeTag).filter((tag): tag is NonNullable<typeof tag> => Boolean(tag));

    // STEP 2: Nothing left to show, so draw nothing rather than an empty row
    if (!validTags.length) return null;

    // STEP 3: One pill per category, wrapping onto a new line when they run out of room
    return (
        <View style={styles.row}>
            {validTags.map((tag) => (
                <View
                    key={tag.id}
                    accessibilityLabel={tag.label}
                    style={[
                        styles.pill,
                        {backgroundColor: optionA ? tag.optionABackgroundColor : tag.backgroundColor},
                        compact && styles.compactPill,
                    ]}
                >
                    <Ionicons name={tag.icon} size={compact ? 13 : 15} color={tag.color} />
                    <Text style={[styles.label, {color: '#172033'}, compact && styles.compactLabel]}>
                        {tag.label}
                    </Text>
                </View>
            ))}
        </View>
    );
}

// STYLES
// Kept here rather than in constants/styles.ts because nothing else uses them.
const styles = StyleSheet.create({
    row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
    pill: {flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', borderRadius: 20, paddingHorizontal: 11, paddingVertical: 8, borderWidth: 1, borderColor: 'transparent'},
    label: {fontSize: 13, fontWeight: '600'},
    compactPill: {paddingHorizontal: 8, paddingVertical: 5, gap: 4},
    compactLabel: {fontSize: 11},
});
