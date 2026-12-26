-- Charalogue schema.
-- Tenancy rule: every user-owned table carries user_id, and every reference between
-- user-owned tables is a composite (x_id, user_id) foreign key. Row Level Security limits
-- what a user can see; the composite keys make cross-tenant links impossible to store.

create type public.character_status as enum ('draft', 'in_development', 'identity_locked', 'archived');
create type public.approval_status as enum ('unreviewed', 'approved', 'rejected', 'canonical');
create type public.image_source as enum ('uploaded', 'generated');
create type public.sheet_slot as enum (
  'face_closeup', 'front', 'three_quarter', 'side', 'back', 'full_body', 'expressions', 'proportions'
);
create type public.prompt_category as enum (
  'base_identity', 'facial_appearance', 'body_proportions', 'outfit', 'pose', 'expression',
  'environment', 'lighting', 'camera', 'photography_style', 'negative', 'composed'
);
create type public.relationship_type as enum ('friend', 'family', 'romantic', 'colleague', 'rival', 'custom');

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Profiles ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name'), 80));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Characters ----------------------------------------------------------------

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  alias text,
  short_description text check (char_length(short_description) <= 280),
  date_of_birth date,
  fictional_age text,
  gender text,
  nationality text,
  occupation text,
  height_cm numeric(6, 1) check (height_cm > 0),
  weight_kg numeric(6, 1) check (weight_kg > 0),
  personality text,
  mbti text check (mbti ~ '^[EI][SN][TF][JP]$'),
  biography text,
  backstory text,
  interests text,
  likes text,
  dislikes text,
  base_identity_prompt text not null default '',
  custom_attributes jsonb not null default '{}' check (jsonb_typeof(custom_attributes) = 'object'),
  status public.character_status not null default 'draft',
  is_favorite boolean not null default false,
  -- Non-null means the identity is frozen to that version.
  current_identity_version_id uuid,
  cover_asset_id uuid,
  portrait_asset_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  constraint lock_matches_status check (
    (status = 'identity_locked' and current_identity_version_id is not null)
    or status = 'archived'
    or (status in ('draft', 'in_development') and current_identity_version_id is null)
  )
);
create index on public.characters (user_id, updated_at desc);
create index on public.characters (user_id, status);

create table public.character_appearance (
  character_id uuid primary key,
  user_id uuid not null default auth.uid(),
  face_shape text,
  eye_shape text,
  eye_color text,
  eyebrows text,
  nose text,
  lips text,
  skin_tone text,
  hair_color text,
  hair_length text,
  hairstyle text,
  body_build text,
  body_proportions text,
  distinguishing_features text,
  custom_attributes jsonb not null default '{}' check (jsonb_typeof(custom_attributes) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade
);

-- Every character always has an appearance row.
create function public.create_character_appearance() returns trigger
language plpgsql set search_path = '' as $$
begin
  insert into public.character_appearance (character_id, user_id) values (new.id, new.user_id);
  return new;
end $$;
create trigger characters_create_appearance after insert on public.characters
  for each row execute function public.create_character_appearance();

-- Identity versions: append-only snapshots -----------------------------------

create table public.character_identity_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  character_id uuid not null,
  version_number integer not null check (version_number > 0),
  base_identity_prompt text not null,
  face_shape text,
  eye_shape text,
  eye_color text,
  eyebrows text,
  nose text,
  lips text,
  skin_tone text,
  hair_color text,
  hair_length text,
  hairstyle text,
  body_build text,
  body_proportions text,
  distinguishing_features text,
  custom_attributes jsonb not null default '{}',
  revision_notes text not null default '',
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (character_id, version_number),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade
);

alter table public.characters add foreign key (current_identity_version_id, user_id)
  references public.character_identity_versions (id, user_id) deferrable initially deferred;

-- Wardrobe --------------------------------------------------------------------

create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  character_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null default '',
  description text,
  color text,
  material text,
  style text,
  accessories text,
  outfit_prompt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade
);
create index on public.wardrobe_items (character_id);

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  character_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  occasion text not null default 'Casual',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade
);
create index on public.outfits (character_id);

create table public.outfit_items (
  outfit_id uuid not null,
  item_id uuid not null,
  user_id uuid not null default auth.uid(),
  position integer not null default 0,
  primary key (outfit_id, item_id),
  foreign key (outfit_id, user_id) references public.outfits (id, user_id) on delete cascade,
  foreign key (item_id, user_id) references public.wardrobe_items (id, user_id) on delete cascade
);
create index on public.outfit_items (item_id);

-- Images ------------------------------------------------------------------------

