// STATS CARD
// Challenges the user has entered and won. Reloads each time the Account tab comes into view,
// so the numbers are fresh after the user enters something.

// KEY IMPORTS
import {useCallback, useState} from 'react';
import {Text, View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {accountStyles} from '@/constants/styles';
import {fetchMyStats} from '@/lib/account-stats';
import type {AccountStats} from '@/constants/types';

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
        </View>
    );
}