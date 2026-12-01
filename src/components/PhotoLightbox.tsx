// PHOTO LIGHTBOX
// Shows one photo large on a dark backdrop, with an X in the corner to close it.
// Used on the review step to enlarge the challenge's preview photo.

// KEY IMPORTS
import {Ionicons} from '@expo/vector-icons';
import {Image} from 'expo-image';
import {Modal, Pressable, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
// Internal imports
import {photoLightboxStyles as styles} from '@/constants/styles';
import {theme} from '@/constants/theme';
import type {PhotoLightboxProps} from '@/constants/types';


// MAIN FUNCTION
export default function PhotoLightbox({uri, visible, onClose}: PhotoLightboxProps) {
    return (
        // STEP 1: A full-screen popup. onRequestClose makes the Android back button close it too
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={styles.backdrop}>
                {/* STEP 2: Keep everything clear of the notch and home bar */}
                <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
                    {/* STEP 3: The X, top right */}
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Close photo"
                        onPress={onClose}
                        style={({pressed}) => [styles.close, pressed && styles.pressed]}
                    >
                        <Ionicons name="close" size={26} color={theme.colors.whiteText} />
                    </Pressable>

                    {/* STEP 4: The photo, as large as fits without cropping */}
                    <Image
                        source={{uri}}
                        style={styles.image}
                        contentFit="contain"
                        accessibilityLabel="Preview photo, enlarged"
                    />
                </SafeAreaView>
            </View>
        </Modal>
    );
}