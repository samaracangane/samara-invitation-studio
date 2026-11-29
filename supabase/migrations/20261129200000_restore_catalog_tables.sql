-- Restore the invitation catalog schema without deleting existing rows.
-- This migration creates missing catalog tables and adds columns used by the current app.
-- It does NOT recreate the 382 invitation records or upload image files.

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null,
  description text not null default '',
  price numeric(10,2) not null default 0,
  image_url text,
  image_urls text[] not null default '{}',
  video_url text,
  fields jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  is_featured boolean not null default false,
  is_new boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.invites add column if not exists image_urls text[] not null default '{}';
alter table public.invites add column if not exists is_featured boolean not null default false;
alter table public.invites add column if not exists is_new boolean not null default false;
alter table public.invites add column if not exists image_url text;
alter table public.invites add column if not exists video_url text;
alter table public.invites add column if not exists fields jsonb not null default '[]'::jsonb;
alter table public.invites add column if not exists is_active boolean not null default true;
alter table public.invites add column if not exists description text not null default '';
alter table public.invites add column if not exists price numeric(10,2) not null default 0;
alter table public.invites add column if not exists updated_at timestamptz not null default now();

-- Normalize legacy categories before applying the categories used by the current storefront.
update public.invites
set category = case category
  when 'Infantil' then 'Desenhos Animados'
  when 'Casamento' then 'Jardim Encantado'
  when '15 Anos' then 'Princesas'
  when 'Outros' then 'Desenhos Animados'
  else category
end
where category in ('Infantil', 'Casamento', '15 Anos', 'Outros');

alter table public.invites drop constraint if exists invites_category_check;
alter table public.invites
  add constraint invites_category_check
  check (category in (
    'Mickey', 'Minnie', 'Bluey', 'Alice', 'Dos Rosa', 'Guerreiras K-Pop',
    'Desenhos Animados', 'Princesas', 'Super Herói', 'Fundo do Mar',
    'Dinossauro', 'Toy Story', 'Barbie', 'Hello Kitty', 'Fazendinha',
    'Circo', 'Safari', 'Jardim Encantado', '365 Sorrisos', 'Patrulha Canina'
  ));

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.category_media (
  category text primary key,
  image_url text not null,
  updated_at timestamptz not null default now()
);

alter table public.invites enable row level security;
alter table public.admin_users enable row level security;
alter table public.category_media enable row level security;

drop policy if exists "Public can read active invites" on public.invites;
create policy "Public can read active invites"
  on public.invites for select to anon, authenticated
  using (is_active = true);

drop policy if exists "Admins manage invites" on public.invites;
create policy "Admins manage invites"
  on public.invites for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Users can read their own admin record" on public.admin_users;
create policy "Users can read their own admin record"
  on public.admin_users for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Public can view category photos" on public.category_media;
create policy "Public can view category photos"
  on public.category_media for select to anon, authenticated
  using (true);

drop policy if exists "Admins manage category photos" on public.category_media;
create policy "Admins manage category photos"
  on public.category_media for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

grant select on public.invites to anon, authenticated;
grant all on public.invites to authenticated;
grant select on public.category_media to anon, authenticated;
grant all on public.category_media to authenticated;
grant select on public.admin_users to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'invite-media', 'invite-media', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view invite media" on storage.objects;
create policy "Public can view invite media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'invite-media');

drop policy if exists "Admins upload invite media" on storage.objects;
create policy "Admins upload invite media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'invite-media'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
  );

drop policy if exists "Admins update invite media" on storage.objects;
create policy "Admins update invite media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'invite-media'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
  )
  with check (
    bucket_id = 'invite-media'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
  );

drop policy if exists "Admins delete invite media" on storage.objects;
create policy "Admins delete invite media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'invite-media'
    and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
  );

create index if not exists invites_active_created_at_idx
  on public.invites (is_active, created_at desc);
