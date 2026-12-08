// ACCOUNT SCREEN
// Profile, stats, notifications, permissions and sign out for the signed-in user.

// KEY IMPORTS
import FieldSection from '@/components/account/FieldSection';
import LinkRow from '@/components/account/LinkRow';
import PermissionsSection from '@/components/account/PermissionsSection';
import StatsCard from '@/components/account/StatsCard';
import { accountStyles, screenShellStyles, authStyles as styles } from '@/constants/styles';
import { theme } from '@/constants/theme';
import { Account } from "@/constants/types";
import { useUnreadCount } from '@/hooks/use-unread-count';
import { fetchMyAccount, signOut, updateEmail, updatePassword, updateUsername } from '@/lib/accounts';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// MAIN FUNCTION
export default function AccountScreen() {
    const [account, setAccount] = useState<Account | null>(null);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loadError, setLoadError] = useState<string | null>(null);
    const unread = useUnreadCount();
    const [activeProfileField, setActiveProfileField] = useState<
        'username' | 'email' | 'password' | null
    >(null);

    // Load the signed-in user's account once, when the screen opens, and fill in the fields
    useEffect(() => {
        fetchMyAccount()
            .then((acc) => {
                setAccount(acc);
                setUsername(acc?.username ?? '');
                setEmail(acc?.email ?? '');
            })
            .catch((e) => setLoadError(e instanceof Error ? e.message : 'Could not load your account.'));
    }, []);

    return (
        <SafeAreaView style={screenShellStyles.safe} edges={['top']}>
            <KeyboardAvoidingView style={{flex: 1}} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}>
                    {loadError && <Text style={styles.error}>{loadError}</Text>}

                    {/* Wait for the account before drawing anything, so the page can't
                        appear blank and then fill in underneath the user */}
                    {account ? (
                        <>
                            {/* 1. WHO YOU ARE */}
                            <View style={accountStyles.profileHeader}>
                                <View style={accountStyles.avatar}>
                                    <Text style={accountStyles.avatarText}>{account.username.charAt(0).toUpperCase()}</Text>
                                </View>
                                <View style={accountStyles.profileText}>
                                    <Text style={styles.accountName}>{account.username}</Text>
                                    <Text style={styles.accountEmail}>{account.email}</Text>
                                </View>
                            </View>

                            {/* 2. STATS */}
                            <Text style={accountStyles.sectionTitle}>Your stats</Text>
                            <StatsCard />

                            {/* 3. ACTIVITY: inbox, your photos, your challenges */}
                            <Text style={accountStyles.sectionTitle}>General</Text>
                            <View style={accountStyles.card}>
                                <LinkRow
                                    isFirst
                                    icon="notifications-outline"
                                    title="Notifications"
                                    subtitle={unread > 0 ? `${unread} unread` : "You're all caught up"}
                                    badge={unread}
                                    accessibilityLabel={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
                                    onPress={() => router.push('/notifications')}
                                />
                                <LinkRow
                                    icon="images-outline"
                                    title="Submissions"
                                    subtitle="Everything you've submitted"
                                    onPress={() => router.push('/my-submissions')}
                                />
                                <LinkRow
                                    icon="trophy-outline"
                                    title="Victories"
                                    subtitle="Challenges you've won"
                                    onPress={() => router.push('/winnings')}
                                />
                                <LinkRow
                                    icon="checkmark-done-outline"
                                    title="Participation"
                                    subtitle="Past challenges you joined"
                                    onPress={() => router.push('/completed')}
                                />
                                {/* <LinkRow
                                    icon="flag-outline"
                                    title="My Challenges"
                                    subtitle="Create and manage your challenges"
                                    onPress={() => router.navigate('/challenges')}
                                /> */}
                                <LinkRow
                                    icon="help-circle-outline"
                                    title="How Amazing Place works"
                                    subtitle="Replay the tutorial"
                                    onPress={() => router.push('/how-it-works')}
                                />
                            </View>

                            {/* 4. PERMISSIONS */}
                            <Text style={accountStyles.sectionTitle}>Permissions</Text>
                            <PermissionsSection />

                            {/* 5. PROFILE SETTINGS: one row per field, at most one open for editing at a time */}
                            <Text style={accountStyles.sectionTitle}>Profile</Text>

                            <View style={accountStyles.card}>
                                <FieldSection
                                    isFirst
                                    icon="person-outline"
                                    label="Username"
                                    subtitle={account.username}
                                    value={username}
                                    onChange={setUsername}
                                    maxLength={20}
                                    buttonText="Edit"
                                    expanded={activeProfileField === 'username'}
                                    onToggle={() => setActiveProfileField(
                                        activeProfileField === 'username' ? null : 'username'
                                    )}
                                    onCancel={() => setActiveProfileField(null)}
                                    onSave={async () => {
                                        await updateUsername(account.id, username);

                                        // Keep the header and menu subtitle in sync.
                                        setAccount({...account, username: username.trim()});
                                    }}
                                />

                                <FieldSection
                                    icon="mail-outline"
                                    label="Email"
                                    subtitle={account.email}
                                    value={email}
                                    onChange={setEmail}
                                    keyboardType="email-address"
                                    buttonText="Edit"
                                    expanded={activeProfileField === 'email'}
                                    onToggle={() => setActiveProfileField(
                                        activeProfileField === 'email' ? null : 'email'
                                    )}
                                    onCancel={() => setActiveProfileField(null)}
                                    message="Email updated. If you get a confirmation email, click its link to finish."
                                    onSave={() => updateEmail(email)}
                                />

                                <FieldSection
                                    icon="lock-closed-outline"
                                    label="Password"
                                    subtitle="Change your account password"
                                    value={password}
                                    onChange={setPassword}
                                    secure
                                    placeholder="At least 6 characters"
                                    buttonText="Change"
                                    expanded={activeProfileField === 'password'}
                                    onToggle={() => setActiveProfileField(
                                        activeProfileField === 'password' ? null : 'password'
                                    )}
                                    onCancel={() => setActiveProfileField(null)}
                                    onSave={async () => {
                                        await updatePassword(password);
                                        setPassword('');
                                        return 'Password updated.';
                                    }}
                                />
                            </View>


                        </>
                    ) : !loadError && <ActivityIndicator color={theme.colors.active} />}

                    <Pressable style={styles.signOutButton} onPress={() => signOut().catch((e) => console.error('Sign-out failed:', e))}>
                        <Text style={styles.signOutButtonText}>Sign out</Text>
                    </Pressable>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}