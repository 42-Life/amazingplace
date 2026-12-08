// PENDING WINS HOOK
// Finds the wins this user hasn't been shown yet, so the app can congratulate them the next
// time they open it.
//
// The sequence on launch:
//   1. settleMyWins() credits anything whose voting has closed and writes the "You won!" message
//   2. the unread win messages are read back, oldest first
//   3. each is matched to its ledger row, which is where the prize amount comes from
//
// Step 1 is what makes this work without waiting on the scheduled job. It's safe to run on
// every launch because the database skips anyone already credited.
//
// Runs again when the app returns to the foreground, so someone who leaves it open overnight
// still hears about a win the following morning, and when the signed-in user changes, so one
// person's wins can never appear to another.

// KEY IMPORTS
import {useCallback, useEffect, useState} from 'react';
import {AppState} from 'react-native';
import {supabase} from '@/lib/supabase';
import {fetchUnreadWins, markNotificationRead} from '@/lib/notifications';
import {fetchMyWinnings, settleMyWins} from '@/lib/winnings';
import type {AppNotification, Winning} from '@/constants/types';


// One win to announce: the message, and the money if the challenge had an entry fee
export type PendingWin = {
    notification: AppNotification;
    winning: Winning | null;   // null for a free challenge, or a win recorded before the ledger existed
};


// LOAD THE WINS TO SHOW
// Does the three steps above and returns the queue, rather than setting state itself, so the
// hook can drop the answer if the component has unmounted while it was loading.
async function loadPendingWins(): Promise<PendingWin[]> {
    try {
        // STEP 0: Nobody signed in means nothing to settle. Checked rather than left to
        //   fail, because the sign-in screen mounts this too and a rejected RPC there
        //   would log an error on every launch.
        const {data: {session}} = await supabase.auth.getSession();
        if (!session) return [];

        // STEP 1: Credit and announce anything that closed while the user was away
        await settleMyWins();

        // STEP 2: Read back what they haven't seen, and stop early if that's nothing.
        //   Skipping the winnings query in the common case keeps launch cheap: almost
        //   every launch has no unseen win.
        const unread = await fetchUnreadWins();
        if (unread.length === 0) return [];

        // STEP 3: Pair each message with its ledger row, for the prize amount
        const winnings = await fetchMyWinnings();
        const byChallenge = new Map(winnings.map((w) => [w.challengeId, w]));
        return unread.map((notification) => ({
            notification,
            winning: notification.challengeId ? byChallenge.get(notification.challengeId) ?? null : null,
        }));
    } catch (err) {
        // Signed out, offline, or the migration hasn't been applied yet: show no popup.
        // A missed congratulation is still waiting in the inbox, so nothing is lost.
        console.error('Could not check for wins: ', err);
        return [];
    }
}


export function usePendingWins() {
    // The queue of wins still to show. The first one is on screen; the rest wait behind it.
    const [queue, setQueue] = useState<PendingWin[]>([]);

    useEffect(() => {
        // Set to false on unmount, so a check still in flight can't update a screen that's gone
        let active = true;
        const refresh = () => {
            loadPendingWins().then((next) => {
                if (active) setQueue(next);
            });
        };

        refresh();

        // Coming back to the app is the other moment a win can be waiting
        const appState = AppState.addEventListener('change', (state) => {
            if (state === 'active') refresh();
        });

        // Clear the queue immediately on any auth change, so a popup meant for the person who
        // just signed out can't greet whoever signs in next.
        //   Supabase can deadlock if you call it from inside this callback, so hop out first.
        const {data: {subscription}} = supabase.auth.onAuthStateChange(() => {
            setQueue([]);
            setTimeout(refresh, 0);
        });

        return () => {
            active = false;
            appState.remove();
            subscription.unsubscribe();
        };
    }, []);

    // DISMISS THE ONE ON SCREEN
    // Drops it from the queue straight away so the next one (or nothing) appears without a
    // wait, then tells the server. If marking it read fails it simply comes back next launch,
    // which beats leaving the user stuck behind a popup that won't close.
    const dismiss = useCallback(() => {
        setQueue((current) => {
            const [shown, ...rest] = current;
            if (shown) {
                markNotificationRead(shown.notification.id)
                    .catch((err) => console.error('Could not mark win read: ', err));
            }
            return rest;
        });
    }, []);

    return {win: queue[0] ?? null, dismiss};
}
