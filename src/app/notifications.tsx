// NOTIFICATIONS SCREEN
// The inbox. Tap a message to mark it read (and open its challenge, if it has one).

// KEY IMPORTS
import {useCallback, useState} from 'react';
import {FlatList, Pressable, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {accountStyles, screenShellStyles} from '@/constants/styles';
import {fetchNotifications, markAllNotificationsRead, markNotificationRead} from '@/lib/notifications';
import type {AppNotification} from '@/constants/types';

// MAIN FUNCTION
export default function NotificationsScreen() {
    // Step 1: State management
    const [items, setItems] = useState<AppNotification[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // STEP 2: Count unread messages
    const unreadCount = items.filter((n) => !n.readAt).length;

    // LOAD MESSAGES: each time the screen comes into view, and on pull-to-refresh
    const load = useCallback(async (isPullToRefresh = false) => {
        if (isPullToRefresh) setIsRefreshing(true);
        setErrorMessage(null);
        try {
            setItems(await fetchNotifications());
        } catch (err) {
            console.error("Could not load notifications: ", err);
            setErrorMessage('Could not load your messages. Pull down to try again.');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    // STEP 3: Loads each time screen is put back in view
    useFocusEffect(useCallback(() => {load();}, [load]));

    // Back button, similar to winnings.tsx
    // Leaves the inbox. Falls back to the account tab if there is nothing to go back to.
    const handleBack = () => {
        if (router.canGoBack()) router.back();
        else router.replace('/account');
    }

    // STEP 4: KEY HANDLER: OPEN A MESSAGE
    const handleOpen = (item: AppNotification) => {
        // STEP 4a: Show it as read straight away, then tell the server. Reload if that fails.
        if (!item.readAt) {
            const now = new Date().toISOString();
            setItems((current) => current.map((n) => n.id === item.id ? {...n, readAt: now} : n));
            markNotificationRead(item.id).catch((err) => {
                console.error("Could not mark message read: ", err);
                load();
            });
        }

        // STEP 4b: Messages about a challenge open that challenge
        if (item.challengeId) router.push(`/challenge/${item.challengeId}`);
    }

    // STEP 5: KEY HANDLER: MARK ALL READ
    const handleMarkAll = () => {
        const now = new Date().toISOString();
        setItems((current) => current.map((n) => n.readAt ? n : {...n, readAt: now}));
        markAllNotificationsRead().catch((err) => {
            console.error("Could not mark all read: ", err);
            load();
        });
    }

    // STEP 6: Render screen
    return (
        <SafeAreaView style={screenShellStyles.safe} edges={['top']}>
            {/* HEADER: back, title, mark all read */}
            <View style={accountStyles.inboxHeader}>
                <Pressable style={accountStyles.inboxBack} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Back">
                    <Ionicons name="chevron-back" size={26} color={theme.colors.text} />
                </Pressable>
                <Text style={accountStyles.inboxTitle}>Notifications</Text>
                <Pressable
                    style={[accountStyles.inboxMarkAll, unreadCount === 0 && accountStyles.inboxMarkAllDisabled]}
                    onPress={handleMarkAll}
                    disabled={unreadCount === 0}
                    accessibilityRole="button"
                >
                    <Text style={accountStyles.inboxMarkAllText}>Mark all read</Text>
                </Pressable>
            </View>

            {/* LIST */}
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                contentContainerStyle={accountStyles.inboxList}
                refreshing={isRefreshing}
                onRefresh={() => load(true)}
                ItemSeparatorComponent={() => <View style={accountStyles.inboxSeparator} />}
                ListEmptyComponent={
                    isLoading ? undefined : (
                        <View style={accountStyles.inboxEmpty}>
                            <Ionicons name="notifications-off-outline" size={40} color={theme.colors.inactive} />
                            <Text style={accountStyles.inboxEmptyText}>
                                {errorMessage ?? "No messages yet. We'll let you know here when you win a challenge."}
                            </Text>
                        </View>
                    )
                }
                renderItem={({item}) => {
                    const isUnread = !item.readAt;
                    return (
                        <Pressable
                            style={[accountStyles.inboxItem, isUnread && accountStyles.inboxItemUnread]}
                            onPress={() => handleOpen(item)}
                            accessibilityRole="button"
                            accessibilityLabel={`${isUnread ? 'Unread. ' : ''}${item.title}. ${item.body}`}
                        >
                            <View style={accountStyles.inboxIcon}>
                                <Ionicons
                                    name={item.type === 'challenge_won' ? 'trophy' : 'notifications'}
                                    size={20}
                                    color={theme.colors.text}
                                />
                            </View>
                            <View style={accountStyles.inboxItemBody}>
                                <Text style={[accountStyles.inboxItemTitle, isUnread && accountStyles.inboxItemTitleUnread]}>{item.title}</Text>
                                <Text style={accountStyles.inboxItemText}>{item.body}</Text>
                                <Text style={accountStyles.inboxItemDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                            </View>
                            {isUnread && <View style={accountStyles.unreadDot} />}
                        </Pressable>
                    );
                }}
            />
        </SafeAreaView>
    );
}