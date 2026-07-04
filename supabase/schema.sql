-- PhotoProof database schema.
-- Run this in the Supabase SQL editor once, then create a private storage
-- bucket named "photos" (Storage -> New bucket -> uncheck "Public bucket").

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

create table photographers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  updated_at timestamptz default now(),
  studio_name text,
  display_name text not null,
  email text,
  phone text,
  website text,
  logo_url text,
  brand_color text default '#1D4ED8',
  -- Watermark settings
  watermark_enabled boolean default false,
  watermark_text text,
  watermark_position text default 'bottom_right',
  -- Default settings
  default_gallery_expiry_days integer default 90,
  default_download_enabled boolean default true
);

create table galleries (
  id uuid primary key default uuid_generate_v4(),
  photographer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  -- Gallery identity
  title text not null,
  event_date date,
  event_type text check (event_type in ('wedding', 'corporate', 'portrait', 'family', 'commercial', 'maternity', 'birthday', 'other')),
  description text,
  -- Client details
  client_name text not null,
  client_email text,
  -- Access control
  access_token text unique not null default encode(gen_random_bytes(16), 'hex'),
  password_hash text,                       -- bcrypt hash, optional password protection
  -- Settings
  download_enabled boolean default true,
  download_original boolean default false,  -- allow original file download vs web-optimized only
  comments_enabled boolean default true,
  watermark_override boolean,               -- override photographer's default
  -- Timing
  expires_at timestamptz,
  -- Stats
  view_count integer default 0,
  download_count integer default 0,
  photo_count integer default 0,
  -- Status
  status text default 'draft' check (status in ('draft', 'sent', 'viewed', 'archived'))
);

create table photos (
  id uuid primary key default uuid_generate_v4(),
  gallery_id uuid not null references galleries(id) on delete cascade,
  photographer_id uuid not null references auth.users(id),
  uploaded_at timestamptz default now(),
  -- File paths in Supabase Storage
  original_path text not null,              -- full resolution
  preview_path text not null,               -- 2000px max dimension, optimized
  thumbnail_path text not null,             -- 400px, for grid view
  -- Metadata
  filename text not null,
  file_size_bytes integer,
  width integer,
  height integer,
  taken_at timestamptz,
  -- Display
  sort_order integer default 0,
  is_cover boolean default false,
  -- Client interactions
  favorite_count integer default 0
);

create table photo_comments (
  id uuid primary key default uuid_generate_v4(),
  photo_id uuid not null references photos(id) on delete cascade,
  gallery_id uuid not null references galleries(id) on delete cascade,
  created_at timestamptz default now(),
  author_name text not null,                -- client's name (no auth required)
  comment text not null,
  is_resolved boolean default false
);

create table photo_favorites (
  id uuid primary key default uuid_generate_v4(),
  photo_id uuid not null references photos(id) on delete cascade,
  gallery_id uuid not null references galleries(id) on delete cascade,
  session_id text not null,                 -- browser session identifier for client (no auth)
  created_at timestamptz default now(),
  unique(photo_id, session_id)
);

create table gallery_views (
  id uuid primary key default uuid_generate_v4(),
  gallery_id uuid not null references galleries(id) on delete cascade,
  viewed_at timestamptz default now(),
  session_id text,
  ip_hash text                              -- hashed IP for rough unique count
);

-- Indexes
create index idx_photos_gallery on photos(gallery_id, sort_order);
create index idx_galleries_photographer on galleries(photographer_id, event_date desc);
create index idx_comments_gallery on photo_comments(gallery_id, created_at desc);

-- Row level security. Photographers only ever touch their own rows through the
-- anon key. The public gallery is served by the service role, which bypasses
-- RLS, and is authorised by the gallery access token instead.
alter table photographers enable row level security;
alter table galleries enable row level security;
alter table photos enable row level security;
alter table photo_comments enable row level security;
alter table photo_favorites enable row level security;
alter table gallery_views enable row level security;

create policy "own_profile" on photographers for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_galleries" on galleries for all
  using (auth.uid() = photographer_id) with check (auth.uid() = photographer_id);
create policy "own_photos" on photos for all
  using (auth.uid() = photographer_id) with check (auth.uid() = photographer_id);
create policy "own_gallery_comments" on photo_comments for all
  using (
    exists (
      select 1 from galleries g
      where g.id = photo_comments.gallery_id and g.photographer_id = auth.uid()
    )
  );
-- No anon policies on photo_favorites or gallery_views: clients write to these
-- only through the service role, gated by the access token.
