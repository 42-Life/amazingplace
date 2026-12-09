-- FUNCTIONS AND TRIGGER FUNCTIONS
-- Shared by the tables' row level security (RLS) policies and triggers. The triggers themselves
-- are created next to their tables (challenges.sql, submissions.sql, votes.sql, comments.sql, auth.sql).
--
-- Terms used below:
--   stable            the result can't change within one query, so Postgres may call it once per
--                     statement instead of once per row. Matters because policies run on every row.
--   security definer  runs with the privileges of the function's owner instead of the caller's,
--                     so it can read rows the caller's own policies would hide. Used sparingly.
--   set search_path   pins which schema unqualified names like "accounts" resolve to. Without it,
--                     a security definer function could be tricked into using a look-alike table.
--
-- Keep comments out of function bodies: a body must match its migration exactly, or the next
-- declarative sync re-creates the function for no reason.

-- WHO IS SIGNED IN?
-- Returns the accounts.id of the signed-in user (null if nobody is).
-- auth.uid() gives the login's id from the request's token; every table points at accounts.id
-- instead, so this does the lookup. Used as the default for account_id columns, so a row is
-- automatically filled in as the person inserting it, and in almost every RLS policy.
-- security definer so the lookup always works, whatever policies apply to accounts.
create or replace function public.current_account_id()
returns uuid
language sql
stable
security definer
set search_path to 'public'
as $$
    select id from public.accounts where auth_user_id = auth.uid()
$$;

-- NEW SIGN-UP -> NEW ACCOUNT ROW
-- Runs after Supabase creates a login (trigger on_auth_user_created, in auth.sql) and creates the
-- matching accounts row, using the username the app sent along as sign-up metadata.
-- security definer because the insert happens as Supabase's auth service, which has no rights of its
-- own on public.accounts. If the insert fails (e.g. the username is taken) the whole sign-up fails.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
    insert into public.accounts (auth_user_id, username)
    values (new.id, new.raw_user_meta_data ->> 'username');
    return new;
end;
$$;

grant all on function public.current_account_id() to anon, authenticated, service_role;
grant all on function public.handle_new_user() to anon, authenticated, service_role;

-- "Today" for challenge dates: the calendar day in Boston, where every challenge so far is.
-- current_date is UTC, which would close entries at 7 pm Eastern on the last day.
create or replace function public.challenge_today()
returns date
language sql
stable
set search_path to 'public'
as $$
    select (now() at time zone 'America/New_York')::date
$$;

grant execute on function public.challenge_today() to anon, authenticated, service_role;

-- Which phase a challenge is in: 'upcoming', 'entry', 'voting' or 'closed' (null if no such challenge).
-- Matches getChallengePhase in src/utils/challenge-dates.ts. Used by the submissions and votes policies.
create or replace function public.challenge_phase(p_challenge_id text)
returns text
language sql
stable
set search_path to 'public'
as $$
    select case
        when public.challenge_today() < c.start_at then 'upcoming'
        when public.challenge_today() <= c.end_at then 'entry'
        when public.challenge_today() <= c.voting_end_at then 'voting'
        else 'closed'
    end
    from public.challenges c
    where c.id = p_challenge_id
$$;

grant execute on function public.challenge_phase(text) to anon, authenticated, service_role;

