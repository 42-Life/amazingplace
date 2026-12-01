// CALLER
// Works out who is making the request.
//
// Two different ids matter here, and mixing them up is the easiest mistake to make:
//   - the auth user id  (auth.users.id)    -> who you logged in as
//   - the account id    (public.accounts.id) -> your profile row, what comments and votes point at
// The token carries the first one; we look up the second.

using System.Buffers.Text;
using System.Text.Json;

namespace ReviewsApi;

public static class Caller
{
    // READ THE LOGIN TOKEN
    // Pulls the token out of the "Authorization: Bearer <token>" header.
    public static string Token(HttpRequest request)
    {
        var header = request.Headers.Authorization.ToString();
        if (!header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            throw new Problem(401, "Please sign in first.");

        var token = header["Bearer ".Length..].Trim();
        if (token.Length == 0) throw new Problem(401, "Please sign in first.");
        return token;
    }

    // READ THE AUTH USER ID OUT OF THE TOKEN
    // A Supabase token is three base64url parts separated by dots; the middle part is JSON
    // holding the user id in its "sub" field.
    //
    // We do not check the token's signature, and we don't need to: we only use this id to label
    // which reviews are yours. Every actual read or write is sent to Supabase with this same
    // token, and Supabase verifies it there. A forged token would fail at that point, so the
    // worst a bad one can do here is mislabel a request that is about to be rejected anyway.
    private static string AuthUserId(string token)
    {
        // STEP 1: Split off the middle part
        var parts = token.Split('.');
        if (parts.Length != 3) throw new Problem(401, "Please sign in again.");

        // STEP 2: Decode it from base64url into JSON
        string payload;
        try
        {
            payload = System.Text.Encoding.UTF8.GetString(Base64Url.DecodeFromChars(parts[1]));
        }
        catch (FormatException)
        {
            throw new Problem(401, "Please sign in again.");
        }

        // STEP 3: Read the "sub" field, which holds the auth user id
        using var document = JsonDocument.Parse(payload);
        if (!document.RootElement.TryGetProperty("sub", out var sub))
            throw new Problem(401, "Please sign in again.");

        return sub.GetString() ?? throw new Problem(401, "Please sign in again.");
    }

    // FIND THE CALLER'S ACCOUNT ID
    // Looks up the accounts row belonging to the logged-in user. This is the id that
    // comments.account_id and votes.account_id point at.
    public static async Task<string> AccountIdAsync(HttpRequest request, Supabase supabase)
    {
        // STEP 1: Get the token, and the auth user id inside it
        var token = Token(request);
        var authUserId = AuthUserId(token);

        // STEP 2: Ask Supabase for the matching account row
        var rows = await supabase.SendAsync(
            HttpMethod.Get, $"accounts?select=id&auth_user_id=eq.{authUserId}", token);

        // STEP 3: No row means the profile was never created (or was deleted)
        if (rows.ValueKind != JsonValueKind.Array || rows.GetArrayLength() == 0)
            throw new Problem(404, "We couldn't find your account.");

        return rows[0].GetProperty("id").GetString()!;
    }
}
