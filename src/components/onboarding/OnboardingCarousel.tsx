// ONBOARDING CAROUSEL
// The first-time tutorial: a few swipeable cards on how Amazing Place works, ending with
// the permission requests. Shown right after sign-up (see src/app/_layout.tsx) and again
// from "How Amazing Place works" on the Account page (see src/app/how-it-works.tsx).

// KEY IMPORTS
import {useRef, useState, type ComponentProps} from 'react';
import {Pressable, ScrollView, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {onboardingStyles as styles} from '@/constants/styles';
import PermissionsSection from '@/components/account/PermissionsSection';

type Slide = {
    key: string;
    icon: ComponentProps<typeof Ionicons>['name'];
    color: string;              // background of the icon circle
    title: string;
    body: string;
    showPermissions?: boolean;  // the last card also lists the permission buttons
};

// One entry per card, in order. Add, remove or reword cards here.
const SLIDES: Slide[] = [
    {
        key: 'welcome', icon: 'sparkles', color: theme.colors.active,
        title: 'Welcome to Amazing Place',
        body: 'Challenges hidden in real places around you. Go there, capture the moment, and see whose entry everyone loves most.',
    },
    {
        key: 'explore', icon: 'map', color: theme.colors.secondary,
        title: 'Find a challenge',
        body: 'The Explore tab shows challenges on a map. Tap a pin to see what it asks for, when it runs, and how close you need to be.',
    },
    {
        key: 'capture', icon: 'camera', color: theme.colors.active,
        title: 'Go there and capture it',
        body: 'Entries only count from inside the challenge area, so head to the spot and take your photo or video right there in the app.',
    },
    {
        key: 'vote', icon: 'trophy', color: theme.colors.secondary,
        title: 'Vote and win',
        body: 'When entries close, voting opens and you get one vote per challenge. The top-voted entry wins, and the winner gets a notification.',
    },
    {
        key: 'create', icon: 'add-circle', color: theme.colors.active,
        title: 'Make your own',
        body: 'Use the Create tab to set up a challenge of your own, or tap "Give me a challenge" for a ready-made idea.',
    },
    {
        key: 'permissions', icon: 'shield-checkmark', color: theme.colors.secondary,
        title: 'One last thing',
        body: 'Allow these so the map can find challenges near you and you can capture entries. You can change them any time on the Account page.',
        showPermissions: true,
    },
];

type Props = {
    onDone: () => void;         // called by Get started on the last card, and by Skip
};

// MAIN FUNCTION
export default function OnboardingCarousel({onDone}: Props) {
    const {width} = useWindowDimensions();
    const scrollRef = useRef<ScrollViewInstance>(null);
    const [page, setPage] = useState(0);

    const isLast = page === SLIDES.length - 1;

    // Keep the dots in step with swiping. onScroll (not onMomentumScrollEnd) so it works on web too.
    function handleScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
        const next = Math.round(e.nativeEvent.contentOffset.x / width);
        if (next !== page && next >= 0 && next < SLIDES.length) setPage(next);
    }

    // Next button: slide to the following card, or finish on the last one
    function handleNext() {
        if (isLast) {
            onDone();
            return;
        }
        scrollRef.current?.scrollTo({x: (page + 1) * width, animated: true});
        setPage(page + 1);
    }

    return (
        <SafeAreaView style={styles.safe}>
            {/* 1. SKIP: hidden on the last card, where Get started does the same thing.
                It keeps its space so the cards don't jump when it disappears. */}
            <View style={styles.header}>
                <Pressable
                    onPress={onDone}
                    disabled={isLast}
                    style={[styles.skip, isLast && styles.hidden]}
                    accessibilityRole="button"
                    accessibilityLabel="Skip tutorial"
                    accessibilityElementsHidden={isLast}
                    importantForAccessibility={isLast ? 'no-hide-descendants' : 'auto'}
                >
                    <Text style={styles.skipText}>Skip</Text>
                </Pressable>
            </View>

            {/* 2. CARDS: one screen-wide page each */}
            <ScrollView
                ref={scrollRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                style={styles.pager}
            >
                {SLIDES.map((slide) => (
                    <ScrollView
                        key={slide.key}
                        style={{width}}
                        contentContainerStyle={styles.slide}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={[styles.iconCircle, {backgroundColor: slide.color}]}>
                            <Ionicons name={slide.icon} size={56} color={theme.colors.whiteText} />
                        </View>
                        <Text style={styles.title} accessibilityRole="header">{slide.title}</Text>
                        <Text style={styles.body}>{slide.body}</Text>
                        {slide.showPermissions && (
                            <View style={styles.permissions}>
                                <PermissionsSection hideHint />
                            </View>
                        )}
                    </ScrollView>
                ))}
            </ScrollView>

            {/* 3. FOOTER: page dots and the Next / Get started button */}
            <View style={styles.footer}>
                <View
                    style={styles.dots}
                    accessible
                    accessibilityLabel={`Page ${page + 1} of ${SLIDES.length}`}
                >
                    {SLIDES.map((slide, i) => (
                        <View key={slide.key} style={[styles.dot, i === page && styles.dotActive]} />
                    ))}
                </View>
                <Pressable
                    style={({pressed}) => [styles.button, pressed && styles.buttonPressed]}
                    onPress={handleNext}
                    accessibilityRole="button"
                >
                    <Text style={styles.buttonText}>{isLast ? 'Get started' : 'Next'}</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );
}
