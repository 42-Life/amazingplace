// NOTIFICATIONS
// The user's inbox: read messages, mark them read, and listen for new ones.
// Row Level Security means every query here only ever sees the signed-in user's rows.

// KEY IMPORTS
import {supabase} from '@/lib/supabase';
import type {AppNotification} from '@/constants/types';


// FETCH MY NOTIFICATIONS
// Newest first
export async function fetchNotifications(limit = 50): Promise<AppNotification[]> {
    const {data, error} = await supabase
        .from('notifications')
        .select('id, type, title, body, challenge_id, read_at, created_at')
        .order('created_at', {ascending: false})
        .limit(limit);
    if (error) throw error;

    return (data ?? []).map((row) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        body: row.body,
        challengeId: row.challenge_id,
        createdAt: row.created_at,
        readAt: row.read_at,
    }));
}


// FETCH UNREAD WINS
// The "You won!" messages this user hasn't seen yet, oldest first.
// Oldest first because these are shown one popup at a time, and someone who has been away a
// while should meet their wins in the order they happened rather than backwards.
export async function fetchUnreadWins(): Promise<AppNotification[]> {
    const {data, error} = await supabase
        .from('notifications')
        .select('id, type, title, body, challenge_id, read_at, created_at')
        .eq('type', 'challenge_won')
        .is('read_at', null)
        .order('created_at', {ascending: true});
    if (error) throw error;

    return (data ?? []).map((row) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        body: row.body,
        challengeId: row.challenge_id,
        createdAt: row.created_at,
        readAt: row.read_at,
    }));
}


// FETCH UNREAD COUNT
// head: true asks for the count only, not the rows
export async function fetchUnreadCount(): Promise<number> {
    const {count, error} = await supabase
        .from('notifications')
        .select('id', {count: 'exact', head: true})
        .is('read_at', null);
    if (error) throw error;
    return count ?? 0;
}


// MARK ONE READ
export async function markNotificationRead(id: string): Promise<void> {
    const {error} = await supabase
        .from('notifications')
        .update({read_at: new Date().toISOString()})
        .eq('id', id)
        .is('read_at', null);
    if (error) throw error;
}


// MARK ALL READ
export async function markAllNotificationsRead(): Promise<void> {
    const {error} = await supabase
        .from('notifications')
        .update({read_at: new Date().toISOString()})
        .is('read_at', null);
    if (error) throw error;
}


// LISTEN FOR CHANGES
// Calls onChange whenever a message is added or changed. Returns a function that stops listening.
// Each call needs its own channel name, because several screens can listen at once.
export function subscribeToNotifications(onChange: () => void): () => void {
    const channel = supabase
        .channel(`notifications-${Math.random().toString(36).slice(2)}`)
        .on('postgres_changes', {event: '*', schema: 'public', table: 'notifications'}, onChange)
        .subscribe();

    return () => {
        supabase.removeChannel(channel);
    };
}