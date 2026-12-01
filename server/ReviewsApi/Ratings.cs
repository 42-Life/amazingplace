// RATINGS
// How a challenge is scored: every account gets one vote, and the submission with the most wins.
// Votes are stored in the `votes` table.
//
// What this file owns: the tally. It reads the raw votes for a challenge and works out how many
// each submission has, how many there are in total, and which one the caller voted for.
// What it does not own: the voting rules. One vote per challenge, voting only during the voting
// period, and no voting for your own submission all live in votes.sql and are enforced by
// Supabase against the caller's own token.

using System.Text.Json;

namespace ReviewsApi;

// The tally for one challenge, which is all the challenge screen needs.
public record RatingSummary(
    Dictionary<string, int> Counts,   // submission id -> how many votes it has
    int Total,                        // how many votes were cast in the challenge
    string? YourSubmissionId,         // which submission the caller voted for, if any
    string? LeaderSubmissionId);      // whichever submission is ahead, null if nobody has voted

// What the app sends when casting or moving a vote.
public record CastVote(string ChallengeId, string SubmissionId);
public record MoveVote(string SubmissionId);

public static class Ratings
{
    // ROUTES
    public static void Map(WebApplication app)
    {
        var ratings = app.MapGroup("/api/ratings");

        ratings.MapGet("/{challengeId}", SummaryAsync);
        ratings.MapPost("/", CastAsync);
        ratings.MapPatch("/{challengeId}", MoveAsync);
        ratings.MapDelete("/{challengeId}", WithdrawAsync);
    }

    // TALLY THE VOTES IN A CHALLENGE
    // This is the calculation the service exists to do.
    private static async Task<RatingSummary> SummaryAsync(
        string challengeId, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Work out who is asking, so we can pick their vote out of the pile
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Read every vote in this challenge
        //   Ordered by id so that paging, if it is ever added, cannot show a row twice.
        var rows = await supabase.SendAsync(HttpMethod.Get,
            $"votes?select=account_id,submission_id&challenge_id=eq.{challengeId}&order=id",
            token);

        // STEP 3: Count them up, one pass through the list
        var counts = new Dictionary<string, int>();
        var total = 0;
        string? yourSubmissionId = null;

        foreach (var row in rows.EnumerateArray())
        {
            var submissionId = row.GetProperty("submission_id").GetString()!;
            var accountId = row.GetProperty("account_id").GetString()!;

            // 3a. Add one to that submission's score
            counts[submissionId] = counts.GetValueOrDefault(submissionId) + 1;
            total++;

            // 3b. Remember the caller's own vote, so the app can highlight it
            if (accountId == myAccountId) yourSubmissionId = submissionId;
        }

        // STEP 4: Work out who is winning
        //   OrderByDescending then First is safe only when there is something to order,
        //   so an empty challenge returns null instead.
        var leader = counts.Count == 0
            ? null
            : counts.OrderByDescending(entry => entry.Value).First().Key;

        return new RatingSummary(counts, total, yourSubmissionId, leader);
    }

    // CAST A VOTE
    // Supabase refuses this if the caller already voted, if voting has not opened or has closed,
    // or if the submission is their own.
    private static async Task<IResult> CastAsync(
        CastVote input, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Find out who is voting
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Save the vote
        await supabase.SendAsync(HttpMethod.Post, "votes", token, new
        {
            account_id = myAccountId,
            challenge_id = input.ChallengeId,
            submission_id = input.SubmissionId,
        });

        // STEP 3: Send back the new tally, so the screen can update in one round trip
        return Results.Ok(await SummaryAsync(input.ChallengeId, request, supabase));
    }

    // MOVE A VOTE
    // Points the caller's existing vote at a different submission.
    private static async Task<IResult> MoveAsync(
        string challengeId, MoveVote input, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Find out who is voting
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Point their vote for this challenge at the new submission
        var rows = await supabase.SendAsync(HttpMethod.Patch,
            $"votes?account_id=eq.{myAccountId}&challenge_id=eq.{challengeId}&select=id", token,
            new { submission_id = input.SubmissionId });

        // STEP 3: Nothing changed means they had not voted here yet
        if (rows.GetArrayLength() == 0)
            throw new Problem(404, "You haven't voted in this challenge yet.");

        // STEP 4: Send back the updated tally
        return Results.Ok(await SummaryAsync(challengeId, request, supabase));
    }

    // WITHDRAW A VOTE
    private static async Task<IResult> WithdrawAsync(
        string challengeId, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Find out who is asking
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Take their vote back
        await supabase.SendAsync(HttpMethod.Delete,
            $"votes?account_id=eq.{myAccountId}&challenge_id=eq.{challengeId}", token);

        // STEP 3: Send back the updated tally
        return Results.Ok(await SummaryAsync(challengeId, request, supabase));
    }
}
