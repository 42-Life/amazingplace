// LINK ROW
// One tappable row inside an account card: icon, title, optional subtitle, optional count pill, and an arrow.
// Used for Notifications, My photos and My challenges, so they all look and behave alike.

// KEY IMPORTS
import type {ComponentProps} from 'react';
import {Pressable, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {accountStyles as a} from '@/constants/styles';

type Props = {
    icon: ComponentProps<typeof Ionicons>['name'];
    title: string;
    subtitle?: string;
    badge?: number;                     // red count pill; hidden when 0 or missing
    onPress: () => void;
    accessibilityLabel?: string;        // defaults to the title
    isFirst?: boolean;                  // the first row in a card has no divider above it
};

export default function LinkRow({icon, title, subtitle, badge, onPress, accessibilityLabel, isFirst}: Props) {
    return (
        <Pressable
            style={[a.row, !isFirst && a.rowDivider]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? title}
        >
            <Ionicons name={icon} size={22} color={theme.colors.text} />
            <View style={a.rowBody}>
                <Text style={a.rowTitle}>{title}</Text>
                {subtitle && <Text style={a.rowSubtitle}>{subtitle}</Text>}
            </View>
            {!!badge && badge > 0 && (
                <View style={a.badge}>
                    <Text style={a.badgeText}>{badge > 99 ? '99+' : badge}</Text>
                </View>
            )}
            <Ionicons name="chevron-forward" size={20} color={theme.colors.inactive} />
        </Pressable>
    );
}