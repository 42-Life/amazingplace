-- NOTIFICATIONS, WINNERS AND ACCOUNT STATS
-- The prize money that goes with a win lives in supabase/schema/challenge_winnings.sql.


-- NOTIFICATIONS TABLE
-- One row per message in a user's inbox. read_at stays null until they open it.
-- challenge_id is text because challenges.id is text.
create table public.notifications (
    id           uuid not null default gen_random_uuid(),
    account_id   uuid not null,
    type         text not null default 'system',        -- 'challenge_won', etc.
    title        text not null,
    body         text not null,
    challenge_id text,
    read_at      timestamptz,
    created_at   timestamptz not null default now(),

    constraint notifications_pkey primary key (id),
    constraint notifications_account_id_fkey foreign key (account_id)
        references public.accounts (id) on delete cascade,
    constraint notifications_challenge_id_fkey foreign key (challenge_id)
        references public.challenges (id) on delete set null
);

create index notifications_account_created_idx
    on public.notifications (account_id, created_at desc);

-- the unread badge only ever counts rows where read_at is null
create index notifications_unread_idx
    on public.notifications (account_id) where read_at is null;

-- An account is told it won a given challenge once, however often the settle job runs.
-- This is what the "on conflict do nothing" in settle_challenge_wins relies on; without it
-- every run inserts another copy of the same "You won!" message.
create unique index notifications_one_win_per_challenge_idx
    on public.notifications (account_id, challenge_id) where type = 'challenge_won';

alter table public.notifications enable row level security;

create policy "users view their own notifications"
    on public.notifications for select
    to authenticated
    using (account_id = public.current_account_id());

create policy "users update their own notifications"
    on public.notifications for update
    to authenticated
    using (account_id = public.current_account_id())
    with check (account_id = public.current_account_id());

-- Users can read their messages and mark them read, nothing else.
-- New messages only come from settle_challenge_wins() in challenge_winnings.sql.
revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (read_at) on table public.notifications to authenticated;
grant all on table public.notifications to service_role;

-- realtime, so the dot on the Account tab updates without a refresh
do $$
begin
    if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    ) then
        alter publication supabase_realtime add table public.notifications;
    end if;
end $$;


-- CHALLENGE WINNERS
-- Top-voted submission(s) in each challenge whose voting period has ended.
-- A tie means every tied submission wins.
create or replace view public.challenge_winners as
with counts as (
    select s.challenge_id, s.id as submission_id, s.account_id, count(v.id) as vote_count
    from public.submissions s
    left join public.votes v on v.submission_id = s.id
    group by s.challenge_id, s.id, s.account_id
), ranked as (
    select *, max(vote_count) over (partition by challenge_id) as top_count
    from counts
)
select r.challenge_id, r.submission_id, r.account_id, r.vote_count
from ranked r
join public.challenges c on c.id = r.challenge_id
where r.vote_count > 0
  and r.vote_count = r.top_count
  and c.voting_end_at < public.challenge_today();

grant select on public.challenge_winners to authenticated;


-- ACCOUNT STATS
-- Numbers for the stats card on the Account screen.
-- "entered" counts challenges the user has submitted to. challenge_entries can't be
-- used for this because free challenges never get a row there.
-- money_won_cents comes from the winnings ledger, not from the live pots, so it matches
-- what each row on the Winnings screen says to the cent.
--
-- Dropped before creating, because "create or replace" cannot change the set of OUT columns
-- an existing function returns (SQLSTATE 42P13). Adding money_won_cents to the two counts
-- this used to return is exactly that change.
drop function if exists public.my_account_stats();

create function public.my_account_stats()
returns table (challenges_entered integer, challenges_won integer, money_won_cents integer)
language sql stable security definer set search_path = public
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
