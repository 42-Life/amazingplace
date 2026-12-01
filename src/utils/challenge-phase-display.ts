// CHALLENGE PHASE DISPLAY
// The name and color to show for each phase, e.g. "Voting" in yellow on the challenge dashboard.
// Kept apart from challenge-dates.ts because it needs the app's theme, and challenge-dates.ts
// must have no imports so the unit tests can load it directly in Node.

// KEY IMPORTS
import { theme } from "@/constants/theme";
import {
    CHALLENGE_PHASE_LABELS,
    getChallengeDate,
    getChallengePhase,
    type ChallengePhase,
    type ChallengeSchedule,
} from "@/utils/challenge-dates";

// The color for each phase (set in src/constants/theme.ts)
export const CHALLENGE_PHASE_STYLES: Record<ChallengePhase, string> = {
    upcoming: theme.challengePhases.upcoming,
    entry: theme.challengePhases.entry,
    voting: theme.challengePhases.voting,
    closed: theme.challengePhases.closed,
};

// Which phase a challenge is in, with its label and color, ready to show
export function getChallengePhaseDisplay(challenge: ChallengeSchedule, today = getChallengeDate()) {
    // Step 1: Work out the phase
    const phase = getChallengePhase(challenge, today);

    // Step 2: Look up its label and color
    return {
        phase: phase,
        label: CHALLENGE_PHASE_LABELS[phase],
        color: CHALLENGE_PHASE_STYLES[phase],
    };
}