-- Fills in three days of voting when a challenge is created without a voting end date
-- (e.g. by an app build that doesn't know about voting yet).
create or replace function public.set_default_voting_end_at()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
    if new.voting_end_at is null then
        new.voting_end_at := new.end_at + 3;
    end if;
    return new;
end;
$$;

-- CHALLENGE EDIT RULES (trigger: before update on challenges)
-- Enforce edit rules on the server too, including when a form stays open overnight.
-- The same rules as validateChallengeEdits in src/lib/challenges.ts; this copy is the one that
-- actually protects the data, since a modified or out-of-date app could skip the app's checks.
--   - id, creation time, radius, media type and entry fee can never change. The entry fee is fixed
--     at creation, like the radius and media type: letting a creator raise it afterwards would
--     change the deal for everyone who already paid to get in.
--   - Title and description keep their length limits.
--   - The entry end date locks once entries close, and the voting end date once voting closes.
--   - The start date and location lock once the challenge has begun.
--   - start <= entries close < voting ends, always.
-- "is distinct from" is used rather than <> because it treats null as a value, so a change from
-- null to something (or back) still counts as a change. Raising an exception cancels the update,
-- and the app shows the message.
create or replace function public.validate_challenge_edit()
returns trigger
language plpgsql
set search_path to 'public'
as $$
declare
    today date := public.challenge_today();
begin
    if new.id is distinct from old.id
       or new.created_at is distinct from old.created_at
       or new.radius_m is distinct from old.radius_m
       or new.media_type is distinct from old.media_type
       or new.price_cents is distinct from old.price_cents
       or (old.creator_account_id is not null and new.creator_account_id is distinct from old.creator_account_id) then
        raise exception 'Challenge identity, creator, radius, media type and entry fee cannot be changed.';
    end if;

    if new.title is distinct from old.title and char_length(trim(new.title)) not between 1 and 80 then
        raise exception 'Title must be 1 to 80 characters.';
    end if;
    if new.description is distinct from old.description
       and (new.description is null or char_length(trim(new.description)) not between 1 and 500) then
        raise exception 'Description must be 1 to 500 characters.';
    end if;
    -- The nickname is only a label, so unlike the coordinates below it stays editable after a
    -- challenge has begun. Not listed among the frozen columns above for that reason.
    if new.location_name is distinct from old.location_name
       and new.location_name is not null
       and char_length(trim(new.location_name)) not between 1 and 60 then
        raise exception 'A location nickname must be 1 to 60 characters.';
    end if;

    if new.end_at is distinct from old.end_at then
        if old.end_at < today then
            raise exception 'The entry end date cannot change after entries have closed.';
        end if;
        if new.end_at <= today then
            raise exception 'The end date must be after today.';
        end if;
    end if;
    if new.start_at is distinct from old.start_at then
        if old.start_at <= today then
            raise exception 'The start date cannot change after the challenge has begun.';
        end if;
        if new.start_at < today then
            raise exception 'The start date cannot be in the past.';
        end if;
    end if;
    if (new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at)
       and new.end_at < new.start_at then
        raise exception 'The end date cannot be before the start date.';
    end if;

    if new.voting_end_at is distinct from old.voting_end_at then
        if old.voting_end_at < today then
            raise exception 'The voting end date cannot change after voting has closed.';
        end if;
        if new.voting_end_at < today then
            raise exception 'The voting end date cannot be in the past.';
        end if;
    end if;
    if (new.end_at is distinct from old.end_at or new.voting_end_at is distinct from old.voting_end_at)
       and new.voting_end_at <= new.end_at then
        raise exception 'Voting must end after the entry end date.';
    end if;

    if new.latitude is distinct from old.latitude or new.longitude is distinct from old.longitude then
        if old.start_at <= today then
            raise exception 'The location cannot change after the challenge has begun.';
        end if;
        if not (new.latitude between -90 and 90 and new.longitude between -180 and 180) then
            raise exception 'Choose valid latitude and longitude coordinates.';
        end if;
    end if;
    return new;
end;
$$;

-- May this account submit to this challenge?
-- Never true for the challenge's own creator. For everyone else, true for a free challenge, and
-- for a paid one once Stripe has confirmed their entry fee. Used by the submissions insert and
-- update policies, so this is enforced by the database and not only by the app's buttons.
--
-- security definer: the caller may not be allowed to read challenge_entries rows that
-- aren't theirs, but this function has to read them to answer the question.
create or replace function public.has_challenge_access(p_challenge_id text, p_account_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
    select p_account_id is not null and exists (
        select 1 from public.challenges c
        where c.id = p_challenge_id
          -- "is distinct from", not "<>": old challenges with no recorded creator stay open to everyone
          and c.creator_account_id is distinct from p_account_id
          and (
              c.price_cents = 0
              or exists (
                  select 1 from public.challenge_entries e
                  where e.challenge_id = c.id
                    and e.account_id = p_account_id
                    and e.status = 'paid'
              )
          )
    )
$$;

grant execute on function public.has_challenge_access(text, uuid) to authenticated, service_role;

-- A submission must match its challenge's media type (no photos in a video challenge, and vice versa).
create or replace function public.validate_submission_media_type()
returns trigger
language plpgsql
set search_path to 'public'
as $$
declare
    challenge_media_type text;
begin
    select media_type into challenge_media_type from public.challenges where id = new.challenge_id;
    if challenge_media_type is not null and new.media_type is distinct from challenge_media_type then
        raise exception 'This challenge only accepts % submissions.', challenge_media_type;
    end if;
    return new;
end;
$$;

-- Changing a submission may only swap its photo or video (and where and how long it was captured).
-- Row level security can't compare old and new values, so a trigger does it.
create or replace function public.validate_submission_update()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
    if new.id <> old.id
       or new.account_id <> old.account_id
       or new.challenge_id <> old.challenge_id
       or new.media_type <> old.media_type
       or new.created_at <> old.created_at then
        raise exception 'Only a submission''s photo or video can be changed.';
    end if;
    return new;
end;
$$;

-- A vote can only switch submissions within the same challenge.
-- Row level security can't compare old and new values, so a trigger does it.
create or replace function public.validate_vote_update()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
    if new.account_id <> old.account_id then
        raise exception 'A vote''s account can''t be changed.';
    end if;
    if new.challenge_id <> old.challenge_id then
        raise exception 'A vote can''t be moved to another challenge.';
    end if;
    return new;
end;
$$;

-- Editing a comment may only change its text.
-- Row level security can't compare old and new values, so a trigger does it.
-- It also stamps edited_at itself, so the app can't fake or skip the "edited" mark.
create or replace function public.validate_comment_update()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
    if new.id <> old.id
       or new.account_id <> old.account_id
       or new.submission_id <> old.submission_id
       or new.created_at <> old.created_at then
        raise exception 'Only a comment''s text can be changed.';
    end if;
    if new.body is distinct from old.body then
        new.edited_at := now();
    else
        new.edited_at := old.edited_at;
    end if;
    return new;
end;
$$;

-- Nobody may vote for their own submission.
-- Runs on insert and on update, so a vote can't be cast for, or moved onto, the voter's own entry.
create or replace function public.prevent_self_vote()
returns trigger
language plpgsql
set search_path to 'public'
as $$
begin
    if exists (
        select 1 from public.submissions s
        where s.id = new.submission_id and s.account_id = new.account_id
    ) then
        raise exception 'You can''t vote for your own submission.';
    end if;
    return new;
end;
$$;
