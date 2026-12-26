-- Rules that must hold no matter which client writes to the database.

-- 1. Nothing is born canonical, and generated images always start unreviewed.
create function public.guard_image_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.source = 'generated' then
      new.approval_status := 'unreviewed';
    elsif new.approval_status = 'canonical' then
      raise exception 'Images must be explicitly promoted to canonical after upload.' using errcode = 'P0001';
    end if;
  elsif new.character_id is distinct from old.character_id then
    if exists (select 1 from public.identity_version_assets a where a.asset_id = new.id) then
      raise exception 'This image belongs to an identity snapshot and cannot move to another character.'
        using errcode = 'P0001';
    end if;
    -- A review decision is only meaningful for the character it was made for.
    new.approval_status := 'unreviewed';
    new.identity_version_id := null;
    new.outfit_id := null;
  end if;
  return new;
end $$;
create trigger guard_image_status before insert or update on public.image_assets
  for each row execute function public.guard_image_status();

-- 2. While an identity is locked its appearance and base prompt are read-only.
create function public.guard_locked_appearance() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.characters c
             where c.id = new.character_id and c.current_identity_version_id is not null) then
    raise exception 'This identity is locked. Start a new revision to change its appearance.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_locked_appearance before update on public.character_appearance
  for each row execute function public.guard_locked_appearance();

create function public.guard_character_lock() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.current_identity_version_id is not null
     and (tg_op = 'INSERT' or new.current_identity_version_id is distinct from old.current_identity_version_id)
     and current_user in ('authenticated', 'anon') then
    raise exception 'Identities can only be locked by creating an identity version.' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and old.current_identity_version_id is not null
     and new.current_identity_version_id is not null
     and new.base_identity_prompt is distinct from old.base_identity_prompt then
    raise exception 'This identity is locked. Start a new revision to change its base prompt.' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger guard_character_lock before insert or update on public.characters
  for each row execute function public.guard_character_lock();

-- 3. The only way to create an identity version. Runs as definer because users hold no
--    insert privilege on the snapshot tables, so ownership is checked explicitly.
create function public.lock_character_identity(
  p_character_id uuid,
  p_asset_ids uuid[],
  p_revision_notes text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_character public.characters;
  v_ids uuid[];
  v_version_id uuid;
begin
  select * into v_character from public.characters
  where id = p_character_id and user_id = v_user for update;
  if not found then
    raise exception 'Character not found.' using errcode = 'P0002';
  end if;
  if v_character.current_identity_version_id is not null then
    raise exception 'This identity is already locked. Start a new revision first.' using errcode = 'P0001';
  end if;
  if v_character.status = 'archived' then
    raise exception 'Restore this character before locking its identity.' using errcode = 'P0001';
  end if;
  if btrim(v_character.base_identity_prompt) = '' then
    raise exception 'Write a base identity prompt before locking.' using errcode = 'P0001';
  end if;

  select array_agg(distinct x) into v_ids from unnest(p_asset_ids) x;
  if coalesce(cardinality(v_ids), 0) = 0 then
    raise exception 'Select at least one canonical reference.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.image_assets
      where id = any (v_ids) and user_id = v_user
        and character_id = p_character_id and approval_status = 'canonical') <> cardinality(v_ids) then
    raise exception 'Every selected image must be a canonical reference of this character.' using errcode = 'P0001';
  end if;

  insert into public.character_identity_versions (
    user_id, character_id, version_number, base_identity_prompt, revision_notes,
    face_shape, eye_shape, eye_color, eyebrows, nose, lips, skin_tone, hair_color, hair_length,
    hairstyle, body_build, body_proportions, distinguishing_features, custom_attributes)
  select v_user, p_character_id,
    (select coalesce(max(version_number), 0) + 1 from public.character_identity_versions
     where character_id = p_character_id),
    v_character.base_identity_prompt, left(coalesce(p_revision_notes, ''), 4000),
    a.face_shape, a.eye_shape, a.eye_color, a.eyebrows, a.nose, a.lips, a.skin_tone, a.hair_color, a.hair_length,
    a.hairstyle, a.body_build, a.body_proportions, a.distinguishing_features, a.custom_attributes
  from public.character_appearance a where a.character_id = p_character_id
  returning id into v_version_id;

  insert into public.identity_version_assets (identity_version_id, asset_id, user_id, position)
  select v_version_id, x.id, v_user, (min(x.ord) - 1)::int
  from unnest(p_asset_ids) with ordinality x(id, ord) group by x.id;

  update public.characters
  set status = 'identity_locked', current_identity_version_id = v_version_id
  where id = p_character_id;

  return v_version_id;
