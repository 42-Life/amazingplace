// MY SUBMISSIONS SCREEN
// A grid of every photo and video the user has submitted. Tapping one opens its submission page.
// Opened from the Account screen, and from the gallery button on the photo and video cameras.

// KEY IMPORTS
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// expo-image, not React Native's Image: this grid loads full-size remote photos,
// and expo-image gives us disk caching and better memory behaviour for free
import { Image } from 'expo-image';
// Internal imports
import VideoTile from '@/components/capture/VideoTile';
import { accountStyles, galleryStyles, screenShellStyles } from '@/constants/styles';
import { theme } from '@/constants/theme';
import { fetchMySubmissions, type Submission } from '@/lib/photos';


// MAIN FUNCTION
export default function MySubmissionsScreen() {
    const {colors} = theme;
    const [submissions, setSubmissions] = useState<Submission[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState<string|null>(null);

    // LOAD SUBMISSIONS WHEN THE PAGE OPENS
    useEffect(function loadWhenOpened() {
        async function loadSubmissions() {
            try {
                // Step 1: Fetch this user's submissions from Supabase
                const result = await fetchMySubmissions();
                setSubmissions(result);
            } catch (err) {
                // Step 2: If it fails, show a message instead of the grid
                console.error("Could not load submissions: ", err);
                setErrorMessage('Could not load your submissions. Check your connection and try again.');
            } finally {
                // Step 3: Hide the spinner either way
                setIsLoading(false);
            }
        }
        loadSubmissions();
    }, []);

    // Leaves the screen. Falls back to the account tab if there is nothing to go back to.
    function handleBack() {
        if (router.canGoBack()) router.back();
        else router.replace('/account');
    }

    // Each tile is identified by its submission id
    function getSubmissionKey(item: Submission) {
        return item.id;
    }

    // One tile: the photo (or a play tile for videos) plus the challenge it was entered into
    function renderSubmission({item}: {item: Submission}) {
        // Step 1: Videos get a play tile, photos get the image itself
        let media;
        if (item.mediaType === 'video') {
            media = <VideoTile durationMs={item.durationMs} style={galleryStyles.image} />;
        } else {
            media = <Image source={{uri: item.imageUrl}} style={galleryStyles.image} contentFit="cover" />;
        }

        // Step 2: Put the challenge's name underneath, and open the submission's own page on tap
        return (
            <Pressable
                style={({pressed}) => [galleryStyles.tile, pressed && {opacity: 0.6}]}
                onPress={() => router.push(`/submission/${item.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`${item.mediaType === 'video' ? 'Video' : 'Photo'} submitted to ${item.challengeTitle}`}
            >
                {media}
                <Text style={galleryStyles.caption} numberOfLines={2}>{item.challengeTitle}</Text>
            </Pressable>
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
        <SafeAreaView style={screenShellStyles.safe} edges={['top']}>
            {/* Step 1: Header: back and title (reuses the inbox header, so the screens match) */}
            <View style={accountStyles.inboxHeader}>
                <Pressable style={accountStyles.inboxBack} onPress={handleBack} accessibilityRole="button" accessibilityLabel="Back">
                    <Ionicons name="chevron-back" size={26} color={colors.text} />
                </Pressable>
                <Text style={accountStyles.inboxTitle}>Submissions</Text>
            </View>

            {/* Step 2: Body: spinner, error, empty message, or the photo grid */}
            {body}
        </SafeAreaView>
    )
}
