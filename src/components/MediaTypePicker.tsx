// MEDIA TYPE PICKER
// Two side-by-side options for whether a challenge's entries are photos or videos.
// Used by the create-challenge form. The choice can't be changed once the challenge exists.

import {Ionicons} from '@expo/vector-icons';
import {Pressable, Text, View} from 'react-native';
import {createChallengeStyles as styles} from '@/constants/styles';
import {theme} from '@/constants/theme';
import type {MediaType} from '@/constants/types';

type MediaTypeOption = {value: MediaType; label: string; icon: keyof typeof Ionicons.glyphMap};

const OPTIONS: MediaTypeOption[] = [
    {value: 'photo', label: 'Photos', icon: 'camera-outline'},
    {value: 'video', label: 'Videos', icon: 'videocam-outline'},
];

type MediaTypePickerProps = {
    value: MediaType,
    onChange: (value: MediaType) => void,
}

export default function MediaTypePicker({value, onChange}: MediaTypePickerProps) {
    // One option button. The selected one is highlighted; tapping another switches to it.
    function renderOption(option: MediaTypeOption) {
        // Step 1: Is this the option currently chosen?
        const selected = option.value === value;

        // Step 2: Tapping it tells the form about the new choice
        function handlePress() {
            onChange(option.value);
        }

        // Step 3: Draw the icon and label, highlighted when selected
        let iconColor = theme.colors.text;
        if (selected) {
            iconColor = theme.colors.active;
        }

        return (
            <Pressable
                key={option.value}
                onPress={handlePress}
                accessibilityRole="radio"
                accessibilityState={{checked: selected}}
                style={[styles.mediaTypeOption, selected && styles.mediaTypeOptionSelected]}
            >
                <Ionicons name={option.icon} size={20} color={iconColor} />
                <Text style={[styles.mediaTypeText, selected && styles.mediaTypeTextSelected]}>{option.label}</Text>
            </Pressable>
        );
    }

    return (
        <View style={styles.mediaTypeRow} accessibilityRole="radiogroup" accessibilityLabel="Entry type">
            {OPTIONS.map(renderOption)}
        </View>
    );
}
