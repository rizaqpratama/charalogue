-- Row Level Security, privileges and storage.

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('alter table public.%I enable row level security', t);
    if t <> 'profiles' then
      execute format('create policy "owner access" on public.%I for all to authenticated
        using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
      execute format('create index if not exists %I on public.%I (user_id)', t || '_owner_idx', t);
    end if;
  end loop;
end $$;

create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Start from nothing, then grant what the app needs. Anonymous visitors get no table access.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke execute on function public.handle_new_user(), public.record_prompt_version() from authenticated;

-- Views are read-only; profiles are created by the signup trigger.
revoke insert, update, delete on public.character_catalogue, public.image_library from authenticated;
revoke insert, delete on public.profiles from authenticated;

-- Identity snapshots are immutable: no insert (use lock_character_identity), no delete, and
-- only the revision notes may be edited. Foreign key cascades are unaffected by these grants.
revoke insert, update, delete on public.character_identity_versions, public.identity_version_assets from authenticated;
grant update (revision_notes) on public.character_identity_versions to authenticated;

-- Prompt history is written by trigger only.
revoke insert, update, delete on public.prompt_versions from authenticated;

grant all on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Private bucket. Objects live under <user id>/<asset id>/.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('character-assets', 'character-assets', false, 26214400,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "read own assets" on storage.objects for select to authenticated
  using (bucket_id = 'character-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "upload own assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'character-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own assets" on storage.objects for delete to authenticated
  using (bucket_id = 'character-assets' and (storage.foldername(name))[1] = (select auth.uid())::text);