create table public.image_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  character_id uuid,
  storage_path text not null unique,
  thumbnail_path text not null,
  file_name text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  size_bytes bigint not null check (size_bytes > 0),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  title text,
  description text,
  scene text,
  location text,
  outfit text,
  outfit_id uuid,
  pose text,
  expression text,
  lighting text,
  camera_angle text,
  art_style text,
  identity_version_id uuid,
  source public.image_source not null default 'uploaded',
  approval_status public.approval_status not null default 'unreviewed',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  constraint canonical_needs_character check (approval_status <> 'canonical' or character_id is not null),
  constraint path_in_owner_folder check (
    starts_with(storage_path, user_id::text || '/') and starts_with(thumbnail_path, user_id::text || '/')
  ),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade,
  foreign key (outfit_id, user_id) references public.outfits (id, user_id) on delete set null (outfit_id),
  foreign key (identity_version_id, user_id) references public.character_identity_versions (id, user_id)
    on delete set null (identity_version_id)
);
create index on public.image_assets (user_id, created_at desc);
create index on public.image_assets (character_id, approval_status);
create index on public.image_assets (outfit_id);
create index on public.image_assets (identity_version_id);

alter table public.characters
  add foreign key (cover_asset_id, user_id) references public.image_assets (id, user_id) on delete set null (cover_asset_id),
  add foreign key (portrait_asset_id, user_id) references public.image_assets (id, user_id) on delete set null (portrait_asset_id);
create index on public.characters (cover_asset_id);
create index on public.characters (portrait_asset_id);

create table public.image_generation_metadata (
  asset_id uuid primary key,
  user_id uuid not null default auth.uid(),
  provider text,
  model_name text,
  prompt text,
  negative_prompt text,
  seed text,
  generated_at timestamptz,
  provider_metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (asset_id, user_id) references public.image_assets (id, user_id) on delete cascade
);

create table public.image_generation_references (
  asset_id uuid not null,
  reference_asset_id uuid not null check (reference_asset_id <> asset_id),
  user_id uuid not null default auth.uid(),
  primary key (asset_id, reference_asset_id),
  foreign key (asset_id, user_id) references public.image_assets (id, user_id) on delete cascade,
  foreign key (reference_asset_id, user_id) references public.image_assets (id, user_id) on delete cascade
);
create index on public.image_generation_references (reference_asset_id);

create table public.wardrobe_item_images (
  item_id uuid not null,
  asset_id uuid not null,
  user_id uuid not null default auth.uid(),
  primary key (item_id, asset_id),
  foreign key (item_id, user_id) references public.wardrobe_items (id, user_id) on delete cascade,
  foreign key (asset_id, user_id) references public.image_assets (id, user_id) on delete cascade
);
create index on public.wardrobe_item_images (asset_id);

-- An image used by a snapshot cannot be deleted on its own. The check is deferred so that
-- deleting the whole character (which cascades to both sides) still works.
create table public.identity_version_assets (
  identity_version_id uuid not null,
  asset_id uuid not null,
  user_id uuid not null default auth.uid(),
  position integer not null default 0,
  primary key (identity_version_id, asset_id),
  foreign key (identity_version_id, user_id)
    references public.character_identity_versions (id, user_id) on delete cascade,
  constraint snapshot_asset_in_use foreign key (asset_id, user_id)
    references public.image_assets (id, user_id) deferrable initially deferred
);
create index on public.identity_version_assets (asset_id);

-- Character sheets --------------------------------------------------------------

create table public.character_sheets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  character_id uuid not null,
  version_number integer not null check (version_number > 0),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  is_active boolean not null default false,
  full_sheet_asset_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (character_id, version_number),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade,
  foreign key (full_sheet_asset_id, user_id) references public.image_assets (id, user_id)
    on delete set null (full_sheet_asset_id)
);
create unique index one_active_sheet_per_character on public.character_sheets (character_id) where is_active;
create index on public.character_sheets (full_sheet_asset_id);

create table public.character_sheet_slots (
  sheet_id uuid not null,
  slot public.sheet_slot not null,
  asset_id uuid not null,
  user_id uuid not null default auth.uid(),
  primary key (sheet_id, slot),
  foreign key (sheet_id, user_id) references public.character_sheets (id, user_id) on delete cascade,
  foreign key (asset_id, user_id) references public.image_assets (id, user_id) on delete cascade
);
create index on public.character_sheet_slots (asset_id);

-- Universes -----------------------------------------------------------------------

create table public.universes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text,
  genre text,
  worldbuilding_notes text,
  cover_asset_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (cover_asset_id, user_id) references public.image_assets (id, user_id) on delete set null (cover_asset_id)
);
create index on public.universes (user_id, name);
create index on public.universes (cover_asset_id);

