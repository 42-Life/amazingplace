// RANGE SLIDER
// A slider with two handles, for choosing a lowest and a highest value from a list of steps.
// It works in step numbers (0, 1, 2...), so the steps don't have to be evenly spaced in value:
// the caller decides what each step means (see the price steps in lib/challenge-filters.ts).
// Built from core React Native, so it adds no dependency.

// KEY IMPORTS
import {useLayoutEffect, useState} from 'react';
import {PanResponder, View, type LayoutChangeEvent, type PanResponderInstance} from 'react-native';
// Internal imports
import {rangeSliderStyles as styles} from '@/constants/styles';
import type {RangeSliderProps} from '@/constants/types';

// Size of each handle's touch area. Finger-sized, even though the visible circle is smaller.
// (rangeSliderStyles.track uses half of this as its left and right margin: keep them in step.)
const THUMB_SIZE = 44;

// The two handles can't sit on the same step, so the one underneath is never hidden and can always be grabbed
const MIN_GAP_STEPS = 1;

type Thumb = 'min' | 'max';

// What the drag handlers need to know. They read it through getLatest so the handlers,
// which are created only once, always see the latest values rather than the ones from the first render.
type Latest = {
    minIndex: number;
    maxIndex: number;
    stepCount: number;
    width: number;
    disabled: boolean;
    onChange: (minIndex: number, maxIndex: number) => void;
};

// DRAG HANDLER FOR ONE HANDLE
function createThumbResponder(thumb: Thumb, getLatest: () => Latest): PanResponderInstance {
    // The step this handle was on when the finger went down. Only this handle's drag uses it.
    let dragStart = 0;

    return PanResponder.create({
        // STEP 1: Take over the touch as soon as a finger lands on the handle (unless the slider is switched off)
        onStartShouldSetPanResponder: () => !getLatest().disabled,
        onMoveShouldSetPanResponder: () => !getLatest().disabled,
        // The modal scrolls up and down, so don't let it steal the touch part-way through a drag
        onPanResponderTerminationRequest: () => false,

        // STEP 2: Remember which step the handle was on when the finger went down
        onPanResponderGrant: () => {
            const {minIndex, maxIndex} = getLatest();
            dragStart = thumb === 'min' ? minIndex : maxIndex;
        },

        // STEP 3: As the finger moves, work out which step is nearest, and keep the handles apart
        onPanResponderMove: (_event, gesture) => {
            const {minIndex, maxIndex, stepCount, width, onChange} = getLatest();
            const stepWidth = Math.max(width - THUMB_SIZE, 1) / Math.max(stepCount - 1, 1);
            const target = Math.round(dragStart + gesture.dx / stepWidth);

            if (thumb === 'min') {
                const next = Math.max(0, Math.min(target, maxIndex - MIN_GAP_STEPS));
                if (next !== minIndex) onChange(next, maxIndex);
            } else {
                const next = Math.min(stepCount - 1, Math.max(target, minIndex + MIN_GAP_STEPS));
                if (next !== maxIndex) onChange(minIndex, next);
            }
        },
    });
}


// BOTH HANDLES, WITH THE LATEST VALUES THEY READ
// Made once per slider. update() swaps in the newest props after every render.
function createSlider(initial: Latest) {
    let latest = initial;
    const getLatest = () => latest;
    return {
        responders: {
            min: createThumbResponder('min', getLatest),
            max: createThumbResponder('max', getLatest),
        },
        update(next: Latest) {
            latest = next;
        },
    };
}


// MAIN FUNCTION
export default function RangeSlider({minIndex, maxIndex, stepCount, onChange, getLabel, minThumbLabel, maxThumbLabel, disabled = false}: RangeSliderProps) {
    // STEP 1: How wide the slider is on screen (measured once it has been drawn)
    const [width, setWidth] = useState(0);

    // STEP 2: Keep the latest values where the drag handlers can see them, and make one handler per handle
    //   The values are swapped in after each render rather than during it, since a render must not
    //   change anything outside itself. useLayoutEffect, not useEffect, so they're current before the next touch.
    const [slider] = useState(() => createSlider({minIndex, maxIndex, stepCount, width, disabled, onChange}));
    useLayoutEffect(() => {
        slider.update({minIndex, maxIndex, stepCount, width, disabled, onChange});
    });
    const responders = slider.responders;

    // STEP 3: Where each step sits across the slider
    //   The handles' centres can't go right to the edges (half a handle would hang off), so the
    //   usable track is the width minus one handle, starting half a handle in. Step i sits
    //   i / lastIndex of the way along it: step 0 at the left end, the last step at the right.
    const lastIndex = Math.max(stepCount - 1, 1);
    const usableWidth = Math.max(width - THUMB_SIZE, 1);
    const positionOf = (index: number) => THUMB_SIZE / 2 + (index / lastIndex) * usableWidth;

    // STEP 4: For screen readers, which can't drag: "increment" and "decrement" move a handle one step
    const nudge = (thumb: Thumb, delta: number) => {
        if (disabled) return;
        if (thumb === 'min') {
            const next = Math.max(0, Math.min(minIndex + delta, maxIndex - MIN_GAP_STEPS));
            if (next !== minIndex) onChange(next, maxIndex);
        } else {
            const next = Math.min(stepCount - 1, Math.max(maxIndex + delta, minIndex + MIN_GAP_STEPS));
            if (next !== maxIndex) onChange(minIndex, next);
        }
    };

    // STEP 5: One handle. The low handle goes on top once the pair is in the right half,
    //   so whichever handle has room to move can always be grabbed.
    const minOnTop = minIndex > lastIndex / 2;
    const renderThumb = (thumb: Thumb) => {
        const index = thumb === 'min' ? minIndex : maxIndex;
        const onTop = thumb === 'min' ? minOnTop : !minOnTop;
        return (
            <View
                {...responders[thumb].panHandlers}
                style={[styles.thumbHit, {left: positionOf(index) - THUMB_SIZE / 2, zIndex: onTop ? 2 : 1}]}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={thumb === 'min' ? minThumbLabel : maxThumbLabel}
                accessibilityValue={{text: getLabel(index)}}
                accessibilityState={{disabled}}
                accessibilityActions={[{name: 'increment'}, {name: 'decrement'}]}
                onAccessibilityAction={(event) => nudge(thumb, event.nativeEvent.actionName === 'increment' ? 1 : -1)}
            >
                <View style={styles.thumb} />
            </View>
        );
    };

    return (
        <View style={[styles.container, disabled && styles.disabled]} onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}>
            {/* The grey track, with the stretch between the two handles filled in */}
            <View style={styles.track} />
            {width > 0 && (
                <>
                    <View style={[styles.range, {left: positionOf(minIndex), width: positionOf(maxIndex) - positionOf(minIndex)}]} />
                    {renderThumb('min')}
                    {renderThumb('max')}
                </>
            )}
        </View>
    );
}