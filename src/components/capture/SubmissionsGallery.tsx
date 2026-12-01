// SUBMISSIONS GALLERY
// Full-screen popup showing a grid of every photo and video the user has submitted.
// Opened from the gallery button on the Capture screen.

// KEY IMPORTS
import {useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Modal, Pressable, Text, View} from 'react-native';
import {SafeAreaView, SafeAreaProvider} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
// expo-image, not React Native's Image: this grid loads full-size remote photos,
// and expo-image gives us disk caching and better memory behaviour for free
import {Image} from 'expo-image';
// Internal imports
import {theme} from '@/constants/theme';
import {galleryStyles} from '@/constants/styles';
import {fetchMySubmissions, type Submission} from '@/lib/photos';
import VideoTile from '@/components/capture/VideoTile';


// MAIN FUNCTION
export default function SubmissionsGallery({visible, onClose}: {visible: boolean, onClose: () => void}) {
    const {colors} = theme;
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string|null>(null);

    // LOAD PHOTOS EACH TIME THE GALLERY OPENS
    useEffect(function loadWhenOpened() {
        // Nothing to load while the gallery is closed
        if (!visible) {
            return;
        }

        async function loadSubmissions() {
            // Step 1: Show the spinner and clear any old error
            setIsLoading(true);
            setErrorMessage(null);
            try {
                // Step 2: Fetch this user's submissions from Supabase
                const result = await fetchMySubmissions();
                setSubmissions(result);
            } catch (err) {
                // Step 3: If it fails, show a message instead of the grid
                console.error("Could not load submissions: ", err);
                setErrorMessage('Could not load your submissions. Check your connection and try again.');
            } finally {
                // Step 4: Hide the spinner either way
                setIsLoading(false);
            }
        }
        loadSubmissions();
    }, [visible]);

    // Each tile is identified by its submission id
    function getSubmissionKey(item: Submission) {
        return item.id;
    }

    // One tile: the photo (or a play tile for videos) plus the challenge it was entered into
    function renderSubmission({item}: {item: Submission}) {
        // Step 1: Videos get a play tile, photos get the image itself
        let media;
        if (item.mediaType === 'video') {
            media = (
                <View accessible accessibilityLabel={`Video submitted to ${item.challengeTitle}`}>
                    <VideoTile durationMs={item.durationMs} style={galleryStyles.image} />
                </View>
            );
        } else {
            media = (
                <Image
                    source={{uri: item.imageUrl}}
                    style={galleryStyles.image}
                    contentFit="cover"
                    accessibilityLabel={`Photo submitted to ${item.challengeTitle}`}
                />
            );
        }

        // Step 2: Put the challenge's name underneath
        return (
            <View style={galleryStyles.tile}>
                {media}
                <Text style={galleryStyles.caption} numberOfLines={2}>{item.challengeTitle}</Text>
            </View>
        );
    }

    // The body: a spinner, an error, an empty message, or the grid
    let body;
    if (isLoading) {
        body = <ActivityIndicator style={galleryStyles.centered} color={colors.active} />;
    } else if (errorMessage) {
        body = <Text style={[galleryStyles.centered, galleryStyles.message]}>{errorMessage}</Text>;
    } else if (submissions.length === 0) {
        body = <Text style={[galleryStyles.centered, galleryStyles.message]}>Nothing submitted yet. Enter a challenge to see your photos and videos here!</Text>;
    } else {
        body = (
            <FlatList
                data={submissions}
                keyExtractor={getSubmissionKey}
                numColumns={2}
                contentContainerStyle={galleryStyles.grid}
                columnWrapperStyle={galleryStyles.row}
                renderItem={renderSubmission}
            />
        );
    }

    // RENDER
    return(
        <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaProvider>
                <SafeAreaView style={galleryStyles.safe}>

                    {/* Step 1: Header: title and close button */}
                    <View style={galleryStyles.header}>
                        <Text style={galleryStyles.title}>My Submissions</Text>
                        <Pressable onPress={onClose} accessibilityLabel="Close gallery" hitSlop={12}>
                            <Ionicons name="close" size={28} color={colors.text} />
                        </Pressable>
                    </View>

                    {/* Step 2: Body: spinner, error, empty message, or the photo grid */}
                    {body}
                </SafeAreaView>
            </SafeAreaProvider>
        </Modal>
    )
}