create table public.universe_characters (
  universe_id uuid not null,
  character_id uuid not null,
  user_id uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (universe_id, character_id),
  foreign key (universe_id, user_id) references public.universes (id, user_id) on delete cascade,
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade
);
create index on public.universe_characters (character_id);

create table public.universe_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  universe_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (universe_id, user_id) references public.universes (id, user_id) on delete cascade
);
create index on public.universe_locations (universe_id);

create table public.universe_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  universe_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  -- Fictional calendars rarely fit a date type, so the label is free text and order is explicit.
  date_label text,
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (universe_id, user_id) references public.universes (id, user_id) on delete cascade
);
create index on public.universe_events (universe_id, position);

create table public.character_relationships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  from_character_id uuid not null,
  to_character_id uuid not null,
  type public.relationship_type not null,
  custom_label text check (char_length(custom_label) <= 60),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (from_character_id <> to_character_id),
  check (type <> 'custom' or char_length(btrim(coalesce(custom_label, ''))) > 0),
  foreign key (from_character_id, user_id) references public.characters (id, user_id) on delete cascade,
  foreign key (to_character_id, user_id) references public.characters (id, user_id) on delete cascade
);
create index on public.character_relationships (from_character_id);
create index on public.character_relationships (to_character_id);

-- Prompts ---------------------------------------------------------------------------

create table public.prompt_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  character_id uuid, -- null = reusable for every character
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category public.prompt_category not null,
  content text not null check (char_length(btrim(content)) between 1 and 20000),
  negative_content text not null default '',
  current_version integer not null default 1,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade
);
create index on public.prompt_templates (user_id, category);
create index on public.prompt_templates (character_id);

create table public.prompt_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  template_id uuid not null,
  version_number integer not null,
  content text not null,
  negative_content text not null default '',
  created_at timestamptz not null default now(),
  unique (template_id, version_number),
  foreign key (template_id, user_id) references public.prompt_templates (id, user_id) on delete cascade
);

create function public.number_prompt_version() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.current_version := 1;
  elsif (new.content, new.negative_content) is distinct from (old.content, old.negative_content) then
    new.current_version := old.current_version + 1;
  else
    new.current_version := old.current_version;
  end if;
  return new;
end $$;
create trigger prompt_templates_number before insert or update on public.prompt_templates
  for each row execute function public.number_prompt_version();

-- Definer: users have no direct write access to version history.
create function public.record_prompt_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.current_version <> old.current_version then
    insert into public.prompt_versions (user_id, template_id, version_number, content, negative_content)
    values (new.user_id, new.id, new.current_version, new.content, new.negative_content);
  end if;
  return null;
end $$;
revoke execute on function public.record_prompt_version() from public, anon, authenticated;
create trigger prompt_templates_record after insert or update on public.prompt_templates
  for each row execute function public.record_prompt_version();

-- Collections and tags ------------------------------------------------------------------

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);
create index on public.collections (user_id, updated_at desc);

create table public.collection_assets (
  collection_id uuid not null,
  asset_id uuid not null,
  user_id uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  primary key (collection_id, asset_id),
  foreign key (collection_id, user_id) references public.collections (id, user_id) on delete cascade,
  foreign key (asset_id, user_id) references public.image_assets (id, user_id) on delete cascade
);
create index on public.collection_assets (asset_id);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name = lower(btrim(name)) and char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, name)
);

create table public.character_tags (
  character_id uuid not null,
  tag_id uuid not null,
  user_id uuid not null default auth.uid(),
  primary key (character_id, tag_id),
  foreign key (character_id, user_id) references public.characters (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);
create index on public.character_tags (tag_id);

create table public.image_tags (
  asset_id uuid not null,
  tag_id uuid not null,
  user_id uuid not null default auth.uid(),
  primary key (asset_id, tag_id),
  foreign key (asset_id, user_id) references public.image_assets (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);
create index on public.image_tags (tag_id);

create table public.prompt_tags (
  template_id uuid not null,
  tag_id uuid not null,
  user_id uuid not null default auth.uid(),
  primary key (template_id, tag_id),
  foreign key (template_id, user_id) references public.prompt_templates (id, user_id) on delete cascade,
  foreign key (tag_id, user_id) references public.tags (id, user_id) on delete cascade
);
create index on public.prompt_tags (tag_id);

-- updated_at triggers for every table that has the column
do $$
declare t text;
begin
  for t in select table_name from information_schema.columns
           where table_schema = 'public' and column_name = 'updated_at'
  loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function public.set_updated_at()', t);
  end loop;
end $$;
