// ACCOUNT SCREEN
// Profile, stats, notifications, permissions and sign out for the signed-in user.

// KEY IMPORTS
import {useEffect, useState} from 'react';
import {ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router} from 'expo-router';
import {theme} from '@/constants/theme';
import {accountStyles, authStyles as styles, screenShellStyles} from '@/constants/styles';
import {fetchMyAccount, signOut, updateEmail, updatePassword, updateUsername} from '@/lib/accounts';
import {useUnreadCount} from '@/hooks/use-unread-count';
import {Account} from "@/constants/types";
import FieldSection from '@/components/account/FieldSection';
import StatsCard from '@/components/account/StatsCard';
import PermissionsSection from '@/components/account/PermissionsSection';
import LinkRow from '@/components/account/LinkRow';
import SubmissionsGallery from '@/components/capture/SubmissionsGallery';

// MAIN FUNCTION
export default function AccountScreen() {
    const [account, setAccount] = useState<Account | null>(null);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loadError, setLoadError] = useState<string | null>(null);
    const unread = useUnreadCount();
    const [isGalleryOpen, setIsGalleryOpen] = useState(false);   // true while the "My Photos" popup is showing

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
                            <Text style={accountStyles.sectionTitle}>Activity</Text>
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
                                    title="My photos"
                                    subtitle="Everything you've submitted"
                                    onPress={() => setIsGalleryOpen(true)}
                                />
                                <LinkRow
                                    icon="flag-outline"
                                    title="My challenges"
                                    subtitle="Create and manage your own"
                                    onPress={() => router.navigate('/challenges')}
                                />
                            </View>

                            {/* 4. PERMISSIONS */}
                            <Text style={accountStyles.sectionTitle}>Permissions</Text>
                            <PermissionsSection />

                            {/* 5. PROFILE SETTINGS */}
                            <Text style={accountStyles.sectionTitle}>Profile</Text>
                            <FieldSection
                                label="Username"
                                value={username}
                                onChange={setUsername}
                                maxLength={20}
                                buttonText="Save username"
                                onSave={async () => {
                                    await updateUsername(account.id, username);
                                    // Keep the header at the top in step with the new name
                                    setAccount({...account, username: username.trim()});
                                }}
                            />
                            <FieldSection
                                label="Email"
                                value={email}
                                onChange={setEmail}
                                keyboardType="email-address"
                                buttonText="Save email"
                                message="Email updated. If you get a confirmation email, click its link to finish."
                                onSave={() => updateEmail(email)}
                            />
                            <FieldSection
                                label="New password"
                                value={password}
                                onChange={setPassword}
                                secure
                                placeholder="At least 6 characters"
                                buttonText="Save password"
                                onSave={async () => {
                                    await updatePassword(password);
                                    setPassword('');
                                    return 'Password updated.';
                                }}
                            />
                        </>
                    ) : !loadError && <ActivityIndicator color={theme.colors.active} />}

                    <Pressable style={styles.secondaryButton} onPress={() => signOut().catch((e) => console.error('Sign-out failed:', e))}>
                        <Text style={styles.secondaryButtonText}>Sign out</Text>
                    </Pressable>

                </ScrollView>
            </KeyboardAvoidingView>

            {/* MY PHOTOS POPUP (hidden until the My photos row is pressed) */}
            <SubmissionsGallery visible={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} />
        </SafeAreaView>
    );
}