// SEARCH AND DATE FILTER
// searchChallengesByName: the Explore search bar, which asks the database.
// filterChallengesByStartDate: the date part of the filters, applied on the phone (see challenge-filters.ts).

import type {ChallengeLocation} from '@/constants/types';
import {supabase} from '@/lib/supabase';
import {CHALLENGE_FIELDS} from '@/lib/challenges';
import {getChallengeDate, isValidChallengeDate} from '@/utils/challenge-dates';

// The start date range, as YYYY-MM-DD. '' on either end means no limit on that side.
export type ChallengeStartDateFilter = {from: string; through: string};

// Filter start_at by calendar date, including both ends of the range.
export function filterChallengesByStartDate(
    challenges: ChallengeLocation[],
    {from, through}: ChallengeStartDateFilter,
): ChallengeLocation[] {
    if (!from && !through) return challenges;
    return challenges.filter((challenge) => {
        if (!challenge.start_at) return false;
        let date = challenge.start_at;
        // Date-only values must not shift to the previous day in time zones west of UTC.
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            const startedAt = new Date(date);
            if (Number.isNaN(startedAt.getTime())) return false;
            date = getChallengeDate(startedAt);
        }
        if (!isValidChallengeDate(date)) return false;
        return (!from || date >= from) && (!through || date <= through);
    });
}

// Only challenges whose voting has not closed are included.
// Matches part of a title or all stemmed search words in a description, ignoring case.
// Description words may appear in any order. Blank searches return no results.
export async function searchChallengesByName(name: string): Promise<ChallengeLocation[]> {
    const query = name.trim();
    if (!query) return [];

    // Treat SQL pattern characters in the search text as literal characters.
    //   In ilike, % means "anything" and _ means "any one character", so a search for "50%" would
    //   otherwise match far too much. A backslash in front makes each one mean itself.
    const escapedQuery = query.replace(/[\\%_]/g, '\\$&');
    // Quote values so punctuation cannot change the PostgREST filter structure.
    //   .or() takes one string of comma-separated conditions, so a comma or bracket typed into
    //   the search box could otherwise split or break it. JSON.stringify wraps the value in quotes.
    // English text search stems words and ignores common words such as "the".
    //   plfts is Postgres full-text search: "running dogs" also matches "run" and "dog".
    // The two are joined with .or(): a challenge matches if either the title or the description does.
    const filters = [
        `title.ilike.${JSON.stringify(`%${escapedQuery}%`)}`,
        `description.plfts(english).${JSON.stringify(query)}`,
    ].join(',');
    const {data, error} = await supabase
        .from('challenges')
        .select(CHALLENGE_FIELDS)
        .gte('voting_end_at', getChallengeDate())
        .or(filters)
        .order('title');

    if (error) throw error;
    return (data ?? []) as ChallengeLocation[];
}
