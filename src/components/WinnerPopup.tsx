// WINNER POPUP
// The congratulations a winner meets when they next open the app. Shown over whatever screen
// they land on, from the root layout, so it can't be missed by going straight to a tab.
//
// What it says depends on the challenge:
//   - paid, won outright: the prize in full
//   - paid, votes tied: this winner's share, and who they're sharing with
//   - free: the trophy alone, because a free challenge has no pot to win
//
// Dismissing marks the message read, which also clears the dot on the Account tab. The same
// message stays in the inbox either way, so nothing here is the only copy.

// KEY IMPORTS
import {Modal, Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {winnerPopupStyles as styles} from '@/constants/styles';
import {formatPrice} from '@/utils/price';
import type {PendingWin} from '@/hooks/use-pending-wins';

type Props = {
    win: PendingWin | null;      // null when there's nothing to announce, which hides the popup
    onDismiss: () => void;
    onViewChallenge: (challengeId: string) => void;
};

export default function WinnerPopup({win, onDismiss, onViewChallenge}: Props) {
    const {colors} = theme;

    // Nothing won: render nothing at all, rather than an invisible Modal
    if (!win) return null;

    const {notification, winning} = win;
    const prizeCents = winning?.amountCents ?? 0;

    // The line under the amount. A shared pot is explained, because "$7.50" out of a $22.50
    // challenge otherwise looks like a mistake.
    let prizeNote = 'Your entry took the top spot.';
    if (winning && prizeCents > 0) {
        prizeNote = winning.winnerCount > 1
            ? `Your votes tied, so the ${formatPrice(winning.potCents)} pot is split ${winning.winnerCount} ways.`
            : 'The whole pot is yours.';
    }

    // Where the win happened: the creator's name for the spot, if they gave one
    const spotName = winning?.locationName ?? null;

    const viewChallenge = () => {
        // Dismiss first, so the popup isn't still sitting over the challenge we navigate to
        onDismiss();
        if (notification.challengeId) onViewChallenge(notification.challengeId);
    };

    return (
        <Modal visible transparent animationType="fade" onRequestClose={onDismiss}>
            {/* The dimmed backdrop. Tapping it closes the popup, the same as Close. */}
            <Pressable style={styles.backdrop} onPress={onDismiss} accessibilityLabel="Dismiss" accessibilityRole="button">
                {/* onPress with no handler stops a tap on the card itself reaching the backdrop
                    behind it, which would close the popup the moment anyone touched it */}
                <Pressable style={styles.card} onPress={() => {}} accessibilityRole="none">
                    <View style={styles.trophy}>
                        <Ionicons name="trophy" size={44} color={colors.whiteText} />
                    </View>

                    <Text style={styles.title}>You won!</Text>
                    <Text style={styles.challengeTitle}>{winning?.challengeTitle ?? 'a challenge'}</Text>
                    {spotName && (
                        <View style={styles.spotRow}>
                            <Ionicons name="location" size={14} color={colors.active} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
                            <Text style={styles.spotName}>{spotName}</Text>
                        </View>
                    )}

                    {/* The money, when there is any. A free challenge shows the message text
                        instead, so the popup never displays a hollow "$0.00". */}
                    {prizeCents > 0 ? (
                        <>
                            <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                                {formatPrice(prizeCents)}
                            </Text>
                            <Text style={styles.note}>{prizeNote}</Text>
                            {/* Said plainly, so nobody waits on a transfer that isn't coming yet */}
                            <View style={styles.pendingPill}>
                                <Ionicons name="time-outline" size={14} color={colors.warning} />
                                <Text style={styles.pendingText}>Pending payout</Text>
                            </View>
                        </>
                    ) : (
                        <Text style={styles.note}>{notification.body}</Text>
                    )}

                    <View style={styles.actions}>
                        {notification.challengeId && (
                            <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={viewChallenge}>
                                <Text style={styles.primaryButtonText}>View challenge</Text>
                            </Pressable>
                        )}
                        <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={onDismiss}>
                            <Text style={styles.secondaryButtonText}>Close</Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}
