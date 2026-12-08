// PERMISSIONS SECTION
// Shows whether the app may use location, camera and microphone, and lets the user change that.
// An app can ask for a permission only once on iPhone. After that, the only way to change it is the
// Settings app, so those rows send the user there. The status refreshes when they come back.

// KEY IMPORTS
import {useEffect, useState, type ComponentProps} from 'react';
import {AppState, Linking, Pressable, Text, View} from 'react-native';
import {Camera} from 'expo-camera';
import * as Location from 'expo-location';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {accountStyles} from '@/constants/styles';

type PermissionState = {status: string; canAskAgain: boolean};

type PermissionConfig = {
    key: string;
    label: string;
    why: string;                                          // shown under the name
    icon: ComponentProps<typeof Ionicons>['name'];
    get: () => Promise<PermissionState>;                  // read the current answer (never shows a prompt)
    request: () => Promise<PermissionState>;              // show the OS prompt
};

// One entry per permission the app uses. Add a new one here and it appears on screen.
const PERMISSIONS: PermissionConfig[] = [
    {
        key: 'location', label: 'Location', icon: 'location-outline',
        why: 'Centres the map on you and unlocks challenges near you.',
        get: Location.getForegroundPermissionsAsync,
        request: Location.requestForegroundPermissionsAsync,
    },
    {
        key: 'camera', label: 'Camera', icon: 'camera-outline',
        why: 'Lets you take photos and videos for challenges.',
        get: Camera.getCameraPermissionsAsync,
        request: Camera.requestCameraPermissionsAsync,
    },
    {
        key: 'microphone', label: 'Microphone', icon: 'mic-outline',
        why: 'Records sound when you film a video entry.',
        get: Camera.getMicrophonePermissionsAsync,
        request: Camera.requestMicrophonePermissionsAsync,
    },
];

type Props = {
    hideHint?: boolean;     // the onboarding tutorial leaves out the "how to turn it off" note
};

// Read every permission's current answer. One that can't be read is left out (and shows as "Not asked yet").
async function readAllPermissions(): Promise<Record<string, PermissionState>> {
    const entries = await Promise.all(PERMISSIONS.map(async (p) => {
        try {
            return [p.key, await p.get()] as const;
        } catch (err) {
            console.error(`Could not read ${p.key} permission: `, err);
            return null;
        }
    }));
    return Object.fromEntries(entries.filter((e): e is readonly [string, PermissionState] => e !== null));
}

export default function PermissionsSection({hideHint}: Props) {
    const [states, setStates] = useState<Record<string, PermissionState>>({});

    // Read on open, and again whenever the app returns from the Settings app.
    //   `active` stops a read that finishes after the section has closed from updating it.
    useEffect(() => {
        let active = true;
        const refresh = () => readAllPermissions().then((next) => {
            if (active) setStates(next);
        });
        refresh();
        const sub = AppState.addEventListener('change', (state) => {
            if (state === 'active') refresh();
        });
        return () => {
            active = false;
            sub.remove();
        };
    }, []);

    // Allow (shows the prompt) or Manage / Open Settings (jumps to the Settings app)
    async function handlePress(p: PermissionConfig) {
        const current = states[p.key];
        const mustUseSettings = current?.status === 'granted' || (current?.status === 'denied' && !current.canAskAgain);

        if (mustUseSettings) {
            Linking.openSettings().catch((err) => console.error("Could not open settings: ", err));
            return;
        }

        try {
            const next = await p.request();
            setStates((cur) => ({...cur, [p.key]: next}));
        } catch (err) {
            console.error(`Could not request ${p.key} permission: `, err);
        }
    }

    return (
        <View>
            <View style={accountStyles.card}>
                {PERMISSIONS.map((p, index) => {
                    const state = states[p.key];
                    const isGranted = state?.status === 'granted';
                    const isBlocked = state?.status === 'denied' && !state.canAskAgain;

                    const statusText = isGranted ? 'Allowed' : state?.status === 'denied' ? 'Not allowed' : 'Not asked yet';
                    const buttonText = isGranted ? 'Manage' : isBlocked ? 'Open Settings' : 'Allow';

                    return (
                        <View key={p.key} style={[accountStyles.row, index > 0 && accountStyles.rowDivider]}>
                            <Ionicons name={p.icon} size={22} color={theme.colors.text} />
                            <View style={accountStyles.rowBody}>
                                <Text style={accountStyles.rowTitle}>{p.label} · {statusText}</Text>
                                <Text style={accountStyles.rowSubtitle}>{p.why}</Text>
                            </View>
                            <Pressable
                                style={accountStyles.rowAction}
                                onPress={() => handlePress(p)}
                                accessibilityRole="button"
                                accessibilityLabel={`${buttonText} ${p.label} permission`}
                            >
                                <Text style={accountStyles.rowActionText}>{buttonText}</Text>
                            </Pressable>
                        </View>
                    );
                })}
            </View>
            {!hideHint && <Text style={accountStyles.hint}>To turn a permission off, use Manage. iPhone only allows that in Settings.</Text>}
        </View>
    );
}