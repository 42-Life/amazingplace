-- CHALLENGES
-- One row per challenge: where it is, how big its area is, when it runs, and what it costs.
-- The id is a random UUID, filled in automatically. It's stored as text because older challenges
-- and the seed scripts use ids made from the title (e.g. "marsh-plaza-freeze-frame").
-- Dates are plain calendar dates, counted in Boston time (see challenge_today in functions.sql).

create table public.challenges (
    id text not null default gen_random_uuid()::text,
    title text not null,
    description text,
    latitude double precision not null,
    longitude double precision not null,
    created_at timestamptz not null default now(),
    end_at date not null,                -- last day of the entry period
    start_at date not null,              -- first day of the entry period
    voting_end_at date not null,         -- last day of the voting period (filled in as end_at + 3 if left out)
    radius_m double precision not null default 100,   -- entries must be captured within this many meters of the pin
    -- Filled in automatically as the person creating it. Nullable only because challenges
    -- made before this column existed have no recorded creator.
    creator_account_id uuid default public.current_account_id(),
    media_type text not null default 'photo',
    price_cents integer not null default 0,
    tags text[] not null default array['other']::text[],
    -- Optional preview photo, as its path in the "challenge-previews" bucket. Null means none.
    preview_path text,
    -- Optional human name for the spot ("The BU Beach"), so a challenge isn't identified by
    -- raw coordinates. Null means none, and the app falls back to showing latitude/longitude.
    location_name text,
    -- When the winners of this challenge were credited and told. Null until that has happened.
    -- See settle_challenge_wins() in challenge_winnings.sql.
    winners_notified_at timestamptz,

    constraint challenges_pkey primary key (id),
    constraint challenges_creator_account_id_fkey foreign key (creator_account_id)
        references public.accounts (id) on delete cascade,
    constraint challenges_radius_m_check check (radius_m > 0),
    constraint challenges_media_type_check check (media_type in ('photo', 'video')),
    -- Voting starts the day after entries close, so it has to end after that
    constraint challenges_voting_end_at_check check (voting_end_at > end_at),
    -- A challenge is either free (0) or costs between 0.50 and 1,000.00 USD.
    -- The floor is Stripe's minimum charge for USD; anything under it is rejected by the API.
    constraint challenges_price_cents_check check (
        price_cents = 0 or price_cents between 50 and 100000
    ),
    -- A nickname is either absent or real text. Rejecting '' stops an empty string standing in
    -- for null, which would leave the app choosing between two different kinds of "no nickname".
    constraint challenges_location_name_check check (
        location_name is null or char_length(trim(location_name)) between 1 and 60
    ),
    -- Every challenge has 1 to 3 category tags, all from the known list.
    constraint challenges_tags_valid check (
        cardinality(tags) between 1 and 3
        and tags <@ array[
            'pranks_humor',
            'dares_skits',
            'everyday_life',
            'nature_scenery',
            'art_music',
            'sports_fitness',
            'photography',
            'food_drink',
            'animals_pets',
            'scavenger_hunt',
            'community_kindness',
            'other'
        ]::text[]
    )
);

alter table public.challenges enable row level security;

create index challenges_creator_account_id_idx on public.challenges (creator_account_id);

-- ROW LEVEL SECURITY
-- With RLS on, every query sees only the rows a policy allows. "using" decides which existing rows
-- a query can see or touch; "with check" decides what a new or changed row may look like.
-- Anyone may read challenges; only the creator may change or delete one, and nobody can insert a
-- challenge under someone else's name.
create policy "Anyone can view challenges"
    on public.challenges for select
    to authenticated, anon
    using (true);

create policy "Enable insert for authenticated users only"
    on public.challenges for insert
    to authenticated
    with check (creator_account_id = public.current_account_id());

create policy "creators update their own challenges"
    on public.challenges for update to authenticated
    using (creator_account_id = public.current_account_id())
    with check (creator_account_id = public.current_account_id());

-- A challenge that people have paid to enter can't be deleted: that would also delete the record
-- of their payments, and the prize with it. challenge_pot_cents (in challenge_winnings.sql) adds
-- up the confirmed entry fees, so 0 means nobody has paid.
create policy "creators delete their own challenges"
    on public.challenges for delete to authenticated
    using (
        creator_account_id = public.current_account_id()
        and public.challenge_pot_cents(id) = 0
    );

-- See set_default_voting_end_at in functions.sql.
create trigger set_default_voting_end_at
    before insert on public.challenges
    for each row execute function public.set_default_voting_end_at();

-- See validate_challenge_edit in functions.sql.
create trigger validate_challenge_edit
    before update on public.challenges
    for each row execute function public.validate_challenge_edit();

grant all on table public.challenges to anon, authenticated, service_role;
