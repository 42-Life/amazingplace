// VICTORIES SCREEN
// Every prize this user has been awarded: what it was worth, where it was won, and whether it
// has been paid. Opened from the Victories row on the Account screen.
// Tapping one opens its own page (src/app/victory/[id].tsx).
//
// Amounts come from the ledger rather than from the live pots, so a figure shown here is the
// figure the user was told when they won, even if votes or refunds have moved since.
//
// Nothing is paid out yet, which the note at the top says plainly. Free challenges are listed
// too, at $0: winning one is still a win, and leaving it out would make the count here disagree
// with "Won" on the Account screen.

// KEY IMPORTS
import {useCallback, useState} from 'react';
import {FlatList, Pressable, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {router, useFocusEffect} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {accountStyles, screenShellStyles, winningsStyles as styles} from '@/constants/styles';
import {fetchMyWinnings} from '@/lib/winnings';
import {formatPrice} from '@/utils/price';
import type {Winning} from '@/constants/types';

// MAIN FUNCTION
export default function WinningsScreen() {
    // STEP 1: Establish state management
    const [items, setItems] = useState<Winning[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // STEP 2: Calculate total money won, to be displayed
    // Only paid challenges contribute money, so the total can be 0 with rows on screen
    const totalCents = items.reduce((sum, item) => sum + item.amountCents, 0);

    // STEP 3: Load the winnings. Run each time the screen comes into view, and on pull-to-refresh
    const load = useCallback(async (isPullToRefresh = false) => {
        if (isPullToRefresh) setIsRefreshing(true);
        setErrorMessage(null);
        try {
            setItems(await fetchMyWinnings());
        } catch (err) {
            console.error('Could not load winnings: ', err);
            setErrorMessage('Could not load your winnings. Pull down to try again.');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    // STEP 4: Ensures load runs every time the screen comes into view
    useFocusEffect(useCallback(() => {load();}, [load]));

    // Back button
    // Leaves the screen. Falls back to the account tab if there is nothing to go back to.
    const handleBack = () => {
        if (router.canGoBack()) router.back();
        else router.replace('/account');
    };

    // Step 6: Render element
    return (
        <SafeAreaView style={screenShellStyles.safe} edges={['top']}>
            {/* HEADER: back and title (reuses the inbox header, so the two screens match) */}
            <View style={accountStyles.inboxHeader}>
                <Pressable style={accountStyles.inboxBack} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Back">
                    <Ionicons name="chevron-back" size={26} color={theme.colors.text} />
                </Pressable>
                <Text style={accountStyles.inboxTitle}>Victories</Text>
            </View>

            <FlatList
                data={items}
                keyExtractor={(item) => item.challengeId}
                contentContainerStyle={styles.list}
                refreshing={isRefreshing}
                onRefresh={() => load(true)}
                ItemSeparatorComponent={() => <View style={accountStyles.inboxSeparator} />}
                // The total and the disclaimer scroll with the list rather than sitting above it,
                // so a long list isn't squeezed into whatever height is left over
                ListHeaderComponent={items.length === 0 ? undefined : (
                    <>
                        <View style={styles.summary}>
                            <View style={styles.summaryCell}>
                                <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                                    {formatPrice(totalCents)}
                                </Text>
                                <Text style={styles.summaryLabel}>Won</Text>
                            </View>
                            <View style={[styles.summaryCell, styles.summaryCellDivider]}>
                                <Text style={styles.summaryValue}>{items.length}</Text>
                                <Text style={styles.summaryLabel}>{items.length === 1 ? 'Challenge' : 'Challenges'}</Text>
                            </View>
                        </View>
                        <Text style={styles.disclaimer}>
                            A challenge’s prize is its entry fees, shared between everyone who tied for the
                            most votes. Payouts aren’t automatic yet, so these are what you’re owed rather
                            than what has been sent.
                        </Text>
                    </>
                )}
                ListEmptyComponent={
                    isLoading ? undefined : (
                        <View style={styles.empty}>
                            <Ionicons name="cash-outline" size={40} color={theme.colors.inactive} />
                            <Text style={styles.emptyText}>
                                {errorMessage ?? 'Nothing won yet. Win a paid challenge and its entry fees land here.'}
                            </Text>
                        </View>
                    )
                }
                renderItem={({item}) => {
                    const isFree = item.amountCents === 0;

                    // The line under the title: where it was won, and how the amount was arrived at
                    const place = item.locationName ?? null;
                    const split = item.winnerCount > 1
                        ? `${formatPrice(item.potCents)} pot split ${item.winnerCount} ways`
                        : null;
                    const meta = [place, split, new Date(item.awardedAt).toLocaleDateString()]
                        .filter(Boolean).join(' · ');

                    return (
                        <Pressable
                            style={styles.item}
                            onPress={() => router.push({pathname: '/victory/[id]', params: {id: item.challengeId}})}
                            accessibilityRole="button"
                            accessibilityLabel={`${item.challengeTitle}, ${isFree ? 'no prize money' : formatPrice(item.amountCents)}, ${item.status === 'paid' ? 'paid' : 'pending payout'}`}
                        >
                            <View style={styles.itemIcon}>
                                <Ionicons name="trophy" size={20} color={theme.colors.warning} />
                            </View>
                            <View style={styles.itemBody}>
                                <Text style={styles.itemTitle}>{item.challengeTitle}</Text>
                                <Text style={styles.itemMeta}>{meta}</Text>
                                <Text style={styles.itemMeta}>
                                    {isFree
                                        ? 'Free challenge — no prize money'
                                        : item.status === 'paid'
                                            ? <Text style={styles.statusPaid}>Paid</Text>
                                            : 'Pending payout'}
                                </Text>
                            </View>
                            <Text style={[styles.itemAmount, isFree && styles.itemAmountFree]}>
                                {formatPrice(item.amountCents)}
                            </Text>
                            <Ionicons name="chevron-forward" size={20} color={theme.colors.inactive} />
                        </Pressable>
                    );
                }}
            />
        </SafeAreaView>
    );
}
