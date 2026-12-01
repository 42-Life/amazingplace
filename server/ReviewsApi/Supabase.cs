// SUPABASE GATEWAY
// The one place in this service that talks to Supabase.
//
// The important idea: we forward the caller's own login token instead of using an admin key.
// Supabase then treats every request as coming from that signed-in user, so all the row level
// security rules in supabase/schema/*.sql still apply exactly as they do when the app talks to
// Supabase directly. This service never gets to decide who may edit or vote on what.
//
// If we used the service_role key here instead, every one of those rules would be skipped
// and this service would have to re-implement them. We deliberately don't.

using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace ReviewsApi;

// PROBLEM
// A failure we want to show the user, with the HTTP status to send back.
// Thrown by the methods below and turned into a JSON response in Program.cs.
public class Problem(int status, string message) : Exception(message)
{
    public int Status { get; } = status;
}

public class Supabase(HttpClient http, IConfiguration config)
{
    // The project URL and public key, read from configuration (see appsettings.json).
    private readonly string _url = config["Supabase:Url"]
        ?? throw new InvalidOperationException("Supabase:Url is not configured. See appsettings.json.");
    private readonly string _anonKey = config["Supabase:AnonKey"]
        ?? throw new InvalidOperationException("Supabase:AnonKey is not configured. See appsettings.json.");

    // Read JSON the same way the mobile app does: camelCase in, camelCase out.
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    // SEND A REQUEST TO SUPABASE
    // Every call to Supabase in this service goes through here.
    public async Task<JsonElement> SendAsync(
        HttpMethod method,
        string pathAndQuery,
        string userToken,
        object? body = null)
    {
        // STEP 1: Build the request against the project's REST endpoint
        var request = new HttpRequestMessage(method, $"{_url}/rest/v1/{pathAndQuery}");

        // STEP 2: Identify the project, and then the user
        //   2a. apikey tells Supabase which project this is for
        //   2b. Authorization is the caller's own token, passed straight through.
        //       This is what keeps row level security working.
        request.Headers.TryAddWithoutValidation("apikey", _anonKey);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", userToken);

        // STEP 3: Ask for the saved rows back, so we can return them to the app
        //   (without this, writes come back empty and the app has nothing to show)
        request.Headers.TryAddWithoutValidation("Prefer", "return=representation");

        // STEP 4: Attach the body on writes
        if (body is not null)
        {
            request.Content = new StringContent(
                JsonSerializer.Serialize(body, Json), Encoding.UTF8, "application/json");
        }

        // STEP 5: Send it, and read whatever came back
        var response = await http.SendAsync(request);
        var text = await response.Content.ReadAsStringAsync();

        // STEP 6: On failure, turn the database's error into a readable one
        if (!response.IsSuccessStatusCode) throw Translate(response.StatusCode, text);

        // STEP 7: Hand back the parsed JSON (an empty array when there was no content)
        return string.IsNullOrWhiteSpace(text)
            ? JsonDocument.Parse("[]").RootElement.Clone()
            : JsonDocument.Parse(text).RootElement.Clone();
    }

    // TRANSLATE A DATABASE ERROR
    // Postgres reports failures as numeric codes. These are the ones our rules can produce,
    // turned into sentences a user can act on. Anything else is passed along as-is.
    private static Problem Translate(System.Net.HttpStatusCode status, string body)
    {
        // STEP 1: Pull the error code out of the response, if there is one
        var code = "";
        var message = "";
        try
        {
            var error = JsonDocument.Parse(body).RootElement;
            if (error.TryGetProperty("code", out var c)) code = c.GetString() ?? "";
            if (error.TryGetProperty("message", out var m)) message = m.GetString() ?? "";
        }
        catch (JsonException)
        {
            // Not JSON (a gateway error page, say). Fall through to the generic message below.
        }

        // STEP 2: Match the codes our own schema can raise
        //   23505 = a unique rule was broken   -> votes_account_challenge_key: one vote per challenge
        //   23503 = a foreign key was broken   -> the submission or challenge is gone
        //   23514 = a check rule was broken    -> comments_body_check: empty or over 500 characters
        //   P0001 = a trigger said no          -> prevent_self_vote, or voting outside the voting period
        return code switch
        {
            "23505" => new Problem(409, "You already voted in this challenge."),
            "23503" => new Problem(404, "That submission is no longer available."),
            "23514" => new Problem(400, "That review isn't a valid length."),
            "P0001" => new Problem(403, message.Length > 0 ? message : "That isn't allowed right now."),
            _ => new Problem(
                // 401/403 from Supabase means the login expired or a policy refused the request.
                (int)status,
                status == System.Net.HttpStatusCode.Unauthorized
                    ? "Please sign in again."
                    : message.Length > 0 ? message : "Something went wrong talking to the database."),
        };
    }
}
