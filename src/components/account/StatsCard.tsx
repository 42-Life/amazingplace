// STATS CARD
// Challenges the user has entered and won, and what those wins were worth. Reloads each time
// the Account tab comes into view, so the numbers are fresh after the user enters something.
//
// "Money won" is what has been awarded, not what has been received: nothing is paid out yet.
// The Victories screen is where that gets spelled out, row by row.

// KEY IMPORTS
import { accountStyles } from '@/constants/styles';
import type { AccountStats } from '@/constants/types';
import { fetchMyStats } from '@/lib/accounts';
import { formatPrice } from '@/utils/price';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';

export default function StatsCard() {
    const [stats, setStats] = useState<AccountStats | null>(null);

    useFocusEffect(
        useCallback(() => {
            let isActive = true;
            fetchMyStats()
                .then((s) => {if (isActive) setStats(s);})
                .catch((err) => console.error("Could not load stats: ", err));
            return () => {isActive = false;};
        }, [])
    );

    // A dash until the numbers arrive, so a zero never looks like a real result
    const entered = stats ? String(stats.challengesEntered) : '—';
    const won = stats ? String(stats.challengesWon) : '—';
    const money = stats ? formatPrice(stats.moneyWonCents) : '—';

    // Three cells now, so "$1,250.00" has to be allowed to shrink rather than wrap or clip
    return (
        <View style={[accountStyles.card, accountStyles.statsRow]}>
            <View style={accountStyles.statCell}>
                <Text style={accountStyles.statValue}>{entered}</Text>
                <Text style={accountStyles.statLabel}>Entered</Text>
            </View>
            <View style={[accountStyles.statCell, accountStyles.statCellDivider]}>
                <Text style={accountStyles.statValue}>{won}</Text>
                <Text style={accountStyles.statLabel}>Won</Text>
            </View>
            <View style={[accountStyles.statCell, accountStyles.statCellDivider]}>
                <Text style={accountStyles.statValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{money}</Text>
                <Text style={accountStyles.statLabel}>Winnings</Text>
            </View>
        </View>
    );
}