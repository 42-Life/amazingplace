// // CHALLENGE SORTING
// // The choices in the list view's "Sort By..." dropdown, and the function that puts challenges in that order.
//
// // KEY IMPORTS
// import type { ChallengeLocation, ChallengeSort, ChallengeSortField, ChallengeSortOption } from '@/constants/types';
// import { getChallengeDate } from '@/utils/challenge-dates';
//
// // SORT OPTIONS
// export const CHALLENGE_SORT_OPTIONS: ChallengeSortOption[] = [
//     // TODO: Bring back the added sorts. See types.ts also
//     // {field: 'added',    direction: 'desc', fieldLabel: 'Date Added', directionLabel: 'Newest First'},
//     // {field: 'added',    direction: 'asc',  fieldLabel: 'Date Added', directionLabel: 'Oldest First'},
//     {field: 'ending',   direction: 'asc',  fieldLabel: 'End Date',   directionLabel: 'Soonest First'},
//     {field: 'ending',   direction: 'desc', fieldLabel: 'End Date',   directionLabel: 'Latest First'},
//     {field: 'duration', direction: 'asc',  fieldLabel: 'Duration',   directionLabel: 'Shortest First'},
//     {field: 'duration', direction: 'desc', fieldLabel: 'Duration',   directionLabel: 'Longest First'},
//     {field: 'price',    direction: 'asc',  fieldLabel: 'Price',      directionLabel: 'Low to High'},
//     {field: 'price',    direction: 'desc', fieldLabel: 'Price',      directionLabel: 'High to Low'},
// ];
//
// // TITLE TEXT
// export function sortTitle(sort: ChallengeSort): string {
//     const option = CHALLENGE_SORT_OPTIONS.find(
//         option => option.field === sort.field &&  option.direction === sort.direction);
//     return option
//         ? `Sort: ${option.fieldLabel} (${option.directionLabel})`
//         : '';
// }
//
// // DATE HELPERS
// // STEP 1: turn a date (or full timestamp) into a plain YYYY-MM-DD day, the same way filter.ts does. Timestamp then can't slip to wrong day for timeszones west of UTC
// function toChallengeDay(value?: string | null): string | null {
//     if (!value) return null;
//     if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
//     const date = new Date(value);
//     return Number.isNaN(date.getTime()) ? null : getChallengeDate(date);
// }
//
// // STEP 2: turn a YYYY-MM-DD day into a day count, so two days can be subtracted
// function dayNumber(day: string | null): number | null {
//     if (!day) return null;
//     const [year, month, date] = day.split('-').map(Number);
//     const count = Date.UTC(year, month - 1, date) / 86400000;
//     return Number.isFinite(count) ? count : null;
// }
//
// // SORT KEYS: each sort turns a challenge into one number. null means "unknown" and always sorts last.
// const SORT_KEYS: Record<ChallengeSortField, (challenge: ChallengeLocation) => number | null> = {
//     // When it was added (needs created_at)
//     // TODO: Implement created_at in ChallengeLocation type, so newest/oldest sort can be implemented
//     // added: (c) => {
//     //     const time = Date.parse(c.created_at ?? '');
//     //     return Number.isNaN(time) ? null : time;
//     // },
//     // Last day of the challenge
//     ending: (c) => dayNumber(toChallengeDay(c.end_at)),
//     // How many days it runs, counting the first and last day
//     duration: (c) => {
//         const start = dayNumber(toChallengeDay(c.start_at));
//         const end = dayNumber(toChallengeDay(c.end_at));
//         return start === null || end === null ? null : end - start + 1;
//     },
//     // Entry fee in cents (free = 0)
//     price: (c) => {
//         const cents = Number(c.price_cents ?? 0);
//         return Number.isNaN(cents) ? null : cents;
//     },
// };
//
// // MAIN FUNCTION: returns the challenges in the chosen order (or untouched if no sort is chosen)
// export function sortChallenges<T extends ChallengeLocation>(challenges: T[], sort: ChallengeSort | null): T[] {
//     // STEP 1: no sort chosen, so keep the order as it is
//     if (!sort) return challenges;
//
//     // STEP 2: work out each challenge's number once, and which way round to put them
//     const keyOf = SORT_KEYS[sort.field];
//     const direction = sort.direction === 'asc' ? 1 : -1;
//
//     return challenges
//         .map((challenge) => ({challenge, key: keyOf(challenge)}))
//         .sort((a, b) => {
//             // STEP 3: challenges with an unknown value always go last, whichever way the sort runs
//             if (a.key === null && b.key === null) return a.challenge.title.localeCompare(b.challenge.title);
//             if (a.key === null) return 1;
//             if (b.key === null) return -1;
//             // STEP 4: compare the numbers; ties are broken by title so the order never jumps around
//             return (a.key - b.key) * direction || a.challenge.title.localeCompare(b.challenge.title);
//         })
//         // STEP 5: drop the numbers, keep just the challenges
//         .map(({challenge}) => challenge);
// }
//
// CHALLENGE SORTING
// The choices in each screen's "Sort By..." dropdown, and the function that puts challenges in that order.

