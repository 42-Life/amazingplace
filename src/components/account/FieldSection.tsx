// FIELD SECTION
// One row of the Account page's Profile card (username, email or password) that opens into a
// small editor underneath when its button is pressed. Only one is open at a time: the Account
// page decides which, through `expanded` and `onToggle`.

import {useState, type ComponentProps} from 'react';
import {ActivityIndicator, Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import TextInput from '@/components/KeyboardTextInput';
import {theme} from '@/constants/theme';
import {accountStyles as styles, authStyles} from '@/constants/styles';

export default function FieldSection({
                                         icon,
                                         label,
                                         subtitle,
                                         value,
                                         onChange,
                                         onSave,
                                         buttonText,
                                         secure,
                                         keyboardType,
                                         maxLength,
                                         placeholder,
                                         message,
                                         expanded,
                                         onToggle,
                                         onCancel,
                                         isFirst,
                                     }: {
    icon: ComponentProps<typeof Ionicons>['name']
    label: string
    subtitle: string
    value: string
    onChange: (text: string) => void
    onSave: () => Promise<string | void>        // saves the value; may return the message to show (otherwise `message`, then "Saved.")
    buttonText: string
    secure?: boolean
    keyboardType?: 'email-address'
    maxLength?: number
    placeholder?: string
    message?: string                            // what to show after a successful save, if onSave returns nothing
    expanded: boolean
    onToggle: () => void
    onCancel: () => void
    isFirst?: boolean                           // the top row has no divider line above it
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    // Save this particular profile setting.
    async function save() {
        setBusy(true);
        setError(null);
        setNotice(null);

        try {
            const result = await onSave();
            setNotice(result || message || 'Saved.');
        } catch (e) {
            setError(
                e instanceof Error ? e.message : 'Something went wrong.'
            );
        } finally {
            setBusy(false);
        }
    }

    // Reset feedback when the editor is closed.
    function cancel() {
        setError(null);
        setNotice(null);
        onCancel();
    }

    return (
        <View>
            {/* MENU ROW */}
            <View
                style={[
                    styles.row,
                    !isFirst && styles.rowDivider,
                ]}
            >
                <Ionicons
                    name={icon}
                    size={22}
                    color={theme.colors.text}
                />

                <View style={styles.rowBody}>
                    <Text style={styles.rowTitle}>{label}</Text>
                    <Text
                        style={styles.rowSubtitle}
                        numberOfLines={1}
                    >
                        {subtitle}
                    </Text>
                </View>

                <Pressable
                    style={styles.rowAction}
                    onPress={onToggle}
                    accessibilityRole="button"
                    accessibilityLabel={`${buttonText} ${label}`}
                    accessibilityState={{expanded}}
                >
                    <Text style={styles.rowActionText}>
                        {expanded ? 'Close' : buttonText}
                    </Text>
                </Pressable>
            </View>

            {/* INLINE EDITOR */}
            {expanded && (
                <View style={styles.profileEditor}>
                    <TextInput
                        style={authStyles.input}
                        value={value}
                        onChangeText={onChange}
                        secureTextEntry={secure}
                        autoCapitalize="none"
                        keyboardType={keyboardType}
                        maxLength={maxLength}
                        placeholder={placeholder}
                        placeholderTextColor={theme.colors.inactive}
                        autoFocus
                    />

                    {error && (
                        <Text style={authStyles.error}>{error}</Text>
                    )}

                    {notice && (
                        <Text style={authStyles.notice}>{notice}</Text>
                    )}

                    <View style={styles.profileEditorActions}>
                        <Pressable
                            style={styles.secondaryAction}
                            onPress={cancel}
                            disabled={busy}
                        >
                            <Text style={styles.rowActionText}>
                                Cancel
                            </Text>
                        </Pressable>

                        <Pressable
                            style={styles.rowAction}
                            onPress={save}
                            disabled={busy}
                        >
                            {busy ? (
                                <ActivityIndicator
                                    size="small"
                                    color={theme.colors.active}
                                />
                            ) : (
                                <Text style={styles.rowActionText}>
                                    Save
                                </Text>
                            )}
                        </Pressable>
                    </View>
                </View>
            )}
        </View>
    );
}
