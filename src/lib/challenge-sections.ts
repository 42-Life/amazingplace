// CHALLENGE SECTIONS
// Splits a list of challenges into "Submission phase" and "Voting phase".
// Used by Explore's list, the Joined tab and the phase filter, so they always split them the same way.

import { getChallengePhase, type ChallengeSchedule } from '@/utils/challenge-dates';

// Submissions still open (or not open yet)? If not, it's in voting: neither tab loads finished challenges.
//   (One that ends while the tab is open stays under voting until the list is loaded again.)
export const isTakingSubmissions = (challenge: ChallengeSchedule) =>
    ['upcoming', 'entry'].includes(getChallengePhase(challenge));

// The heading a challenge goes under
export const getPhaseSectionTitle = (challenge: ChallengeSchedule) =>
    isTakingSubmissions(challenge) ? 'Submission phase' : 'Voting phase';

// Submission phase first, then voting, each keeping the order it came in.
//   ChallengeList draws a heading above each section's first challenge, so an empty section has no heading.
export function groupByPhase<T extends ChallengeSchedule>(challenges: T[]): T[] {
    return [
        ...challenges.filter(isTakingSubmissions),
        ...challenges.filter((challenge) => !isTakingSubmissions(challenge)),
    ];
}
