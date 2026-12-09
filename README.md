# Amazing Place

A mobile app for location-based photo and video challenges. Challenges are pinned to real places
on a map; people go there, capture an entry from inside the challenge's area, and once entries
close everyone votes on the winner. Anyone can create a challenge, optionally with an entry fee.

Built with [Expo](https://expo.dev) (React Native) and Expo Router, on a hosted
[Supabase](https://supabase.com) backend (Postgres, auth, storage and edge functions).

## Project layout

| Folder | What's in it |
|---|---|
| `src/app/` | Screens. Every file is a route ([Expo Router](https://docs.expo.dev/router/introduction)); `_layout.tsx` files define the navigators. |
| `src/components/`, `src/hooks/` | UI pieces and hooks shared between screens. |
| `src/lib/` | Everything that talks to Supabase, Stripe or the reviews service. |
| `src/utils/`, `src/constants/` | Pure helpers (dates, prices, media), types, theme and styles. |
| `supabase/` | Database schema, migrations, edge functions and one-off SQL scripts. See below. |
| `server/ReviewsApi/` | Optional C# service for reviews and ratings. See below. |
| `tests/` | Unit tests for the pure helpers. |

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root. It's gitignored; ask a teammate for the values.

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...   # optional, only paid challenges need it
   EXPO_PUBLIC_REVIEWS_API_URL=http://localhost:5166 # optional, see "Reviews and ratings service"
   ```

3. Start the app

   ```bash
   npx expo start
   ```

   The app uses native modules (camera, maps, Stripe), so use a
   [development build](https://docs.expo.dev/develop/development-builds/introduction/)
   (`npx expo run:ios` / `npx expo run:android`, or `eas build --profile development`).

## Checks

```bash
npm test            # unit tests (dates, stats, media limits, prices)
npx expo lint       # lint
npx tsc --noEmit    # typecheck
```

## Database (Supabase)

### How it works

- The app's data lives in a **hosted Supabase project**, which is a Postgres database plus login (auth) and file storage.
- The repo keeps the database structure in two forms:

| Folder | What it is | Do you edit it? |
|---|---|---|
| `supabase/schema/` | What the database **should look like right now**: tables, constraints, policies, functions, triggers. One file per table, plus `functions.sql` and `auth.sql`. | **Yes**, this is where you make changes. |
| `supabase/migrations/` | The **history of changes**, as SQL files that run in order. The hosted database remembers which ones it has already run. | No, these are generated. |

The flow is: edit `schema/` → the CLI writes a migration → you push the migration to the hosted database.

### One-time setup

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) (v3 or newer) and [Docker Desktop](https://www.docker.com/products/docker-desktop/).
2. Log in and link the repo to the hosted project:

   ```bash
   supabase login
   supabase link --project-ref xtrhhafbmiygsurnxobg
   ```

   `link` asks for the **database password**. That's not your Supabase account password. Ask a teammate, or reset it in the dashboard under Project Settings → Database.

### Making a change

1. **Pull first** (`git pull`), so you're working from the latest migrations.
2. **Edit the SQL** in `supabase/schema/`. Example: to make a column required, change `latitude double precision,` to `latitude double precision not null,`.
3. **Generate a migration** (Docker must be running):

   ```bash
   supabase db schema declarative sync --name short_description_of_change
   ```

   This compares `schema/` to `migrations/` and writes the difference to a new file in `supabase/migrations/`.
4. **Read the new migration.** The tool guesses. A renamed column, for example, can come out as "drop column + add column", which deletes that column's data. Fix the SQL by hand if needed.
5. **Push it to the hosted database:**

   ```bash
   supabase db push --remote
   ```

   This only runs migrations the hosted database hasn't run yet.
6. **Commit** the `schema/` change and the new migration together.

### Rules

- **Don't change the schema in the Supabase dashboard.** The repo won't know about it. If it happens anyway, run `supabase db pull --remote` to bring it into `migrations/`, then update `schema/` to match.
- **Don't edit a migration after it's been pushed.** Fix mistakes with a new migrations.
- **Check existing data before adding rules.** For example, making a column `not null` fails if any row already has an empty value in that column. Fix or delete those rows first.
- **Changing data** (insert/update/delete rows) doesn't belong in `schema/`. Run `supabase migration new <name>`, write the SQL in the new file, and push it. Or directly change the data in the Supabase console.
- **CLI v3 uses a local database by default.** Add `--remote` to `db push` and `db pull` to target the hosted project.

## Challenge management

The Managing view lists challenges owned by the signed-in account. New challenges record `creator_account_id`; challenges created before this field was added have no recorded owner and need an explicit owner assignment in the database before they appear here. Do not infer ownership from photo submissions.

Editing rules are checked in `src/lib/challenges.ts` (`validateChallengeEdits`) and again by the `validate_challenge_edit` database trigger, so a stale app can't get around them. The database uses its current calendar date when enforcing start and end date restrictions.

A paid challenge can't be deleted once someone has paid to enter it. The delete policy on `challenges` enforces this, and the edit form shows a note instead of the Delete button.

## Entry location

An entry only counts if it was captured inside the challenge's circle (`radius_m` metres around
its pin). The app checks this before uploading, in `checkCaptureLocation` in `src/lib/photos.ts`;
a video's start and end points are both checked, so nobody can start inside and walk out while
filming. The database stores where each entry was taken but does not compare it to the circle.
To test a challenge from somewhere else, set `ENFORCE_CAPTURE_RADIUS` to `false` in that file,
and set it back before committing.

## Creators can't enter their own challenges

This goes for free and paid challenges. The `has_challenge_access()` database function refuses the
submission, and the challenge screen shows creators a note instead of the entry button.

## One entry per person

Each account can submit to a challenge once. The `submissions_account_challenge_key` constraint
enforces it; the app also checks before uploading.

Once you've entered, the entry button becomes a grey **Change Submission** button, which swaps your
photo or video for a new one. It works until entries close, and the entry keeps its comments.

## Preview photos

A challenge can carry one optional preview photo, picked from the creator's photo library on
step 1 of the New Challenge form. It's what the card on the map shows when someone taps the pin,
so people can see the spot before opening the challenge. A challenge without one looks exactly
as it did before.

- The photo goes in the **`challenge-previews`** storage bucket, under `<auth user id>/`, which is
  the only folder the storage policies let a user write to. The challenge row keeps its path in
  `challenges.preview_path` (null means no preview).
- It's uploaded in `createChallenge`, after every other check has passed, so a form that gets
  rejected never leaves a photo behind. If the insert then fails, the file is deleted.
- The bucket takes JPEG, PNG and WebP up to 5 MiB. The picker opens with `allowsEditing`, and the
  editor hands back a JPEG — that's what keeps an iPhone's HEIC originals, which the bucket would
  refuse, from ever being picked. `getPreviewFile` in `src/utils/media.ts` checks the format
  anyway, before the file is read.
- A preview is **not** a submission: nothing checks where it was taken, and it never appears in
  the entries grid. That's why it lives in `src/lib/challenge-previews.ts` rather than in
  `src/lib/photos.ts`.

Previews can't be changed after creation yet — the Managing view doesn't offer it. Nothing in the
database stops it (`preview_path` isn't one of the frozen columns in `validate_challenge_edit`),
so adding it is an edit-form change, not a migration.

## Paid challenges (Stripe)

A challenge can have an entry fee. Free challenges (`price_cents = 0`) work exactly as before
and never touch Stripe.

### How it works

1. The creator sets a fee in the New Challenge form. It's stored in `challenges.price_cents`
   as whole cents, and can't be changed afterwards (a database trigger refuses it).
2. On a paid challenge, the button on the challenge screen reads "Pay $5.00 to enter".
   Tapping it calls the `create-entry-payment` edge function, which creates a Stripe
   PaymentIntent and opens Stripe's payment sheet. It refuses unless the challenge is in
   its entry phase, so nobody is charged for a challenge they can't submit to yet.
3. When the payment succeeds, Stripe calls the `stripe-webhook` edge function, which marks
   that person's row in `challenge_entries` as `paid`. **Only the webhook does this** — the
   app can't, which is why a user can't grant themselves entry.
4. The `submissions` insert policy calls `has_challenge_access()`, so an unpaid submission is
   refused by the database even if someone gets past the app's buttons.

Two rules hold this together, and both are worth keeping:

- **The amount comes from the database, never from the app.** The app sends a challenge id and
  nothing else, so a tampered request can't buy a $20 challenge for 50¢.
- **One definition of "now".** The edge function calls `challenge_phase()` rather than working
  the date out itself. It's the same function the `submissions` insert policy uses, so paying
  and submitting can't disagree — including about time zones, since the database counts days
  in America/New_York while a date built in an edge function would be UTC.

- **The secret key lives only in the edge functions.** The app holds the publishable key
  (`pk_`), which can start payments and nothing else. If you ever find an `sk_` or `rk_` key
  under `src/`, it's in the wrong place — roll it in the Stripe dashboard.

### One-time setup

1. Get test API keys. With no Stripe account, [the Stripe CLI](https://docs.stripe.com/cli)
   can make a throwaway one:

   ```bash
   npm i -g @stripe/cli
   stripe sandbox create     # or `stripe login` for an existing account
   ```

2. Put the publishable key in `.env.local` next to the Supabase ones:

   ```
   EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

   Without it the app still runs; only paid challenges stop, with a message saying so.

3. Give the edge functions the secret key. These are set on the hosted project, not committed:

   ```bash
   supabase secrets set STRIPE_SECRET_KEY=rk_test_...
   supabase functions deploy create-entry-payment
   supabase functions deploy stripe-webhook
   ```

   Prefer a [restricted key](https://docs.stripe.com/keys#manage-your-api-keys) (`rk_`) with
   write access to Customers, Customer Sessions and PaymentIntents over a full `sk_` key.

4. Point Stripe at the webhook. In the Stripe dashboard add an endpoint for
   `https://<project-ref>.supabase.co/functions/v1/stripe-webhook`, subscribed to
   `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded` and
   `charge.dispute.closed`. Then store its signing secret:

   ```bash
   supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
   ```

### Testing

The Stripe SDK has native code, so **Expo Go can't open the payment sheet**. Use a development
build (`npx expo run:ios`, or `eas build --profile development`).

Forward webhooks to a local function with `stripe listen --forward-to localhost:54321/functions/v1/stripe-webhook`
(use the `whsec_` it prints, not the dashboard's). Pay with card `4242 4242 4242 4242`, any
future expiry and any CVC; `4000 0025 0000 3155` forces a 3D Secure prompt and
`4000 0000 0000 9995` is declined. The full list is in
[Stripe's testing docs](https://docs.stripe.com/testing).

No real money moves while the keys are test keys. Switch to live keys only when the team
decides to, and never commit either kind.

## "Give me a challenge" (OpenAI)

The Create tab has a card where you pick a category, optionally type some extra context, and
tap **Generate challenge**. The idea opens the normal New Challenge form with the name,
description and category filled in; you still pick the location, dates and entry type.

The app never talks to OpenAI directly. It calls the `generate-challenge` edge function
(`supabase/functions/generate-challenge/index.ts`), which reads the key from a Supabase secret
and uses `gpt-4o-mini`. Set it up once on the hosted project:

```bash
supabase secrets set OPENAI_API_KEY=sk-...
supabase functions deploy generate-challenge
```

## Demo challenges

`supabase/scripts/seed-demo-challenges.sql` adds 15 demo challenges around Boston. It's safe to
rerun: challenges that already exist are skipped. Set `creator_username` at the top to the
account that should own them (the script stops with an error if no account has that username),
then either paste it into the dashboard's SQL editor or run:

```bash
supabase db query --remote -f supabase/scripts/seed-demo-challenges.sql
```

## December video challenges

`supabase/scripts/2026-12-video-challenges.sql` creates the five video challenges that run
Nov 30 to Dec 12, 2026. Unlike the demo seed it is all or nothing: if any of its ids is already
taken it stops and creates none. Set `creator_username` at the top before running it the same way.

Both scripts are one-off data changes, not migrations, so they stay out of `supabase/migrations/`.

## Reviews and ratings service (optional)

`server/ReviewsApi/` is a small ASP.NET Core service that comments and votes can go through
instead of going straight to Supabase. It forwards each caller's own login token, so the row
level security rules in `supabase/schema/` still decide what's allowed either way.

It's off unless `EXPO_PUBLIC_REVIEWS_API_URL` is set in `.env.local`; without it the app talks
to Supabase directly. To run it locally:

1. Fill in `Supabase:Url` and `Supabase:AnonKey` in `server/ReviewsApi/appsettings.json`
   (the same two values as `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
   Never use the service_role key there.
2. Start it:

   ```bash
   cd server/ReviewsApi && dotnet run
   ```

3. Add `EXPO_PUBLIC_REVIEWS_API_URL=http://localhost:5166` to `.env.local` and restart the dev
   server. On a physical phone use the computer's LAN address instead of `localhost`.

Hosting it (Dockerfile, environment variables, https) is covered at the top of
`server/ReviewsApi/Program.cs`.
