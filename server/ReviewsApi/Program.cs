// REVIEWS AND RATINGS SERVICE
// A small ASP.NET Core service that handles the reviews and ratings on a submission.
// The mobile app calls this; this calls Supabase.
//
//   app  ->  this service  ->  Supabase (Postgres)
//
// It owns two pieces of logic: what counts as valid review text (Reviews.cs), and how votes are
// tallied into a score (Ratings.cs). It does not own permissions. Every request carries the
// caller's own Supabase login token and is forwarded with it, so the row level security rules in
// supabase/schema/comments.sql and votes.sql decide what is allowed, exactly as before.
//
// To run it:
//   1. Fill in Supabase:Url and Supabase:AnonKey in appsettings.json. They are the same two
//      values the app uses in .env.local (EXPO_PUBLIC_SUPABASE_URL and ..._PUBLISHABLE_KEY).
//   2. cd server/ReviewsApi && dotnet run
//   3. Point the app at it by adding this to .env.local, then restart the dev server:
//        EXPO_PUBLIC_REVIEWS_API_URL=http://localhost:5166
//      On a physical phone, use the computer's LAN address instead of localhost
//      (e.g. http://192.168.1.42:5166), because localhost on a phone means the phone itself.
//
// Leave EXPO_PUBLIC_REVIEWS_API_URL out and the app talks to Supabase directly, as it did
// before this service existed. Nothing breaks when it isn't running.
//
// To host it (see Dockerfile), set the two values as environment variables on the host rather
// than in appsettings.json, so no keys end up in the repo. A colon becomes a double underscore:
//   Supabase__Url=https://<project>.supabase.co
//   Supabase__AnonKey=<publishable key>
// Then point the app at the hosted https:// address. It must be https — iOS blocks plain http
// to anything other than localhost or a LAN address.

using ReviewsApi;

var builder = WebApplication.CreateBuilder(args);

// STEP 0: Check the configuration before starting
//   Without this the service would start happily and then fail on the first request with an
//   unhelpful 500, which is a bad thing to discover mid-demo. Failing here instead says exactly
//   what is missing, the moment `dotnet run` is typed.
foreach (var key in new[] {"Supabase:Url", "Supabase:AnonKey"})
{
    if (string.IsNullOrWhiteSpace(builder.Configuration[key]))
    {
        Console.Error.WriteLine(
            $"Missing configuration: {key}\n" +
            "Fill it in at server/ReviewsApi/appsettings.json. Both values are the ones the app\n" +
            "already uses in .env.local: EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
        return 1;
    }
}

// STEP 1: Register the Supabase gateway
//   AddHttpClient gives it a reused HttpClient, which is the supported way to make
//   outgoing calls; building a new HttpClient per request exhausts sockets under load.
builder.Services.AddHttpClient<Supabase>();

// STEP 2: Allow the app to call this service from a different address
//   Expo serves the web build on its own port, so without this the browser blocks the calls.
//   Phones are not affected, but the web build is.
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .AllowAnyOrigin()
    .AllowAnyHeader()
    .AllowAnyMethod()));

// STEP 3: When hosted, listen on the port the host hands us
//   Render, Railway, Fly and friends pick a port and pass it in as PORT, then route traffic
//   there. Ignoring it means the host finds nothing listening and the deploy looks dead.
//   Nothing sets PORT locally, so this is skipped and the usual 5166 is used.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port)) builder.WebHost.UseUrls($"http://+:{port}");

var app = builder.Build();

app.UseCors();

// STEP 4: Turn any Problem we threw into a JSON error the app can show the user
//   Everything else becomes a plain 500, so internal details never reach the client.
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (Problem problem)
    {
        context.Response.StatusCode = problem.Status;
        await context.Response.WriteAsJsonAsync(new { error = problem.Message });
    }
    catch (Exception error)
    {
        app.Logger.LogError(error, "Unhandled error on {Path}", context.Request.Path);
        context.Response.StatusCode = 500;
        await context.Response.WriteAsJsonAsync(new { error = "Something went wrong." });
    }
});

// STEP 5: Wire up the routes (see Reviews.cs and Ratings.cs)
Reviews.Map(app);
Ratings.Map(app);

// STEP 6: A plain health check, so you can confirm the service is up before demoing
app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.Run();

// Returned to the shell. 0 means a clean exit; the check at the top returns 1 on bad config.
return 0;
