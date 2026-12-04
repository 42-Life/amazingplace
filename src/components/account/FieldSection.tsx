// FIELD SECTION
// One labelled input with its own Save button and message line.
// Moved out of account.tsx unchanged so the account screen stays readable.

// KEY IMPORTS
import {useState} from 'react';
import {ActivityIndicator, Pressable, Text} from 'react-native';
import TextInput from '@/components/KeyboardTextInput';
import {theme} from '@/constants/theme';
import {authStyles as styles} from '@/constants/styles';

export default function FieldSection({label, value, onChange, onSave, buttonText, secure, keyboardType, maxLength, placeholder, message}: {
    label: string
    value: string
    onChange: (text: string) => void
    onSave: () => Promise<string | void>      // returns a success message, or throws
    buttonText: string
    secure?: boolean
    keyboardType?: 'email-address'
    maxLength?: number
    placeholder?: string
    message?: string
}) {
    // Each field tracks its own progress and messages, so saving the username can't
    // put a spinner on the password field or show its error there.
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);

    async function save() {
        // STEP 1: Show the spinner and clear messages from any previous attempt
        setBusy(true);
        setError(null);
        setNotice(null);

        try {
            // STEP 2: Run the save, and report whatever it wants to say.
            const result = await onSave();
            setNotice(result || message || 'Saved.');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Something went wrong.');
        } finally {
            // Runs either way, so the button can never stay stuck spinning
            setBusy(false);
        }
    }

    return (
        <>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                secureTextEntry={secure}
                autoCapitalize="none"
                keyboardType={keyboardType}
                maxLength={maxLength}
                placeholder={placeholder}
                placeholderTextColor={theme.colors.inactive}
            />
            {error && <Text style={styles.error}>{error}</Text>}
            {notice && <Text style={styles.notice}>{notice}</Text>}
            <Pressable style={styles.button} onPress={save} disabled={busy}>
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{buttonText}</Text>}
            </Pressable>
        </>
    );
}