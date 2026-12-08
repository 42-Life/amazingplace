// CHALLENGE CARD PAGER
// The card at the bottom of the map for the selected challenge: title, description, preview photo
// and a button into the challenge. Swipe it left or right to move to the next or previous challenge.
//
// The order comes from the Explore screen, which lines challenges up so neighbors are close together
// (see src/utils/challenge-route.ts). The line has two ends and doesn't wrap around, so on the first
// and last cards the swipe just springs back.
//
// HOW IT WORKS
//   `position` says which card is in the middle of the screen: 2 is the third card, 2.5 is halfway
//   between the third and fourth. Each card places itself from that, so moving `position` slides them all.
//   Only the selected card and its two neighbors are drawn, however many challenges there are.
//   Needs a GestureHandlerRootView somewhere above it.

// KEY IMPORTS
import {useLayoutEffect, useRef} from 'react';
import {Pressable, StyleSheet, Text, useWindowDimensions} from 'react-native';
import {Image} from 'expo-image';
import {router} from 'expo-router';
import {GestureDetector, usePanGesture} from 'react-native-gesture-handler';
import Animated, {useAnimatedStyle, useSharedValue, withTiming, type SharedValue} from 'react-native-reanimated';
import {scheduleOnRN} from 'react-native-worklets';
// Internal imports
import {challengeMapMarkersStyles as styles} from '@/constants/styles';
import {theme} from '@/constants/theme';
import type {ChallengeLocation} from '@/constants/types';
import {getPreviewUrl} from '@/lib/challenge-previews';

// Distance from one card to the next, as screen width minus this. Cards are 32 narrower than the
// screen, so 24 leaves an 8 point gap and a sliver of each neighbor showing, hinting at the swipe.
const CARD_SPACING_INSET = 24;

// Sideways movement before a touch counts as a swipe, so taps on the button still work
const SWIPE_START = 12;
// How far (as a share of one card) a swipe must go to change cards. A quick flick counts as further.
const SWIPE_THRESHOLD = 0.3;
const FLICK_SECONDS = 0.15;
// How much the first and last cards give when pulled past the end
const END_RESISTANCE = 0.2;
const SLIDE = {duration: 220};

type PagerProps = {
    challenges: ChallengeLocation[];                    // in swiping order; must include the selected one
    selectedId: string;
    onSelect: (challenge: ChallengeLocation) => void;   // the user swiped to another challenge
};

// MAIN FUNCTION
export default function ChallengeCardPager({challenges, selectedId, onSelect}: PagerProps) {
    const index = Math.max(0, challenges.findIndex((challenge) => challenge.id === selectedId));
    const position = useSharedValue(index);

    // KEEP THE CARDS LINED UP WITH THE SELECTION
    //   Neighboring challenge: slide to it. Anything else (a pin across the map was tapped, or the
    //   list changed around the same challenge): jump, rather than flying past cards that aren't drawn.
    const shownId = useRef(selectedId);
    useLayoutEffect(() => {
        const isSameChallenge = shownId.current === selectedId;
        shownId.current = selectedId;
        const canSlide = !isSameChallenge && Math.abs(position.get() - index) <= 1;
        position.set(canSlide ? withTiming(index, SLIDE) : index);
    }, [index, selectedId, position]);

    const selectIndex = (next: number) => {
        if (next !== index && challenges[next]) onSelect(challenges[next]);
    };

    const firstDrawn = Math.max(0, index - 1);
    return challenges.slice(firstDrawn, index + 2).map((challenge, i) => (
        <ChallengeCard
            key={challenge.id}
            challenge={challenge}
            cardIndex={firstDrawn + i}
            selectedIndex={index}
            count={challenges.length}
            position={position}
            onSelectIndex={selectIndex}
        />
    ));
}

type CardProps = {
    challenge: ChallengeLocation;
    cardIndex: number;                       // where this card is in the line
    selectedIndex: number;                   // which card is selected
    count: number;                           // how many cards there are
    position: SharedValue<number>;
    onSelectIndex: (index: number) => void;
};

