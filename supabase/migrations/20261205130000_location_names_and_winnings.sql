-- LOCATION NICKNAMES AND PRIZE MONEY
--
-- Three things:
--   1. challenges.location_name — a human name for the spot a creator picked ("The BU Beach"),
--      so a challenge isn't identified by raw coordinates.
--   2. challenge_winnings — a ledger of what each winner was awarded. Money is recorded here
--      rather than recomputed on demand: votes can be added or removed and entries refunded,
--      and a prize someone was already told about must not silently change afterwards.
--   3. settle_my_wins() — lets the app settle and read its own wins on launch, so the
--      "you won" popup works whether or not the pg_cron job below has been scheduled.


-- 1. LOCATION NICKNAME
-- Optional: null means the challenge is shown by its coordinates, as before.
-- The constraint rejects a blank or whitespace-only name so '' can't stand in for null,
-- which would leave the app deciding between two different kinds of "no nickname".
alter table public.challenges add column if not exists location_name text;

alter table public.challenges drop constraint if exists challenges_location_name_check;
alter table public.challenges add constraint challenges_location_name_check check (
    location_name is null or char_length(trim(location_name)) between 1 and 60
);

-- The nickname is only a label, so unlike the coordinates it stays editable after a challenge
-- begins. validate_challenge_edit() already allows it by not listing it among the frozen columns;
-- this adds the same length check the constraint makes, for a readable error message.
--
-- The rest of the body is unchanged from supabase/schema/functions.sql. It is repeated in full
-- because create or replace has no way to patch one branch of an existing function, and copying
-- the older version out of the paid-entries migration would have undone the date guards added
-- since. Keep the two in step when either changes.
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


-- 2. ONE WIN MESSAGE PER CHALLENGE
-- notify_challenge_winners() ends with "on conflict do nothing", but the table it was created
-- against has no constraint for that to catch. Without this index every run of the function
-- inserts another copy of the same "You won!" message.
create unique index if not exists notifications_one_win_per_challenge_idx
    on public.notifications (account_id, challenge_id) where type = 'challenge_won';


-- 3. THE WINNINGS LEDGER
-- One row per winner per challenge: what they were awarded, and whether it has been paid.
-- The pot and the number of winners are stored alongside the share so a past award can be
-- explained ("$15.00 — a third of a $45.00 pot") without re-deriving it from live data.
create table if not exists public.challenge_winnings (
    id uuid not null default gen_random_uuid(),
    account_id uuid not null,
    challenge_id text not null,
    amount_cents integer not null,      -- this winner's share of the pot
    pot_cents integer not null,         -- every paid entry fee for the challenge, added up
    winner_count integer not null,      -- how many accounts shared the pot (more than 1 on a tie)
    status text not null default 'pending',
    awarded_at timestamptz not null default now(),
    paid_at timestamptz,

    constraint challenge_winnings_pkey primary key (id),
    constraint challenge_winnings_account_id_fkey foreign key (account_id)
        references public.accounts (id) on delete cascade,
    constraint challenge_winnings_challenge_id_fkey foreign key (challenge_id)
        references public.challenges (id) on delete cascade,
    -- An account wins a given challenge once, however many of its entries tied for the lead
    constraint challenge_winnings_account_challenge_key unique (account_id, challenge_id),
    constraint challenge_winnings_amount_check check (amount_cents >= 0),
    constraint challenge_winnings_pot_check check (pot_cents >= 0),
    constraint challenge_winnings_winner_count_check check (winner_count >= 1),
    constraint challenge_winnings_status_check check (status in ('pending', 'paid')),
    -- 'paid' is the only status with a payment date, and it always has one
    constraint challenge_winnings_paid_at_check check (
        (status = 'paid' and paid_at is not null) or (status <> 'paid' and paid_at is null)
    )
);

alter table public.challenge_winnings enable row level security;

create index if not exists challenge_winnings_account_idx
    on public.challenge_winnings (account_id, awarded_at desc);

