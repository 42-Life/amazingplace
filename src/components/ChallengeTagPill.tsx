// CHALLENGE TAG PILLS
// Shows a challenge's categories as small coloured pills, each with its icon and name.
// Read-only: for picking tags, see ChallengeTagPicker.tsx.

// KEY IMPORTS
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';

import type { ChallengeTagProps } from '@/constants/types';
import { getChallengeTag } from '@/utils/challenge-tags';

// PROPS
// `compact` makes the pills smaller, for tight spots like a list row.
type Props = ChallengeTagProps & {
    compact?: boolean;
};

export default function ChallengeTagPills({tags, compact = false,}: Props) {
    // STEP 1: With no tags there is nothing to show, so draw nothing at all
    //   (returning null avoids leaving an empty row taking up space)
    if (!tags?.length) return null;

    // STEP 2: Draw one pill per tag, wrapping onto a new line when they run out of room
    return (
        <View style={styles.container}>
            {tags.map((id) => {
                // 2a. Look up the tag's name, icon and colours
                const tag = getChallengeTag(id);

                // 2b. Skip ids we don't recognise, e.g. a category removed since this was saved
                if (!tag) return null;

                // 2c. Colours come from the tag itself, so each category looks consistent everywhere
                return (
                    <View
                        key={id}
                        style={[
                            styles.pill,
                            {
                                backgroundColor: tag.backgroundColor,
                                borderColor: tag.color,
                            },
                            compact && styles.compactPill,
                        ]}
                    >
                        <Ionicons
                            name={tag.icon}
                            size={compact ? 12 : 14}
                            color={tag.color}
                        />
                        <Text
                            style={[
                                styles.label,
                                { color: tag.color },
                                compact && styles.compactLabel,
                            ]}
                        >
                            {tag.label}
                        </Text>
                    </View>
                );
            })}
        </View>
    );
}

// STYLES
// Kept here rather than in constants/styles.ts because nothing else uses them.
const styles = StyleSheet.create({
    // Lets the pills flow onto a second line instead of squashing or overflowing
    container: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        borderWidth: 1,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    compactPill: {
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
    },
    compactLabel: {
        fontSize: 10,
    },
});
