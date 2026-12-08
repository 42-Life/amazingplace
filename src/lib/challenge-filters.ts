// CHALLENGE FILTERS
// The Explore and Joined tabs' filters (phase, dates, photo/video, categories, price and distance), and the one
// function that applies them all: applyChallengeFilters. Explore's map and list both show its
// result, so they always agree on which challenges match.
// Filtering happens on the phone, on the challenges already loaded, so changing a filter is
// instant and needs no new request.

import type { ChallengeLocation, MediaType, ChallengeTagId } from '@/constants/types';
import { isTakingSubmissions } from '@/lib/challenge-sections';
import { matchesDateFilter, type ChallengeDateFilter } from '@/utils/challenge-dates';

// 'any' means no photo/video filter
export type MediaTypeFilter = 'any' | MediaType;

// 'all' means no phase filter. The other two match the list's sections (see challenge-sections.ts).
export type PhaseFilter = 'all' | 'submission' | 'voting';

// Every filter setting. The submission and voting dates come from ChallengeDateFilter in challenge-dates.ts.

export type ChallengeFilters = ChallengeDateFilter & {
    phase: PhaseFilter;
    mediaType: MediaTypeFilter;
    maxDistanceMiles: number | null;
    tags: ChallengeTagId[];
    freeOnly: boolean;              // true = only challenges with no entry fee (the price range below is then ignored)
    minPriceCents: number;          // lowest entry fee to show. 0 = no minimum, so free challenges are included
    maxPriceCents: number | null;   // highest entry fee to show. null = no maximum
};

// Everything switched off: what the screen starts with, and what "Reset filters" goes back to
export const NO_FILTERS: ChallengeFilters = {
    phase: 'all',
    submissionsBegin: '',
    submissionsEnd: '',
    votingBegins: '',
    votingEnds: '',
    mediaType: 'any',
    maxDistanceMiles: null,
    tags: [],
    freeOnly: false,
    minPriceCents: 0,
    maxPriceCents: null,
};

// The choices offered for "within X miles" (null in the filters means any distance)
export const DISTANCE_OPTIONS_MILES = [1, 5, 10, 25];

const METERS_PER_MILE = 1609.344;

// PRICE SLIDER STEPS
// The slider moves through this list of prices (in cents) instead of a straight line, so cheap prices
// are easy to pick: $0, $0.50, then $1 steps up to $20, then $5 steps up to $50.
// The last step ($50) means "$50 and up": choosing it for the highest price removes the upper limit.
// To change how high the slider goes, change this list (nothing else needs to change).
const DOLLAR_STEPS_CENTS = Array.from({length: 20}, (_, i) => (i + 1) * 100);   // $1 to $20
const FIVE_DOLLAR_STEPS_CENTS = [2500, 3000, 3500, 4000, 4500, 5000];           // $25 to $50
export const PRICE_STEPS_CENTS = [0, 50, ...DOLLAR_STEPS_CENTS, ...FIVE_DOLLAR_STEPS_CENTS];
const LAST_PRICE_INDEX = PRICE_STEPS_CENTS.length - 1;