drop policy if exists "users view their own winnings" on public.challenge_winnings;
create policy "users view their own winnings"
    on public.challenge_winnings for select
    to authenticated
    using (account_id = public.current_account_id());

-- Deliberately no insert, update or delete policy. Rows come only from the function below,
-- which derives every amount from the votes and the paid entry fees. If the app could write
-- here, a user could award themselves whatever they liked.
revoke all on table public.challenge_winnings from anon, authenticated;
grant select on table public.challenge_winnings to authenticated;
grant all on table public.challenge_winnings to service_role;


-- 4. WHAT A CHALLENGE'S POT IS WORTH
-- Every confirmed entry fee, added up. A free challenge has no entries here, so its pot is 0
-- and its winner gets the trophy without any money.
create or replace function public.challenge_pot_cents(p_challenge_id text)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $$
    select coalesce(sum(amount_cents), 0)::integer
    from public.challenge_entries
    where challenge_id = p_challenge_id
      and status = 'paid'
$$;

grant execute on function public.challenge_pot_cents(text) to authenticated, service_role;


-- 5. AWARD AND ANNOUNCE
-- Credits every winner of every closed challenge and sends each of them one message.
-- p_account_id limits the work to a single account, which is what settle_my_wins() uses;
-- null settles everyone, which is what the cron job uses.
--
-- Safe to run as often as you like. Both inserts end in "on conflict do nothing", and the
-- unique constraints mean an account already awarded or already told is skipped rather than
-- credited twice. That is what makes it safe to call on every app launch.
create or replace function public.settle_challenge_wins(p_account_id uuid default null)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
    -- STEP 1: Work out each winner's share and record it.
    insert into challenge_winnings (account_id, challenge_id, amount_cents, pot_cents, winner_count)
    select s.account_id,
           s.challenge_id,
           -- An even split, plus one cent to the first `remainder` winners so the shares always
           -- add back up to the pot. Three winners of a $10.00 pot get 334, 333 and 333 cents,
           -- never 333 each with a cent quietly disappearing.
           (s.pot_cents / s.winner_count)
               + case when s.payout_rank <= s.pot_cents % s.winner_count then 1 else 0 end,
           s.pot_cents,
           s.winner_count
    from (
        select w.account_id,
               w.challenge_id,
               public.challenge_pot_cents(w.challenge_id) as pot_cents,
               count(*) over (partition by w.challenge_id) as winner_count,
               -- Ordered by account id, not by when they entered, so the same winner gets the
               -- same share no matter which order accounts happen to be settled in
               row_number() over (partition by w.challenge_id order by w.account_id) as payout_rank
        from (select distinct challenge_id, account_id from challenge_winners) w
    ) s
    where p_account_id is null or s.account_id = p_account_id
    on conflict (account_id, challenge_id) do nothing;

    -- STEP 2: Tell each winner, naming the prize when there is one.
    --   This reads challenge_winnings rather than recomputing the pot, so the figure in the
    --   message is always the figure in the ledger.
    insert into notifications (account_id, type, title, body, challenge_id)
    select cw.account_id,
           'challenge_won',
           'You won!',
           'Your entry won "' || c.title || '"'
               || case when c.location_name is not null then ' at ' || c.location_name else '' end
               || case
                      when cw.amount_cents > 0 and cw.winner_count > 1
                          then '. You share the prize with '
                              || (cw.winner_count - 1)
                              || case when cw.winner_count = 2 then ' other winner' else ' other winners' end
                              || ': ' || to_char(cw.amount_cents / 100.0, 'FM$9,999,999.00') || ' is yours.'
                      when cw.amount_cents > 0
                          then '. You won the ' || to_char(cw.amount_cents / 100.0, 'FM$9,999,999.00') || ' prize.'
                      else '. Nice work!'
                  end,
           c.id
    from challenge_winnings cw
    join challenges c on c.id = cw.challenge_id
    where p_account_id is null or cw.account_id = p_account_id
    on conflict do nothing;

    -- STEP 3: Note which challenges have been fully settled, so the cron job's work is visible
    --   in the dashboard. Only meaningful when settling everyone: a single-account run leaves
    --   the challenge's other winners untouched.
    if p_account_id is null then
        update challenges
        set winners_notified_at = now()
        where winners_notified_at is null
          and voting_end_at < public.challenge_today();
    end if;
