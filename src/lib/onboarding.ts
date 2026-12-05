// ONBOARDING
// Whether the signed-in user has been through the first-time tutorial, and marking it done.
// Stored as accounts.onboarded_at, so it follows the user to every device they sign in on.

// KEY IMPORTS
import {supabase} from '@/lib/supabase';


// HAS THIS USER FINISHED THE TUTORIAL?
// If the check fails (offline, or the onboarded_at column hasn't been added to the database yet)
// this says yes, so a failed check can never trap someone on the tutorial or keep them out of the app.
export async function fetchHasOnboarded(authUserId: string): Promise<boolean> {
    const {data, error} = await supabase
        .from('accounts')
        .select('onboarded_at')
        .eq('auth_user_id', authUserId)
        .maybeSingle();

    if (error) {
        console.error('Could not check onboarding status: ', error);
        return true;
    }
    // No accounts row yet (shouldn't happen: the sign-up trigger creates it) counts as not onboarded
    return data?.onboarded_at != null;
}


// MARK THE TUTORIAL DONE
// Called when the user finishes or skips it. Only sets the time once, so replaying
// the tutorial from the Account page doesn't overwrite when they first finished it.
export async function markOnboarded(authUserId: string): Promise<void> {
    const {error} = await supabase
        .from('accounts')
        .update({onboarded_at: new Date().toISOString()})
        .eq('auth_user_id', authUserId)
        .is('onboarded_at', null);
    if (error) throw error;
}