// KEY IMPORTS
import type { ChallengeLocation, ChallengeSort, ChallengeSortField, ChallengeSortOption } from '@/constants/types';
import { getChallengeDate } from '@/utils/challenge-dates';

// SORT OPTIONS
// Each option is defined once, so a field + direction always has the same label.
// Each screen then picks the few it needs.
const STATUS_ACTIVE   : ChallengeSortOption = {field: 'status',     direction: 'asc',  fieldLabel: 'Status',        directionLabel: 'Active First'};
const ENTRIES_SOONEST : ChallengeSortOption = {field: 'ending',     direction: 'asc',  fieldLabel: 'Entries Close', directionLabel: 'Soonest First'};
const VOTING_SOONEST  : ChallengeSortOption = {field: 'voting_end', direction: 'asc',  fieldLabel: 'Voting Ends',   directionLabel: 'Soonest First'};
const START_RECENT    : ChallengeSortOption = {field: 'start',      direction: 'desc', fieldLabel: 'Start Date',    directionLabel: 'Most Recent First'};
const PRICE_LOW       : ChallengeSortOption = {field: 'price',      direction: 'asc',  fieldLabel: 'Price',         directionLabel: 'Low to High'};
const PRICE_HIGH      : ChallengeSortOption = {field: 'price',      direction: 'desc', fieldLabel: 'Price',         directionLabel: 'High to Low'};

// "Your challenges" on the Create tab
export const CREATOR_SORT_OPTIONS: ChallengeSortOption[] = [STATUS_ACTIVE, ENTRIES_SOONEST, VOTING_SOONEST, START_RECENT];

// The Joined tab (it is already split into submission / voting sections, so no Status sort)
export const JOINED_SORT_OPTIONS: ChallengeSortOption[] = [ENTRIES_SOONEST, VOTING_SOONEST, START_RECENT];

// The Explore list
export const EXPLORE_SORT_OPTIONS: ChallengeSortOption[] = [ENTRIES_SOONEST, START_RECENT, PRICE_LOW, PRICE_HIGH];

// Default for ChallengeList when a screen passes no options (Explore)
export const CHALLENGE_SORT_OPTIONS = EXPLORE_SORT_OPTIONS;

// Every option, only used to find the label for the current sort
const ALL_SORT_OPTIONS = [...CREATOR_SORT_OPTIONS, ...JOINED_SORT_OPTIONS, ...EXPLORE_SORT_OPTIONS];

// TITLE TEXT
export function sortTitle(sort: ChallengeSort): string {
    const option = ALL_SORT_OPTIONS.find(
        option => option.field === sort.field && option.direction === sort.direction);
    return option
        ? `Sort: ${option.fieldLabel} (${option.directionLabel})`
        : '';
}

// DATE HELPERS
// STEP 1: turn a date (or full timestamp) into a plain YYYY-MM-DD day, the same way filter.ts does. Timestamp then can't slip to wrong day for timeszones west of UTC
function toChallengeDay(value?: string | null): string | null {
    if (!value) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : getChallengeDate(date);
}

// STEP 2: turn a YYYY-MM-DD day into a day count, so two days can be subtracted
function dayNumber(day: string | null): number | null {
    if (!day) return null;
    const [year, month, date] = day.split('-').map(Number);
    const count = Date.UTC(year, month - 1, date) / 86400000;
    return Number.isFinite(count) ? count : null;
}