end;
$$;

revoke execute on function public.settle_challenge_wins(uuid) from public, anon, authenticated;
grant execute on function public.settle_challenge_wins(uuid) to service_role;


-- SETTLE EVERYONE (the scheduled job)
-- Kept under its old name so an already-scheduled cron entry keeps working.
create or replace function public.notify_challenge_winners()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    perform public.settle_challenge_wins(null);
end;
$$;

revoke execute on function public.notify_challenge_winners() from public, anon, authenticated;
grant execute on function public.notify_challenge_winners() to service_role;


-- SETTLE ME (called by the app on launch)
-- Why this exists: the winner popup can't wait on a cron job that may not be scheduled, and
-- every minute between voting closing and the job running is a winner who opens the app and is
-- told nothing. This hands the caller their own wins immediately.
--
-- It is safe to expose because the account is taken from the session, never from an argument:
-- a user can only ever settle themselves, and the amounts still come from the votes and the
-- confirmed entry fees rather than from anything they can set.
create or replace function public.settle_my_wins()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_account_id uuid := public.current_account_id();
begin
    if v_account_id is null then
        return;
    end if;
    perform public.settle_challenge_wins(v_account_id);
end;
$$;

revoke execute on function public.settle_my_wins() from public, anon;
grant execute on function public.settle_my_wins() to authenticated;


-- 6. MY WINNINGS
-- The list behind the Winnings screen: what was won, where, and whether it has been paid.
create or replace function public.my_winnings()
returns table (
    challenge_id text,
    challenge_title text,
    location_name text,
    amount_cents integer,
    pot_cents integer,
    winner_count integer,
    status text,
    awarded_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
    select cw.challenge_id, c.title, c.location_name, cw.amount_cents,
           cw.pot_cents, cw.winner_count, cw.status, cw.awarded_at
    from challenge_winnings cw
    join challenges c on c.id = cw.challenge_id
    where cw.account_id = public.current_account_id()
    order by cw.awarded_at desc
$$;

revoke execute on function public.my_winnings() from public, anon;
grant execute on function public.my_winnings() to authenticated;


-- 7. ACCOUNT STATS, NOW WITH MONEY
-- money_won_cents comes from the ledger, not from the live pots, so it matches what each
-- Winnings row says to the cent.
--
-- Dropped first, not replaced: this function already exists returning two columns, and
-- "create or replace" cannot add a third. Postgres refuses with
--   cannot change return type of existing function (SQLSTATE 42P13)
-- because the row type defined by its OUT parameters would change. The grants below are
-- reissued after the drop, since dropping a function takes its privileges with it.
drop function if exists public.my_account_stats();

create function public.my_account_stats()
returns table (challenges_entered integer, challenges_won integer, money_won_cents integer)
language sql
stable
security definer
set search_path = public
as $$
select
    (select count(distinct challenge_id)::integer
     from submissions
     where account_id = public.current_account_id()),
    (select count(distinct challenge_id)::integer
     from challenge_winners
     where account_id = public.current_account_id()),
    (select coalesce(sum(amount_cents), 0)::integer
     from challenge_winnings
     where account_id = public.current_account_id());
$$;

revoke execute on function public.my_account_stats() from public, anon;
grant execute on function public.my_account_stats() to authenticated;

notify pgrst, 'reload schema';


-- Still worth scheduling, so winners are credited and told even while the app is closed
-- (settle_my_wins only runs when someone opens it). Enable pg_cron in the dashboard, then:
--   select cron.schedule('notify-challenge-winners', '0 * * * *', 'select public.notify_challenge_winners()');
