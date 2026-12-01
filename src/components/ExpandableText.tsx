// EXPANDABLE TEXT
// A paragraph that stops after a few lines with "...", and opens up when tapped.
// Once opened, a "Show less" link folds it back. Text that already fits is shown as normal, with no link.

// KEY IMPORTS
import {useState} from 'react';
import {Pressable, Text, View} from 'react-native';
// Internal imports
import {expandableTextStyles as styles} from '@/constants/styles';
import type {ExpandableTextProps} from '@/constants/types';

// How many lines to show before cutting the text off
const DEFAULT_LINES = 4;

// Used only until the phone has measured the text (or on platforms that don't report line counts):
// anything this long is assumed to need cutting
const FALLBACK_LONG_TEXT_CHARS = 220;


// MAIN FUNCTION
export default function ExpandableText({text, numberOfLines = DEFAULT_LINES, style}: ExpandableTextProps) {
    // STEP 1: Remember whether it's opened up, and how many lines the full text takes
    const [isExpanded, setIsExpanded] = useState(false);
    const [totalLines, setTotalLines] = useState<number | null>(null);   // null until measured

    // STEP 2: Work out whether the text is long enough to need cutting, and whether it's cut right now
    const isLong = totalLines === null ? text.length > FALLBACK_LONG_TEXT_CHARS : totalLines > numberOfLines;
    const isCollapsed = isLong && !isExpanded;

    return (
        <View>
            {/* STEP 3: A hidden, uncut copy of the text. Its only job is to tell us how many lines the full text needs */}
            <Text
                style={[styles.text, style, styles.measure]}
                onTextLayout={(event) => setTotalLines(event.nativeEvent.lines.length)}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
            >
                {text}
            </Text>

            {/* STEP 4: The visible text. While it's cut, tapping it opens it up */}
            <Pressable
                disabled={!isCollapsed}
                onPress={() => setIsExpanded(true)}
                accessibilityRole={isCollapsed ? 'button' : undefined}
                accessibilityHint={isCollapsed ? 'Shows the full text' : undefined}
            >
                <Text
                    style={[styles.text, style]}
                    numberOfLines={isCollapsed ? numberOfLines : undefined}
                    ellipsizeMode="tail"
                >
                    {text}
                </Text>
            </Pressable>

            {/* STEP 5: Once opened, a link to fold it back up */}
            {isLong && isExpanded && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Show less"
                    onPress={() => setIsExpanded(false)}
                    style={styles.toggle}
                >
                    <Text style={styles.toggleText}>Show less</Text>
                </Pressable>
            )}
        </View>
    );
}