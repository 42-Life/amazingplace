// GIVE ME A CHALLENGE
// A card on the Create tab: pick a category, optionally add some context, and tap the button
// to get a challenge idea from the generate-challenge edge function (OpenAI).
// The idea opens the normal create form with the name, description and category filled in,
// so the user can edit it and pick the location before posting.

// KEY IMPORTS
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import TextInput from '@/components/KeyboardTextInput';
import { theme } from '@/constants/theme';
import type { ChallengeTagDefinition, ChallengeTagId } from '@/constants/types';
import { CHALLENGE_TAGS } from '@/utils/challenge-tags';
import { MAX_IDEA_CONTEXT_LENGTH, generateChallengeIdea } from '@/lib/challenge-ideas';


// MAIN FUNCTION
export default function ChallengeIdeaGenerator() {
    const { colors } = theme;

    // Form state
    const [category, setCategory] = useState<ChallengeTagId | null>(null);   // null = no category picked yet
    const [context, setContext] = useState('');                              // optional extra detail
    const [isGenerating, setIsGenerating] = useState(false);                 // true while waiting for OpenAI
    const [errorMessage, setErrorMessage] = useState<string | null>(null);   // shown under the button

    const canGenerate = category !== null && !isGenerating;

    // KEY HANDLER: GENERATE
    async function handleGenerate() {
        // Step 1: Do nothing without a category, or while a request is already running
        if (category === null || isGenerating) {
            return;
        }

        // Step 2: Show the spinner and clear any old error
        setIsGenerating(true);
        setErrorMessage(null);

        try {
            // Step 3: Ask the edge function for an idea
            const idea = await generateChallengeIdea(category, context);

            // Step 4: Open the create form with the idea filled in.
            //   The user still picks the location and dates, and can edit anything.
            router.push({
                pathname: '/create-challenge',
                params: { title: idea.title, description: idea.description, category: category },
            });
        } catch (err) {
            // Step 5: Show a simple message if anything went wrong
            if (err instanceof Error) {
                setErrorMessage(err.message);
            } else {
                setErrorMessage('Could not come up with a challenge. Please try again.');
            }
        } finally {
            // Step 6: Hide the spinner either way
            setIsGenerating(false);
        }
    }

    // One category pill. Tapping it selects that category (only one at a time).
    function renderCategoryOption(tag: ChallengeTagDefinition) {
        const selected = tag.id === category;

        function handlePress() {
            setCategory(tag.id);
        }

        return (
            <Pressable
                key={tag.id}
                onPress={handlePress}
                disabled={isGenerating}
                accessibilityRole="radio"
                accessibilityState={{ selected: selected, disabled: isGenerating }}
                style={[
                    styles.option,
                    {
                        backgroundColor: selected ? tag.optionABackgroundColor : colors.background,
                        borderColor: selected ? tag.color : colors.tabBarBorder,
                    },
                ]}
            >
                <Ionicons name={tag.icon} size={16} color={tag.color} />
                <Text style={[styles.optionLabel, { color: selected ? tag.color : colors.text }]}>{tag.label}</Text>
            </Pressable>
        );
    }

    return (
        <View style={styles.card}>
            {/* Step 1: Heading */}
            <View style={styles.headingRow}>
                <Ionicons name="sparkles-outline" size={20} color={colors.active} />
                <Text style={styles.title}>Give me a challenge</Text>
            </View>
            <Text style={styles.hint}>Pick a category and we’ll suggest an idea. You can edit it and choose the location next.</Text>

            {/* Step 2: Category (one only) */}
            <Text style={styles.label}>Category</Text>
            <View style={styles.optionList}>
                {CHALLENGE_TAGS.map(renderCategoryOption)}
            </View>

            {/* Step 3: Optional extra context */}
            <Text style={styles.label}>Anything else? (optional)</Text>
            <TextInput
                style={styles.input}
                value={context}
                onChangeText={setContext}
                placeholder="e.g. something near the Charles River for a rainy day"
                placeholderTextColor={colors.inactive}
                multiline
                maxLength={MAX_IDEA_CONTEXT_LENGTH}
                editable={!isGenerating}
            />

            {/* Step 4: Generate button, with a spinner while waiting */}
            <Pressable
                accessibilityRole="button"
                onPress={handleGenerate}
                disabled={!canGenerate}
                style={[styles.button, !canGenerate && styles.buttonDisabled]}
            >
                {isGenerating ? (
                    <ActivityIndicator color="#FFFFFF" accessibilityLabel="Generating a challenge" />
                ) : (
                    <Text style={styles.buttonText}>Generate challenge</Text>
                )}
            </Pressable>

            {/* Step 5: Error message, if the last try failed */}
            {errorMessage !== null && (
                <Text style={[styles.hint, styles.errorText]} accessibilityRole="alert">{errorMessage}</Text>
            )}
        </View>
    );
}


const styles = StyleSheet.create({
    card: {
        gap: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: theme.colors.tabBarBorder,
        marginTop: 4,
    },
    headingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    title: { fontSize: 18, fontWeight: '700', color: theme.colors.text },
    label: { fontSize: 14, fontWeight: '600', color: theme.colors.text, marginTop: 4 },
    hint: { fontSize: 14, lineHeight: 20, color: theme.colors.inactive },
    errorText: { color: theme.colors.danger },
    optionList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    option: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 10,
        paddingVertical: 9,
        borderRadius: 18,
        borderWidth: 1,
    },
    optionLabel: { fontSize: 12, fontWeight: '500' },
    input: {
        minHeight: 72,
        borderWidth: 1,
        borderColor: theme.colors.tabBarBorder,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 16,
        color: theme.colors.text,
        textAlignVertical: 'top',
    },
    button: {
        minHeight: 48,
        borderRadius: 12,
        padding: 12,
        backgroundColor: theme.colors.active,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 4,
    },
    buttonDisabled: { opacity: 0.5 },
    buttonText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
