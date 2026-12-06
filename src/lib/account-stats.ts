// ACCOUNT STATS
// Numbers shown on the account screen. Counted in the database (see
// supabase/schema/notifications.sql for the counts, challenge_winnings.sql for the money).

// KEY IMPORTS
import {supabase} from '@/lib/supabase';
import type {AccountStats} from '@/constants/types';


// FETCH MY STATS
export async function fetchMyStats(): Promise<AccountStats> {
    const {data, error} = await supabase.rpc('my_account_stats');
    if (error) throw error;

    // A function that returns a table comes back as a list with one row
    const row = Array.isArray(data) ? data[0] : data;
    return {
        challengesEntered: row?.challenges_entered ?? 0,
        challengesWon: row?.challenges_won ?? 0,
        moneyWonCents: row?.money_won_cents ?? 0,
    };
}