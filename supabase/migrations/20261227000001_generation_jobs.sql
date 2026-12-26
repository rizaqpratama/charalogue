-- One row per generation request. Rows double as the usage ledger for the daily limit, so
-- users can read their own but only create and finish them through the functions below.
create table public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  character_id uuid,
  provider text not null check (char_length(provider) between 1 and 40),
  model text not null check (char_length(model) between 1 and 120),
  prompt text not null check (char_length(prompt) between 1 and 20000),
  negative_prompt text not null default '' check (char_length(negative_prompt) <= 5000),
  aspect_ratio text not null,
  quality text not null,
  image_count integer not null check (image_count between 1 and 4),
  status text not null default 'running' check (status in ('running', 'succeeded', 'failed')),
  error text,
  result_asset_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  -- Deleting a character must not erase the usage it caused.
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete set null (character_id)
);
create index on public.generation_jobs (user_id, created_at desc);
create index on public.generation_jobs (character_id);

alter table public.generation_jobs enable row level security;
create policy "read own jobs" on public.generation_jobs for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.generation_jobs from anon, authenticated;
grant select on public.generation_jobs to authenticated;
grant all on public.generation_jobs to service_role;

-- Reserves images against a rolling 24-hour limit and creates the job. The lock stops
-- simultaneous requests from each seeing the same remaining allowance.
create function public.start_generation(
  p_character_id uuid, p_provider text, p_model text, p_prompt text, p_negative_prompt text,
  p_aspect_ratio text, p_quality text, p_image_count integer, p_daily_limit integer
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_used integer;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'Sign in to generate images.' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('generation:' || v_user::text, 0));
  select coalesce(sum(image_count), 0) into v_used from public.generation_jobs
  where user_id = v_user and created_at > now() - interval '24 hours';
  if v_used + p_image_count > p_daily_limit then
    raise exception 'This would go over your limit of % images in 24 hours. You have % left.',
      p_daily_limit, greatest(p_daily_limit - v_used, 0) using errcode = 'P0001';
  end if;
  insert into public.generation_jobs
    (user_id, character_id, provider, model, prompt, negative_prompt, aspect_ratio, quality, image_count)
  values (v_user, p_character_id, p_provider, p_model, p_prompt, p_negative_prompt, p_aspect_ratio, p_quality, p_image_count)
  returning id into v_id;
  return v_id;
end $$;

create function public.finish_generation(p_job_id uuid, p_asset_ids uuid[], p_error text default null) returns void
language sql security definer set search_path = '' as $$
  update public.generation_jobs
  set status = case when cardinality(p_asset_ids) > 0 then 'succeeded' else 'failed' end,
      result_asset_ids = p_asset_ids, error = left(p_error, 500), finished_at = now()
  where id = p_job_id and user_id = auth.uid() and status = 'running';
$$;

revoke execute on function
  public.start_generation(uuid, text, text, text, text, text, text, integer, integer),
  public.finish_generation(uuid, uuid[], text) from public, anon;
grant execute on function
  public.start_generation(uuid, text, text, text, text, text, text, integer, integer),
  public.finish_generation(uuid, uuid[], text) to authenticated, service_role;
