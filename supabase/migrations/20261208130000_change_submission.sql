-- Lets people swap the photo or video they submitted for a new one, until entries close.

-- Only the photo or video may change, not whose entry it is or which challenge it's in.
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

create trigger validate_submission_update
    before update on public.submissions
    for each row execute function public.validate_submission_update();

create policy "users update their own submissions"
    on public.submissions for update
    to authenticated
    using (
        account_id = public.current_account_id()
        and public.challenge_phase(challenge_id) = 'entry'
    )
    with check (
        account_id = public.current_account_id()
        and public.has_challenge_access(challenge_id, public.current_account_id())
        and public.challenge_phase(challenge_id) = 'entry'
    );

-- Submission files: deleting one takes permission to see it as well as to delete it.
create policy "users view their own submission files"
    on storage.objects for select to authenticated
    using (bucket_id in ('photos', 'videos') and (storage.foldername(name))[1] = (select auth.uid())::text);

-- A photo that is currently someone's entry can't be deleted, so it can't be swapped behind voters' backs.
create policy "users delete their own unused photos"
    on storage.objects for delete to authenticated
    using (
        bucket_id = 'photos'
        and (storage.foldername(name))[1] = (select auth.uid())::text
        and not exists (select 1 from public.submissions s where s.image_path = objects.name)
    );
