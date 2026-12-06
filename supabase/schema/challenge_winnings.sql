-- PRIZE MONEY
-- What each winner was awarded, and the functions that award it.
--
-- A challenge's prize is its pot: every entry fee that Stripe confirmed for it. The winner
-- takes the lot, or an even share of it when votes tie. Free challenges have no pot, so their
-- winner gets the trophy and nothing else.
--
-- Nothing is paid out yet. A row sits at 'pending' until a human sends the money, which is
-- deliberate: paying winners automatically needs Stripe Connect accounts for them, and the
-- ledger has to exist before any of that can be built on top of it.


-- THE LEDGER
-- One row per winner per challenge. The pot and the number of winners are stored next to the
-- share so a past award can be explained ("$15.00 — a third of a $45.00 pot") without
-- re-deriving it from data that has since moved on.
--
-- Why store this at all, instead of computing it when the Account screen asks? Because votes
-- can be cast and withdrawn and entries can be refunded. A prize someone has already been
-- told they won must not quietly change afterwards.
create table public.challenge_winnings (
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
    -- An account wins a given challenge once, however many of its entries tied for the lead.
    -- settle_challenge_wins() relies on this to stay safe to re-run.
    constraint challenge_winnings_account_challenge_key unique (account_id, challenge_id),
    constraint challenge_winnings_amount_check check (amount_cents >= 0),
    constraint challenge_winnings_pot_check check (pot_cents >= 0),
    constraint challenge_winnings_winner_count_check check (winner_count >= 1),
    constraint challenge_winnings_status_check check (status in ('pending', 'paid')),
    -- 'paid' is the only status that means money left, so it's the only one with a time
    constraint challenge_winnings_paid_at_check check (
        (status = 'paid' and paid_at is not null) or (status <> 'paid' and paid_at is null)
    )
);

alter table public.challenge_winnings enable row level security;

create index challenge_winnings_account_idx
    on public.challenge_winnings (account_id, awarded_at desc);

create policy "users view their own winnings"
    on public.challenge_winnings for select
    to authenticated
    using (account_id = public.current_account_id());

-- Deliberately no insert, update or delete policy. Rows come only from the function below,
-- which derives every amount from the votes and the confirmed entry fees. If the app could
-- write here, a user could award themselves whatever they liked.
revoke all on table public.challenge_winnings from anon, authenticated;
grant select on table public.challenge_winnings to authenticated;
grant all on table public.challenge_winnings to service_role;


-- WHAT A CHALLENGE'S POT IS WORTH
-- Every confirmed entry fee, added up. Security definer because users may only read their own
-- rows in challenge_entries, yet anyone may see what a challenge is worth.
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

-- Revoked from public and anon first: a new function is executable by PUBLIC unless you say
-- otherwise, and that matters here because security definer lets this read challenge_entries,
-- which no ordinary role may select from. The pot also gives away how many people paid to
-- enter, and nothing before sign-in needs to know that.
revoke all on function public.challenge_pot_cents(text) from public, anon;
grant execute on function public.challenge_pot_cents(text) to authenticated, service_role;


-- AWARD AND ANNOUNCE
-- Credits every winner of every closed challenge and sends each of them one message.
-- p_account_id limits the work to a single account, which is what settle_my_wins() uses;
-- null settles everyone, which is what the scheduled job uses.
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

    -- STEP 3: Note which challenges have been fully settled, so the scheduled job's work is
    --   visible in the dashboard. Only meaningful when settling everyone: a single-account run
    --   leaves the challenge's other winners untouched.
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


-- MY WINNINGS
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

notify pgrst, 'reload schema';


-- Worth scheduling, so winners are credited and told even while the app is closed
-- (settle_my_wins only runs when someone opens it). Enable pg_cron in the dashboard, then:
--   select cron.schedule('notify-challenge-winners', '0 * * * *', 'select public.notify_challenge_winners()');
