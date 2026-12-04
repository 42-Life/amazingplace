-- NOTIFICATIONS, WINNERS AND ACCOUNT STATS


-- NOTIFICATIONS TABLE
-- One row per message in a user's inbox. read_at stays null until they open it.
-- challenge_id is text because challenges.id is text.
create table if not exists public.notifications (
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

create index if not exists notifications_account_created_idx
    on public.notifications (account_id, created_at desc);

-- the unread badge only ever counts rows where read_at is null
create index if not exists notifications_unread_idx
    on public.notifications (account_id) where read_at is null;

-- an account is told it won a given challenge once, however often the winner job runs
create unique index if not exists notifications_one_win_per_challenge_idx
    on public.notifications (account_id, challenge_id) where type = 'challenge_won';

alter table public.notifications enable row level security;

drop policy if exists "users view their own notifications" on public.notifications;
create policy "users view their own notifications"
    on public.notifications for select
                                                to authenticated
                                                using (account_id = public.current_account_id());

drop policy if exists "users update their own notifications" on public.notifications;
create policy "users update their own notifications"
    on public.notifications for update
                                                to authenticated
                                                using (account_id = public.current_account_id())
                                with check (account_id = public.current_account_id());

-- users can read their messages and mark them read, nothing else.
-- new messages only come from notify_challenge_winners() below.
revoke all on public.notifications from anon, authenticated;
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
  and c.voting_end_at < current_date;

grant select on public.challenge_winners to authenticated;


-- ACCOUNT STATS
-- Numbers for the stats card on the Account screen.
-- "entered" counts challenges the user has submitted to. challenge_entries can't be
-- used for this because free challenges never get a row there.
create or replace function public.my_account_stats()
returns table (challenges_entered integer, challenges_won integer)
language sql stable security definer set search_path = public
as $$
select
    (select count(distinct challenge_id)::integer
     from submissions
     where account_id = public.current_account_id()),
    (select count(distinct challenge_id)::integer
     from challenge_winners
     where account_id = public.current_account_id());
$$;

revoke execute on function public.my_account_stats() from public, anon;
grant execute on function public.my_account_stats() to authenticated;


-- WINNER MESSAGES
-- Sends one "you won" message per winning account once voting has closed.
-- Safe to run as often as you like: the unique index above skips anyone already told.
create or replace function public.notify_challenge_winners()
returns void
language plpgsql security definer set search_path = public
as $$
begin
insert into notifications (account_id, type, title, body, challenge_id)
select w.account_id,
       'challenge_won',
       'You won!',
       'Your entry won "' || c.title || '" with ' || w.vote_count
           || case when w.vote_count = 1 then ' vote.' else ' votes.' end,
       c.id
from (
         -- one row per account, even if two of their entries tied
         select distinct on (challenge_id, account_id) challenge_id, account_id, vote_count
         from challenge_winners
         order by challenge_id, account_id, vote_count desc
     ) w
         join challenges c on c.id = w.challenge_id
    on conflict do nothing;
end;
$$;

revoke execute on function public.notify_challenge_winners() from public, anon, authenticated;

notify pgrst, 'reload schema';


-- Not part of this migration: schedule notify_challenge_winners() hourly with pg_cron.
-- Enable the extension in the dashboard first, then run in the SQL editor:
--   select cron.schedule('notify-challenge-winners', '0 * * * *', 'select public.notify_challenge_winners()');