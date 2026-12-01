// REVIEWS API CLIENT
// Talks to the C# service in server/ReviewsApi, which handles reviews and ratings.
//
// The service is optional. When EXPO_PUBLIC_REVIEWS_API_URL is set in .env.local the app routes
// reviews and ratings through it; when it isn't, comments.ts and voting.ts fall back to calling
// Supabase directly, exactly as they did before. That way the app still works for anyone who
// hasn't started the service.

// KEY IMPORTS
import { supabase } from '@/lib/supabase';
import type { Comment } from '@/constants/types';
import type { ChallengeVotes } from '@/lib/voting';

// Where the service is running. Undefined means "not set up", which turns the service off.
const BASE_URL = process.env.EXPO_PUBLIC_REVIEWS_API_URL;

// Whether to route through the service. Checked by comments.ts and voting.ts before each call.
export const isReviewsApiEnabled = Boolean(BASE_URL);

// What the service sends back for a challenge's ratings (see RatingSummary in Ratings.cs).
type RatingSummary = {
    counts: Record<string, number>
    total: number
    yourSubmissionId: string | null
    leaderSubmissionId: string | null
};

// CALL THE SERVICE
// Every request in this file goes through here.
async function request<T>(path: string, method: string = 'GET', body?: unknown): Promise<T> {
    // STEP 1: Get the current login token, which the service forwards to Supabase.
    //   Without it the service has no way to know who is calling, and Supabase would refuse.
    const {data} = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Please sign in first.');

    // STEP 2: Send the request
    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    // STEP 3: On failure, surface the service's message so the user sees something useful
    if (!response.ok) {
        const message = await response.json()
            .then((payload) => payload?.error)
            .catch(() => null);
        throw new Error(message || 'Something went wrong. Please try again.');
    }

    // STEP 4: 204 means success with nothing to send back (a delete)
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
}


// REVIEWS

// A page of reviews under a submission, oldest first.
export const fetchReviewsPage = (submissionId: string, offset: number, limit: number) =>
    request<Comment[]>(`/api/reviews/${submissionId}?offset=${offset}&limit=${limit}`);

// Post a review under a submission.
export const createReview = (submissionId: string, body: string) =>
    request<Comment>('/api/reviews/', 'POST', {submissionId, body});

// Change the text of one of your own reviews.
export const updateReview = (reviewId: string, body: string) =>
    request<Comment>(`/api/reviews/${reviewId}`, 'PATCH', {body});

// Remove one of your own reviews.
export const deleteReview = (reviewId: string) =>
    request<void>(`/api/reviews/${reviewId}`, 'DELETE');


// RATINGS

// The vote tally for a challenge, in the shape the screens already expect.
//   The service calls it yourSubmissionId; the app has always called it mySubmissionId.
export async function fetchRatings(challengeId: string): Promise<ChallengeVotes> {
    const summary = await request<RatingSummary>(`/api/ratings/${challengeId}`);
    return {
        counts: summary.counts,
        total: summary.total,
        mySubmissionId: summary.yourSubmissionId,
    };
}

// Cast a vote for a submission.
export const castRating = (challengeId: string, submissionId: string) =>
    request<RatingSummary>('/api/ratings/', 'POST', {challengeId, submissionId});

// Move your existing vote to a different submission.
export const moveRating = (challengeId: string, submissionId: string) =>
    request<RatingSummary>(`/api/ratings/${challengeId}`, 'PATCH', {submissionId});

// Take your vote back.
export const withdrawRating = (challengeId: string) =>
    request<RatingSummary>(`/api/ratings/${challengeId}`, 'DELETE');
