// UNREAD COUNT HOOK
// How many unread messages the signed-in user has. Stays up to date by itself:
// it refreshes on mount, when a message arrives or changes, when the app returns
// to the foreground, and when the user signs in or out.

// KEY IMPORTS
import {useCallback, useEffect, useState} from 'react';
import {AppState} from 'react-native';
import {supabase} from '@/lib/supabase';
import {fetchUnreadCount, subscribeToNotifications} from '@/lib/notifications';


export function useUnreadCount(): number {
    const [count, setCount] = useState(0);

    const refresh = useCallback(() => {
        // Signed out (or offline): show no dot
        fetchUnreadCount().then(setCount).catch(() => setCount(0));
    }, []);

    useEffect(() => {
        refresh();

        const unsubscribe = subscribeToNotifications(refresh);

        const appState = AppState.addEventListener('change', (state) => {
            if (state === 'active') refresh();
        });

        // Supabase can deadlock if you call it from inside this callback, so hop out of it first
        const {data: {subscription}} = supabase.auth.onAuthStateChange(() => {
            setTimeout(refresh, 0);
        });

        return () => {
            unsubscribe();
            appState.remove();
            subscription.unsubscribe();
        };
    }, [refresh]);

    return count;
}