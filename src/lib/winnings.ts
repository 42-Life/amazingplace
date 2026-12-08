// PRIZE MONEY
// What this user has won, and settling wins that haven't been credited yet.
//
// A challenge's prize is its pot: every entry fee Stripe confirmed for it. The winner takes
// the lot, or an even share when votes tie. Free challenges have no pot, so winning one is
// worth a trophy and nothing more.
//
// Nothing is paid out yet. Every row comes back 'pending' until a human sends the money, which
// is why the screens say "Pending payout" rather than implying the cash has arrived.

// KEY IMPORTS
import {supabase} from '@/lib/supabase';
import {fetchMyAccount} from '@/lib/accounts';
import {fetchSubmissionStatsRows, type SubmissionStatsRow} from '@/lib/photos';
import {fetchChallengeVotes} from '@/lib/voting';
import type {Winning} from '@/constants/types';


// SETTLE MY WINS
// Credits this user for any challenge they won whose voting has closed, and writes them the
// "You won!" message that the popup reads.
//
// Called on app launch. It exists because the scheduled job that settles everyone may not be
// running, and even when it is, a winner who opens the app in the hour between voting closing
// and the job's next run would otherwise be told nothing.
//
// Safe to call every launch: the database skips anyone already credited or already told,
// so repeat calls do nothing rather than paying twice. See settle_my_wins() in
// supabase/schema/challenge_winnings.sql.
export async function settleMyWins(): Promise<void> {
    const {error} = await supabase.rpc('settle_my_wins');
    if (error) throw error;
}


// One row as my_winnings() returns it. Spelled out because the Supabase client here is
// untyped, so without this the rows would come back as `any` and a renamed column would
// go unnoticed until it showed up as a blank on screen.
type WinningRow = {
    challenge_id: string;
    challenge_title: string;
    location_name: string | null;
    amount_cents: number;
    pot_cents: number;
    winner_count: number;
    status: string;
    awarded_at: string;
};


// FETCH MY WINNINGS
// Every prize this user has been awarded, newest first.
export async function fetchMyWinnings(): Promise<Winning[]> {
    const {data, error} = await supabase.rpc('my_winnings');
    if (error) throw error;

    const rows = (data ?? []) as WinningRow[];
    return rows.map((row) => ({
        challengeId: row.challenge_id,
        challengeTitle: row.challenge_title,
        locationName: row.location_name ?? null,
        amountCents: Number(row.amount_cents ?? 0),
        potCents: Number(row.pot_cents ?? 0),
        winnerCount: Number(row.winner_count ?? 1),
        status: row.status === 'paid' ? 'paid' : 'pending',
        awardedAt: row.awarded_at,
    }));
}


// VICTORY
// Everything the victory page shows about one challenge this user won
export type Victory = {
    winning: Winning
    submission: SubmissionStatsRow | null   // the entry they won with (null if it has since been deleted)
    participantCount: number                // different accounts that submitted
    voteCount: number                       // votes for their entry
};

// FETCH ONE VICTORY
// Returns null if this user hasn't won that challenge.
export async function fetchVictory(challengeId: string): Promise<Victory | null> {
    // STEP 1: Load the prize, every entry and every vote together
    const [winnings, account, submissions, votes] = await Promise.all([
        fetchMyWinnings(),
        fetchMyAccount(),
        fetchSubmissionStatsRows(challengeId),
        fetchChallengeVotes(challengeId),
    ]);

    // STEP 2: Pick out this user's prize and entry (each account gets one entry per challenge)
    const winning = winnings.find((item) => item.challengeId === challengeId);
    if (!winning) return null;
    const submission = submissions.find((row) => row.accountId === account?.id) ?? null;

    return {
        winning,
        submission,
        participantCount: new Set(submissions.map((row) => row.accountId)).size,
        voteCount: submission ? votes.counts[submission.id] ?? 0 : 0,
    };
}