// ONE CARD
function ChallengeCard({challenge, cardIndex, selectedIndex, count, position, onSelectIndex}: CardProps) {
    const {colors} = theme;
    const {width} = useWindowDimensions();
    const spacing = width - CARD_SPACING_INSET;
    const isSelected = cardIndex === selectedIndex;
    const lastIndex = count - 1;

    // SWIPE
    //   These callbacks run on the UI thread, so the card follows the finger without waiting for React
    const dragStart = useSharedValue(0);   // the position when this swipe began
    const swipe = usePanGesture({
        activeOffsetX: [-SWIPE_START, SWIPE_START],
        failOffsetY: [-SWIPE_START, SWIPE_START],   // moving up or down first isn't a swipe
        onActivate: () => {
            dragStart.set(position.get());
        },
        onUpdate: (event) => {
            // Finger left = later cards, so subtract. At most one card either way, since only the neighbors are drawn
            const dragged = dragStart.get() - event.translationX / spacing;
            const next = Math.max(selectedIndex - 1, Math.min(selectedIndex + 1, dragged));
            // Past either end, follow the finger only a little
            if (next < 0) position.set(next * END_RESISTANCE);
            else if (next > lastIndex) position.set(lastIndex + (next - lastIndex) * END_RESISTANCE);
            else position.set(next);
        },
        onDeactivate: (event) => {
            // Where the card would end up if it kept moving for a moment, so a quick flick is enough
            const moved = position.get() - selectedIndex - event.velocityX * FLICK_SECONDS / spacing;
            let target = selectedIndex;
            if (!event.canceled && moved > SWIPE_THRESHOLD) target = Math.min(selectedIndex + 1, lastIndex);
            if (!event.canceled && moved < -SWIPE_THRESHOLD) target = Math.max(selectedIndex - 1, 0);
            position.set(withTiming(target, SLIDE));
            if (target !== selectedIndex) scheduleOnRN(onSelectIndex, target);
        },
    });

    const slide = useAnimatedStyle(() => ({transform: [{translateX: (cardIndex - position.get()) * spacing}]}));

    // Only challenges whose creator added a preview photo have one to show
    const previewUrl = getPreviewUrl(challenge.preview_path);

    return (
        <GestureDetector gesture={swipe}>
            <Animated.View
                style={[styles.card, {backgroundColor: colors.background}, slide]}
                collapsable={false}
                // Screen readers only see the selected card
                accessibilityElementsHidden={!isSelected}
                importantForAccessibility={isSelected ? 'auto' : 'no-hide-descendants'}
            >
                {previewUrl ? (
                    <Image
                        source={{uri: previewUrl}}
                        style={styles.cardImage}
                        contentFit="cover"
                        transition={200}
                        accessibilityLabel={`Preview photo for ${challenge.title}`}
                    />
                ) : null}
                {/* Screen readers use swipes themselves, so there the title works like a slider:
                    swipe up or down on it for the next or previous challenge */}
                <Text
                    style={[styles.cardTitle, {color: colors.text}]}
                    accessibilityRole={count > 1 ? 'adjustable' : 'header'}
                    accessibilityValue={count > 1 ? {text: `${cardIndex + 1} of ${count}`} : undefined}
                    accessibilityActions={count > 1 ? [{name: 'increment'}, {name: 'decrement'}] : undefined}
                    onAccessibilityAction={({nativeEvent}) => onSelectIndex(selectedIndex + (nativeEvent.actionName === 'increment' ? 1 : -1))}
                >
                    {challenge.title}
                </Text>
                <Text style={[styles.cardBody, {color: colors.text}]}>{challenge.description}</Text>
                <Pressable
                    style={[styles.button, {backgroundColor: colors.active}]}
                    onPress={() => router.push(`/challenge/${challenge.id}`)}
                    accessibilityRole="button"
                >
                    <Text style={styles.buttonText}>View challenge</Text>
                </Pressable>

                {/* Tapping a neighbor's sliver moves to it, instead of pressing its button */}
                {!isSelected && <Pressable style={StyleSheet.absoluteFill} onPress={() => onSelectIndex(cardIndex)} />}
            </Animated.View>
        </GestureDetector>
    );
}