end $$;

-- Helpers that keep multi-row writes in one transaction (all run with the caller's rights).

create function public.set_entity_tags(p_entity text, p_id uuid, p_names text[]) returns void
language plpgsql set search_path = '' as $$
declare v_names text[];
begin
  select coalesce(array_agg(distinct lower(btrim(n))), '{}') into v_names
  from unnest(p_names) n where btrim(n) <> '';
  insert into public.tags (name) select unnest(v_names) on conflict (user_id, name) do nothing;

  if p_entity = 'character' then
    delete from public.character_tags where character_id = p_id;
    insert into public.character_tags (character_id, tag_id)
      select p_id, id from public.tags where name = any (v_names) and user_id = auth.uid();
  elsif p_entity = 'image' then
    delete from public.image_tags where asset_id = p_id;
    insert into public.image_tags (asset_id, tag_id)
      select p_id, id from public.tags where name = any (v_names) and user_id = auth.uid();
  elsif p_entity = 'prompt' then
    delete from public.prompt_tags where template_id = p_id;
    insert into public.prompt_tags (template_id, tag_id)
      select p_id, id from public.tags where name = any (v_names) and user_id = auth.uid();
  else
    raise exception 'Unknown entity %', p_entity;
  end if;
end $$;

create function public.add_image_tags(p_asset_ids uuid[], p_names text[]) returns void
language plpgsql set search_path = '' as $$
declare v_names text[];
begin
  select coalesce(array_agg(distinct lower(btrim(n))), '{}') into v_names
  from unnest(p_names) n where btrim(n) <> '';
  insert into public.tags (name) select unnest(v_names) on conflict (user_id, name) do nothing;
  insert into public.image_tags (asset_id, tag_id)
    select a, t.id from unnest(p_asset_ids) a
    cross join public.tags t where t.name = any (v_names) and t.user_id = auth.uid()
  on conflict do nothing;
end $$;

create function public.set_character_universes(p_character_id uuid, p_universe_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
begin
  delete from public.universe_characters
    where character_id = p_character_id and universe_id <> all (p_universe_ids);
  insert into public.universe_characters (universe_id, character_id)
    select distinct u, p_character_id from unnest(p_universe_ids) u on conflict do nothing;
end $$;

create function public.set_outfit_items(p_outfit_id uuid, p_item_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
begin
  delete from public.outfit_items where outfit_id = p_outfit_id;
  insert into public.outfit_items (outfit_id, item_id, position)
    select p_outfit_id, x.id, min(x.ord)::int from unnest(p_item_ids) with ordinality x(id, ord) group by x.id;
end $$;

create function public.activate_character_sheet(p_sheet_id uuid) returns void
language plpgsql set search_path = '' as $$
declare v_character uuid;
begin
  select character_id into v_character from public.character_sheets where id = p_sheet_id;
  if v_character is null then
    raise exception 'Character sheet not found.' using errcode = 'P0002';
  end if;
  update public.character_sheets set is_active = false where character_id = v_character and is_active and id <> p_sheet_id;
  update public.character_sheets set is_active = true where id = p_sheet_id;
end $$;

-- Copies profile, appearance, tags and universes. Images and identity history stay with the
-- original: a duplicate is a new identity that has to earn its own canonical references.
create function public.duplicate_character(p_character_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare v_new uuid;
begin
  insert into public.characters (name, alias, short_description, date_of_birth, fictional_age, gender, nationality,
    occupation, height_cm, weight_kg, personality, mbti, biography, backstory, interests, likes, dislikes,
    base_identity_prompt, custom_attributes)
  select left(name, 113) || ' (copy)', alias, short_description, date_of_birth, fictional_age, gender, nationality,
    occupation, height_cm, weight_kg, personality, mbti, biography, backstory, interests, likes, dislikes,
    base_identity_prompt, custom_attributes
  from public.characters where id = p_character_id
  returning id into v_new;
  if v_new is null then
    raise exception 'Character not found.' using errcode = 'P0002';
  end if;

  update public.character_appearance n set
    face_shape = o.face_shape, eye_shape = o.eye_shape, eye_color = o.eye_color, eyebrows = o.eyebrows,
    nose = o.nose, lips = o.lips, skin_tone = o.skin_tone, hair_color = o.hair_color, hair_length = o.hair_length,
    hairstyle = o.hairstyle, body_build = o.body_build, body_proportions = o.body_proportions,
    distinguishing_features = o.distinguishing_features, custom_attributes = o.custom_attributes
  from public.character_appearance o where o.character_id = p_character_id and n.character_id = v_new;

  insert into public.character_tags (character_id, tag_id)
    select v_new, tag_id from public.character_tags where character_id = p_character_id;
  insert into public.universe_characters (universe_id, character_id)
    select universe_id, v_new from public.universe_characters where character_id = p_character_id;
  return v_new;
end $$;

-- Read models (security_invoker: the caller's RLS applies) ----------------------------------

create view public.character_catalogue with (security_invoker = true) as
select c.id, c.name, c.alias, c.short_description, c.status, c.is_favorite, c.created_at, c.updated_at,
  c.current_identity_version_id is not null as is_locked,
  v.version_number as identity_version_number,
  cover.thumbnail_path as cover_path,
  (select count(*) from public.image_assets i where i.character_id = c.id)::int as image_count,
  coalesce(u.ids, '{}') as universe_ids,
  coalesce(u.names, '{}') as universe_names,
  coalesce(t.names, '{}') as tag_names,
  concat_ws(' ', c.name, c.alias, c.short_description, array_to_string(t.names, ' ')) as search_text
from public.characters c
left join public.character_identity_versions v on v.id = c.current_identity_version_id
left join public.image_assets cover on cover.id = coalesce(c.cover_asset_id, c.portrait_asset_id)
left join lateral (
  select array_agg(un.id order by un.name) ids, array_agg(un.name order by un.name) names
  from public.universe_characters uc join public.universes un on un.id = uc.universe_id
  where uc.character_id = c.id) u on true
left join lateral (
  select array_agg(tg.name order by tg.name) names
  from public.character_tags ct join public.tags tg on tg.id = ct.tag_id
  where ct.character_id = c.id) t on true;

create view public.image_library with (security_invoker = true) as
select i.*, c.name as character_name, o.name as outfit_name, v.version_number as identity_version_number,
  g.provider, g.model_name, g.prompt, g.negative_prompt, g.seed, g.generated_at,
  coalesce((select array_agg(r.reference_asset_id) from public.image_generation_references r
            where r.asset_id = i.id), '{}') as reference_asset_ids,
  coalesce((select array_agg(ca.collection_id) from public.collection_assets ca
            where ca.asset_id = i.id), '{}') as collection_ids,
  coalesce(t.names, '{}') as tag_names,
  concat_ws(' ', i.title, i.file_name, i.description, i.scene, i.location, c.name,
            array_to_string(t.names, ' ')) as search_text
from public.image_assets i
left join public.characters c on c.id = i.character_id
left join public.outfits o on o.id = i.outfit_id
left join public.character_identity_versions v on v.id = i.identity_version_id
left join public.image_generation_metadata g on g.asset_id = i.id
left join lateral (
  select array_agg(tg.name order by tg.name) names
  from public.image_tags it join public.tags tg on tg.id = it.tag_id where it.asset_id = i.id) t on true;
