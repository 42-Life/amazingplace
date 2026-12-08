-- Policies on Supabase's built-in storage tables.
-- The buckets themselves are rows of data, not schema, so they are created in migrations
-- (see 20261117120100_videos_bucket.sql) and don't belong here.

-- Videos bucket: users can only upload into their own folder: <auth user id>/<file>
create policy "users upload videos to their own folder"
    on storage.objects for insert to authenticated
    with check (bucket_id = 'videos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Challenge preview photos: users can only upload into, and delete from, their own folder
-- (see 20261125120000_challenge_preview_photos.sql)
create policy "users upload previews to their own folder"
    on storage.objects for insert to authenticated
    with check (bucket_id = 'challenge-previews' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "users delete their own previews"
    on storage.objects for delete to authenticated
    using (bucket_id = 'challenge-previews' and (storage.foldername(name))[1] = (select auth.uid())::text);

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

-- Same for videos.
create policy "users delete their own unused videos"
    on storage.objects for delete to authenticated
    using (
        bucket_id = 'videos'
        and (storage.foldername(name))[1] = (select auth.uid())::text
        and not exists (select 1 from public.submissions s where s.image_path = objects.name)
    );
