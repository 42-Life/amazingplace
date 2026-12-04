// TAB ICON
// A tab bar icon with an optional red dot in its corner (used for unread messages on Account).

// KEY IMPORTS
import type {ComponentProps} from 'react';
import {View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {accountStyles} from '@/constants/styles';

type Props = {
    name: ComponentProps<typeof Ionicons>['name'];
    color: string;
    size: number;
    showDot?: boolean;
};

export default function TabIcon({name, color, size, showDot}: Props) {
    return (
        <View>
            <Ionicons name={name} size={size} color={color} />
            {showDot && <View style={accountStyles.tabDot} accessibilityLabel="Unread messages" />}
        </View>
    );
}