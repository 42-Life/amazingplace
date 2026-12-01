// CHALLENGE TAG PICKER
// Lets the creator choose a challenge's categories on step 1 of the new-challenge form.
// Shows every category from challenge-tags.ts and caps how many can be picked at once.
//
// This component holds no state of its own. The chosen tags live in the parent form and arrive
// as `value`; tapping one calls `onChange` with the new list. That keeps the form the single
// owner of its data, so nothing can drift out of step.

// KEY IMPORTS
import { Ionicons } from '@expo/vector-icons';
import { View, Text, Pressable, StyleSheet } from 'react-native';

import type { ChallengeTagId } from '@/constants/types';
import { CHALLENGE_TAGS } from '@/utils/challenge-tags';
import { theme } from '@/constants/theme';

// PROPS
type Props = {
    value: ChallengeTagId[];                      // the tags picked so far
    onChange: (next: ChallengeTagId[]) => void;   // called with the new list on every tap
    disabled?: boolean;                           // greys everything out, e.g. while saving
    maxSelections?: number;                       // how many may be picked (3, to match the database)
};

export default function ChallengeTagPicker({ value, onChange, disabled = false, maxSelections = 3,}: Props) {
    const { colors } = theme;

    // TOGGLE ONE TAG
    // Adds the tag if it isn't picked, removes it if it is.
    function toggleTag(id: ChallengeTagId) {
        // STEP 1: Ignore taps while the picker is disabled
        if (disabled) return;

        // STEP 2: Already picked, so take it back out
        if (value.includes(id)) {
            onChange(value.filter((tag) => tag !== id));

        // STEP 3: Not picked, so add it, as long as there is room left
        } else if (value.length < maxSelections) {
            onChange([...value, id]);
        }
    }

    return (
        <View>
            {/* A running count, so the limit doesn't come as a surprise */}
            <Text style={[styles.helper, { color: colors.inactive }]}>
                Select up to {maxSelections} categories
                ({value.length}/{maxSelections} selected)
            </Text>

            {/* One tappable chip per category, wrapping onto more lines as needed */}
            <View style={styles.container}>
                {CHALLENGE_TAGS.map((tag) => {
                    const selected = value.includes(tag.id);

                    // Once the limit is reached, the tags that aren't picked stop responding,
                    // which shows the limit instead of just refusing the tap silently.
                    const unavailable =
                        !selected && value.length >= maxSelections;

                    return (
                        <Pressable
                            key={tag.id}
                            disabled={disabled || unavailable}
                            onPress={() => toggleTag(tag.id)}
                            accessibilityRole="checkbox"
                            accessibilityState={{
                                checked: selected,
                                disabled: disabled || unavailable,
                            }}
                            style={[
                                styles.option,
                                {
                                    backgroundColor: selected
                                        ? tag.optionABackgroundColor
                                        : colors.background,
                                    borderColor: selected
                                        ? tag.color
                                        : colors.tabBarBorder,
                                },
                                (disabled || unavailable) && styles.disabled,
                            ]}
                        >
                            <Ionicons
                                name={tag.icon}
                                size={16}
                                color={tag.color}
                            />
                            <Text
                                style={[
                                    styles.label,
                                    { color: selected ? tag.color : colors.text },
                                ]}
                            >
                                {tag.label}
                            </Text>
                            {/* A tick on the picked ones, so colour alone isn't the only signal */}
                            {selected && (
                                <Ionicons
                                    name="checkmark-circle"
                                    size={16}
                                    color={tag.color}
                                />
                            )}
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

// STYLES
// Kept here rather than in constants/styles.ts because nothing else uses them.
const styles = StyleSheet.create({
    helper: {
        fontSize: 12,
        marginBottom: 10,
    },
    container: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 9,
        borderRadius: 18,
        borderWidth: 1,
    },
    label: {
        fontSize: 12,
        fontWeight: '500',
    },
    disabled: {
        opacity: 0.4,
    },
});
