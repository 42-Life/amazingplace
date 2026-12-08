-- People can't delete their submission once entries have closed.
-- Deleting a whole challenge or account still deletes its submissions: those cascades skip policies.
alter policy "users delete their own submissions"
    on public.submissions
    using (
        account_id = public.current_account_id()
        and public.challenge_phase(challenge_id) in ('upcoming', 'entry')
    );

-- A video that is currently someone's entry can't be deleted, same as photos.
-- Otherwise they could delete the file and leave an empty entry behind.
drop policy "users delete their own videos" on storage.objects;
create policy "users delete their own unused videos"
    on storage.objects for delete to authenticated
    using (
        bucket_id = 'videos'
        and (storage.foldername(name))[1] = (select auth.uid())::text
        and not exists (select 1 from public.submissions s where s.image_path = objects.name)
    );