// STATUS
export type ChallengeStatus = 'open' | 'voting' | 'upcoming' | 'closed';

// Which stage a challenge is in on the given day. null if its dates can't be read.
export function getChallengeStatus(
    c: Pick<ChallengeLocation, 'start_at' | 'end_at' | 'voting_end_at'>,
    today: string = getChallengeDate(),
): ChallengeStatus | null {
    const start = toChallengeDay(c.start_at);
    const end = toChallengeDay(c.end_at);
    const votingEnd = toChallengeDay(c.voting_end_at);
    if (!start || !end || !votingEnd) return null;
    // YYYY-MM-DD strings compare correctly as text
    if (today < start) return 'upcoming';
    if (today <= end) return 'open';
    if (today <= votingEnd) return 'voting';
    return 'closed';
}

const STATUS_RANK: Record<ChallengeStatus, number> = {open: 0, voting: 1, upcoming: 2, closed: 3};

// SORT KEYS: each sort turns a challenge into one number. null means "unknown" and always sorts last.
type SortKey = (challenge: ChallengeLocation, today: string) => number | null;

const SORT_KEYS: Record<ChallengeSortField, SortKey> = {
    // When it was added (needs created_at)
    // TODO: Implement created_at in ChallengeLocation type, so newest/oldest sort can be implemented
    // added: (c) => {
    //     const time = Date.parse(c.created_at ?? '');
    //     return Number.isNaN(time) ? null : time;
    // },

    // Last day of the entry period
    ending: (c) => dayNumber(toChallengeDay(c.end_at)),
    // Last day of the voting period
    voting_end: (c) => dayNumber(toChallengeDay(c.voting_end_at)),
    // First day
    start: (c) => dayNumber(toChallengeDay(c.start_at)),
    // How many days it runs, counting the first and last day
    duration: (c) => {
        const start = dayNumber(toChallengeDay(c.start_at));
        const end = dayNumber(toChallengeDay(c.end_at));
        return start === null || end === null ? null : end - start + 1;
    },
    // Entry fee in cents (free = 0)
    price: (c) => {
        const cents = Number(c.price_cents ?? 0);
        return Number.isNaN(cents) ? null : cents;
    },
    // Group by stage, then order inside the stage: whatever ends next comes first,
    // except closed, which is most recent first (50000 - day flips it).
    // Day numbers are about 20,000, so the 100,000 spacing keeps the stages apart.
    status: (c, today) => {
        const status = getChallengeStatus(c, today);
        if (!status) return null;
        const within = {
            open: dayNumber(toChallengeDay(c.end_at)),
            voting: dayNumber(toChallengeDay(c.voting_end_at)),
            upcoming: dayNumber(toChallengeDay(c.start_at)),
            closed: dayNumber(toChallengeDay(c.voting_end_at)),
        }[status];
        if (within === null) return null;
        return STATUS_RANK[status] * 100000 + (status === 'closed' ? 50000 - within : within);
    },
};

// MAIN FUNCTION: returns the challenges in the chosen order (or untouched if no sort is chosen)
export function sortChallenges<T extends ChallengeLocation>(challenges: T[], sort: ChallengeSort | null): T[] {
    // STEP 1: no sort chosen, so keep the order as it is
    if (!sort) return challenges;

    // STEP 2: work out each challenge's number once, and which way round to put them
    const keyOf = SORT_KEYS[sort.field];
    const direction = sort.direction === 'asc' ? 1 : -1;
    const today = getChallengeDate();   // read once, so every challenge is judged against the same day

    return challenges
        .map((challenge) => ({challenge, key: keyOf(challenge, today)}))
        .sort((a, b) => {
            // STEP 3: challenges with an unknown value always go last, whichever way the sort runs
            if (a.key === null && b.key === null) return a.challenge.title.localeCompare(b.challenge.title);
            if (a.key === null) return 1;
            if (b.key === null) return -1;
            // STEP 4: compare the numbers; ties are broken by title so the order never jumps around
            return (a.key - b.key) * direction || a.challenge.title.localeCompare(b.challenge.title);
        })
        // STEP 5: drop the numbers, keep just the challenges
        .map(({challenge}) => challenge);
}