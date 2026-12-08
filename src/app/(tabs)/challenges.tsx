// MANAGE SCREEN
// The "Create" tab: the creator's dashboard (src/components/ChallengeDashboard.tsx), with their
// challenges and the ways to make a new one.
import {View} from 'react-native';
import ChallengeDashboard from '@/components/ChallengeDashboard';
import {challengeListStyles as styles} from '@/constants/styles';

export default function ManageScreen() {
    return (
        <View style={styles.fill}>
            <ChallengeDashboard />
        </View>
    );
}