// Shown as "$5" for whole dollars, or "$0.50" otherwise
const formatPriceShort = (cents: number) =>
    cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`;

// The text for one slider step, e.g. "Free", "$5" or "$50+" (the last step)
export function priceStepLabel(index: number): string {
    const cents = PRICE_STEPS_CENTS[index];
    if (cents === 0) return 'Free';
    return index === LAST_PRICE_INDEX ? `${formatPriceShort(cents)}+` : formatPriceShort(cents);
}

// SLIDER POSITIONS <-> FILTER VALUES
// Turns where the two slider handles are (step numbers) into the prices stored in the filters.
// The last step becomes "no maximum".
export function priceRangeFromSlider(minIndex: number, maxIndex: number): {minPriceCents: number; maxPriceCents: number | null} {
    return {
        minPriceCents: PRICE_STEPS_CENTS[minIndex],
        maxPriceCents: maxIndex >= LAST_PRICE_INDEX ? null : PRICE_STEPS_CENTS[maxIndex],
    };
}

// ...and back again, to put the handles where the applied filters say they should be
export function sliderFromPriceRange(minPriceCents: number, maxPriceCents: number | null): {minIndex: number; maxIndex: number} {
    const minIndex = Math.max(PRICE_STEPS_CENTS.indexOf(minPriceCents), 0);
    const foundMax = maxPriceCents === null ? LAST_PRICE_INDEX : PRICE_STEPS_CENTS.indexOf(maxPriceCents);
    // The handles can't sit on the same step, so the top one stays at least one step above the bottom one.
    //   Read from the inside out: a price not in the list (-1) becomes the last step; then it's pushed
    //   up to at least minIndex + 1; then capped at the last step so it can't run off the end.
    const maxIndex = Math.min(Math.max(foundMax === -1 ? LAST_PRICE_INDEX : foundMax, minIndex + 1), LAST_PRICE_INDEX);
    return {minIndex, maxIndex};
}

// A sentence describing the chosen prices, e.g. "Up to $5" or "$2 – $10"
export function describePriceRange(minPriceCents: number, maxPriceCents: number | null, freeOnly: boolean): string {
    if (freeOnly) return 'Free challenges only';
    if (minPriceCents === 0 && maxPriceCents === null) return 'Any price';
    if (minPriceCents === 0) return `Up to ${formatPriceShort(maxPriceCents as number)}`;
    if (maxPriceCents === null) return `${formatPriceShort(minPriceCents)} and up`;
    return `${formatPriceShort(minPriceCents)} – ${formatPriceShort(maxPriceCents)}`;
}

// Is any price limit switched on?
function hasPriceFilter(f: Pick<ChallengeFilters, 'freeOnly' | 'minPriceCents' | 'maxPriceCents'>): boolean {
    return f.freeOnly || f.minPriceCents > 0 || f.maxPriceCents !== null;
}

// PRICE FILTER
// Keeps challenges whose entry fee fits: free ones only, or between the lowest and highest price chosen.
export function filterChallengesByPrice<T extends ChallengeLocation>(
    challenges: T[],
    filters: Pick<ChallengeFilters, 'freeOnly' | 'minPriceCents' | 'maxPriceCents'>,
): T[] {
    if (!hasPriceFilter(filters)) return challenges;
    return challenges.filter((challenge) => {
        const price = Number(challenge.price_cents ?? 0);
        if (filters.freeOnly) return price === 0;
        return price >= filters.minPriceCents && (filters.maxPriceCents === null || price <= filters.maxPriceCents);
    });
}

type Point = { latitude: number; longitude: number };

// Straight-line distance in meters, using the haversine formula.
// This is the same calculation as distanceInMeters in src/utils/distance.ts, which explains the maths.
export function distanceMeters(a: Point, b: Point): number {
    const R = 6371000;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(b.latitude - a.latitude);
    const dLon = toRad(b.longitude - a.longitude);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
}

// Number of filter groups in use (the submission dates count as one, and so do the voting dates and the price)
export function countActiveFilters(f: ChallengeFilters): number {
    return (
        (f.phase !== 'all' ? 1 : 0) +
        (f.submissionsBegin || f.submissionsEnd ? 1 : 0) +
        (f.votingBegins || f.votingEnds ? 1 : 0) +
        (f.mediaType !== 'any' ? 1 : 0) +
        (f.maxDistanceMiles !== null ? 1 : 0) +
        (f.tags.length > 0 ? 1 : 0) +
        (hasPriceFilter(f) ? 1 : 0)
    );
}

// APPLY EVERY FILTER
// Returns the challenges that pass all of them (a challenge must match every filter that's on).
// Order is kept, except that a distance filter sorts the result nearest first.
// T is whatever kind of challenge the screen holds (the Joined tab's have extra fields), so it gets the same kind back.
// userCoordinate is null until the phone knows where it is; distance filtering is skipped until then.
export function applyChallengeFilters<T extends ChallengeLocation>(
    challenges: T[],
    filters: ChallengeFilters,
    userCoordinate: Point | null,
): T[] {
    // STEP 1: Date filtering
    let result = challenges.filter((challenge) => matchesDateFilter(challenge, filters));

    // STEP 2: Phase filtering (submission or voting)
    if (filters.phase !== 'all') {
        result = result.filter((challenge) => isTakingSubmissions(challenge) === (filters.phase === 'submission'));
    }

    // STEP 3: Category filtering. A challenge matches if it has at least one of the selected categories.
    if (filters.tags.length > 0) {
        result = result.filter((challenge) =>
            filters.tags.some((tag) => challenge.tags?.includes(tag))
        );
    }

    // STEP 4: Photo/Video filtering
    if (filters.mediaType !== 'any') {
        // A future 'both' challenge matches either choice. The database only allows 'photo' or
        //   'video' today; the cast is because the type doesn't include 'both' yet.
        result = result.filter(
            (c) => (c.media_type as string) === 'both' || c.media_type === filters.mediaType,
        );
    }

    // STEP 5: Price filtering (free only, or between the lowest and highest price chosen)
    result = filterChallengesByPrice(result, filters);

    // STEP 6: Distance filtering
    // Skipped if we don't know where the user is (the modal disables the option in that case)
    if (filters.maxDistanceMiles !== null && userCoordinate) {
        const maxMeters = filters.maxDistanceMiles * METERS_PER_MILE;
        // Work out each distance once, keep the close enough ones, sort by it, then drop it again
        result = result
            .map((c) => ({ c, d: distanceMeters(userCoordinate, { latitude: Number(c.latitude), longitude: Number(c.longitude) }) }))
            .filter(({ d }) => d <= maxMeters)
            .sort((x, y) => x.d - y.d)      // nearest first
            .map(({ c }) => c);
    }

    return result;
}