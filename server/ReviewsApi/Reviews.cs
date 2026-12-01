// REVIEWS
// The written reviews people leave under a submission. These are stored in the `comments` table.
//
// What this file owns: the rules about what counts as valid review text, and turning database
// rows into the shape the app displays.
// What it does not own: who may edit or delete a review. That stays in comments.sql, enforced
// by Supabase against the caller's own token.

using System.Text.Json;

namespace ReviewsApi;

// A review as the app displays it.
public record Review(
    string Id,
    string AccountId,
    string SubmissionId,
    string Body,
    string CreatedAt,
    string? EditedAt,
    string Username,
    bool IsOwn);

// What the app sends when posting or editing a review.
public record ReviewText(string Body);
public record NewReview(string SubmissionId, string Body);

public static class Reviews
{
    // The longest review the database will accept (comments_body_check in comments.sql).
    public const int MaxLength = 500;

    // The columns we ask for every time, including the author's name from the joined accounts row.
    private const string Fields = "id,account_id,submission_id,body,created_at,edited_at,accounts(username)";

    // ROUTES
    public static void Map(WebApplication app)
    {
        var reviews = app.MapGroup("/api/reviews");

        reviews.MapGet("/{submissionId}", ListAsync);
        reviews.MapPost("/", CreateAsync);
        reviews.MapPatch("/{reviewId}", UpdateAsync);
        reviews.MapDelete("/{reviewId}", DeleteAsync);
    }

    // CHECK THE REVIEW TEXT
    // Runs before anything is sent to the database, so the user gets a clear sentence
    // instead of a constraint error. The database checks the same rule as a backstop.
    private static string Clean(string body)
    {
        var text = body.Trim();
        if (text.Length == 0) throw new Problem(400, "Write something before posting.");
        if (text.Length > MaxLength) throw new Problem(400, $"Reviews can be up to {MaxLength} characters.");
        return text;
    }

    // TURN A DATABASE ROW INTO A REVIEW
    private static Review ToReview(JsonElement row, string myAccountId)
    {
        var accountId = row.GetProperty("account_id").GetString()!;

        // accounts(username) comes back as a nested object, or null if the author is gone.
        var username = row.TryGetProperty("accounts", out var account)
                       && account.ValueKind == JsonValueKind.Object
            ? account.GetProperty("username").GetString() ?? "unknown"
            : "unknown";

        return new Review(
            Id: row.GetProperty("id").GetString()!,
            AccountId: accountId,
            SubmissionId: row.GetProperty("submission_id").GetString()!,
            Body: row.GetProperty("body").GetString()!,
            CreatedAt: row.GetProperty("created_at").GetString()!,
            EditedAt: row.GetProperty("edited_at").GetString(),
            Username: username,
            // Lets the app show Edit and Delete only on the caller's own reviews.
            IsOwn: accountId == myAccountId);
    }

    // LIST REVIEWS
    // One page of reviews under a submission, oldest first.
    // Oldest first keeps paging steady: new reviews land at the end, never in the middle.
    private static async Task<List<Review>> ListAsync(
        string submissionId, HttpRequest request, Supabase supabase, int offset = 0, int limit = 20)
    {
        // STEP 1: Work out who is asking, so their own reviews can be marked
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Ask for that page, ordered by time with id as a tie-breaker
        //   (two reviews posted in the same instant then keep a stable order)
        var rows = await supabase.SendAsync(HttpMethod.Get,
            $"comments?select={Fields}&submission_id=eq.{submissionId}" +
            $"&order=created_at.asc,id.asc&offset={offset}&limit={limit}",
            token);

        // STEP 3: Convert each row into what the app displays
        return [.. rows.EnumerateArray().Select(row => ToReview(row, myAccountId))];
    }

    // CREATE A REVIEW
    private static async Task<Review> CreateAsync(
        NewReview input, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Check the text, and find out who is posting
        var text = Clean(input.Body);
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Save it, asking for the saved row back
        var rows = await supabase.SendAsync(HttpMethod.Post, $"comments?select={Fields}", token,
            new { account_id = myAccountId, submission_id = input.SubmissionId, body = text });

        // STEP 3: Hand back the saved review
        return ToReview(rows[0], myAccountId);
    }

    // UPDATE A REVIEW
    // Supabase only lets this through for the caller's own review, and the
    // validate_comment_update trigger makes sure nothing but the text changes.
    private static async Task<Review> UpdateAsync(
        string reviewId, ReviewText input, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Check the text, and find out who is editing
        var text = Clean(input.Body);
        var token = Caller.Token(request);
        var myAccountId = await Caller.AccountIdAsync(request, supabase);

        // STEP 2: Save the new text
        var rows = await supabase.SendAsync(
            HttpMethod.Patch, $"comments?id=eq.{reviewId}&select={Fields}", token,
            new { body = text });

        // STEP 3: Nothing came back, so nothing changed: it is gone, or it is not the caller's
        if (rows.GetArrayLength() == 0)
            throw new Problem(404, "That review no longer exists or isn't yours to edit.");

        return ToReview(rows[0], myAccountId);
    }

    // DELETE A REVIEW
    private static async Task<IResult> DeleteAsync(
        string reviewId, HttpRequest request, Supabase supabase)
    {
        // STEP 1: Find out who is asking
        var token = Caller.Token(request);

        // STEP 2: Delete it, asking for the removed row back so we can tell whether it happened
        //   (deleting someone else's review is not an error to the database; it just removes nothing)
        var rows = await supabase.SendAsync(
            HttpMethod.Delete, $"comments?id=eq.{reviewId}&select=id", token);

        // STEP 3: Nothing removed means it is gone, or it is not the caller's
        if (rows.GetArrayLength() == 0)
            throw new Problem(404, "That review no longer exists or isn't yours to delete.");

        return Results.NoContent();
    }
}
