// CHALLENGE DATES
// Challenge dates are calendar days (YYYY-MM-DD), so a challenge stays open through that entire local day.
// No imports, so the tests can load this file directly.

import { theme } from "@/constants/theme";

// TODAY AS A CHALLENGE DATE
// end_at is a date, so challenges remain active through that entire local day.
// Turns a Date into YYYY-MM-DD using the phone's local calendar day.
export function getChallengeDate(date = new Date()): string {
    // Step 1: Read the local year, month and day (getMonth counts from 0, so add 1)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    // Step 2: Join them with dashes, each padded to two digits
    return `${year}-${month}-${day}`;
}

// DATE CHECK
// True only for a real calendar day written as YYYY-MM-DD (so "2026-02-30" is rejected).
export function isValidChallengeDate(value: string): boolean {
    // Step 1: Must look like YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    // Step 2: Must be a date JavaScript can read
    const date = new Date(`${value}T12:00:00`);
    if (Number.isNaN(date.getTime())) {
        return false;
    }

    // Step 3: Must come back the same, which catches days that roll over (Feb 30 becomes Mar 2)
    return getChallengeDate(date) === value;
}

// The day `days` after (or before, if negative) a YYYY-MM-DD date.
// Read at midday so daylight saving changes can't skip or repeat a day.
export function addDays(value: string, days: number): string {
    const date = new Date(`${value}T12:00:00`);
    date.setDate(date.getDate() + days);
    return getChallengeDate(date);
}

// Shown as "Nov 20, 2026" (read at midday so time zones can't shift it a day)
export function formatChallengeDate(value: string): string {
    const date = new Date(`${value}T12:00:00`);
    return date.toLocaleDateString(undefined, {year: 'numeric', month: 'short', day: 'numeric'});
}


// CHALLENGE PHASES
// Every challenge runs in four phases:
//   upcoming  before start_at                               nothing to do yet
//   entry     start_at through end_at                       submit photos/videos
//   voting    the day after end_at through voting_end_at    vote for a submission
//   closed    after voting_end_at                           results are final
// The database works this out the same way (challenge_phase in supabase/schema/functions.sql)
// and refuses submissions outside entry and votes outside voting.
export type ChallengePhase = 'upcoming' | 'entry' | 'voting' | 'closed';

// How long voting lasts unless the creator picks otherwise (the database uses the same default)
export const DEFAULT_VOTING_DAYS = 3;

type ChallengeSchedule = {start_at: string; end_at: string; voting_end_at: string};

// WHICH PHASE IS A CHALLENGE IN?
export function getChallengePhase({start_at, end_at, voting_end_at}: ChallengeSchedule, today = getChallengeDate()): ChallengePhase {
    // YYYY-MM-DD strings sort like dates, so plain comparisons work
    // Step 1: Before the first day
    if (today < start_at) {
        return 'upcoming';
    }
    // Step 2: From the first day through the last day of entries
    if (today <= end_at) {
        return 'entry';
    }
    // Step 3: After entries close, through the last day of voting
    if (today <= voting_end_at) {
        return 'voting';
    }
    // Step 4: After voting ends
    return 'closed';
}

// The first day of voting: the day after entries close
export function getVotingStartDate(challenge: Pick<ChallengeSchedule, 'end_at'>): string {
    return addDays(challenge.end_at, 1);
}

// Why the user can't vote right now, written for an alert. null while voting is open.
export function getVotingClosedMessage(challenge: ChallengeSchedule, today = getChallengeDate()): string | null {
    // Step 1: Work out the phase
    const phase = getChallengePhase(challenge, today);

    // Step 2: Voting is open, so nothing to explain
    if (phase === 'voting') {
        return null;
    }
    // Step 3: Voting is over
    if (phase === 'closed') {
        return `Voting ended on ${formatChallengeDate(challenge.voting_end_at)}.`;
    }
    // Step 4: Voting hasn't started yet (upcoming or entry)
    return `Voting opens on ${formatChallengeDate(getVotingStartDate(challenge))}, after entries close.`;
}

// One line saying where the challenge stands, e.g. "Entries close Dec 7, 2026"
export function describeChallengePhase(challenge: ChallengeSchedule, today = getChallengeDate()): string {
    // Step 1: Work out the phase
    const phase = getChallengePhase(challenge, today);

    // Step 2: Pick the date that matters most for that phase
    if (phase === 'upcoming') {
        return `Entries open ${formatChallengeDate(challenge.start_at)}`;
    }
    if (phase === 'entry') {
        return `Entries close ${formatChallengeDate(challenge.end_at)}`;
    }
    if (phase === 'voting') {
        return `Voting ends ${formatChallengeDate(challenge.voting_end_at)}`;
    }
    return `Voting ended ${formatChallengeDate(challenge.voting_end_at)}`;
}

// Short label for lists, e.g. on the challenge dashboard
export const CHALLENGE_PHASE_LABELS: Record<ChallengePhase, string> = {
    upcoming: 'Upcoming',
    entry: 'Open for entries',
    voting: 'Voting',
    closed: 'Closed',
};

export const CHALLENGE_PHASE_STYLES: Record<ChallengePhase, string> = {
    upcoming: theme.challengePhases.upcoming,
    entry: theme.challengePhases.entry,
    voting: theme.challengePhases.voting,
    closed: theme.challengePhases.closed,
}

export function getChallengePhaseDisplay(challenge: ChallengeSchedule, today = getChallengeDate()) {
    const phase = getChallengePhase(challenge, today);
    return {
        phase,
        label: CHALLENGE_PHASE_LABELS[phase],
        color: CHALLENGE_PHASE_STYLES[phase],
    };
}