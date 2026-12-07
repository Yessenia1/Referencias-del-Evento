-- 1. Tabla de referencias
create table if not exists public.referencias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  titulo text not null,
  url text,
  categoria text not null check (categoria in ('Parque', 'Grupo', 'Individual', 'Otras')),
  tipo text not null check (tipo in ('Foto', 'Video')),
  notas text,
  transicion boolean not null default false,
  recreada boolean not null default false,
  archivo_path text,
  created_at timestamptz not null default now()
);

create index if not exists referencias_user_created_idx
  on public.referencias (user_id, created_at desc);

-- 2. Seguridad RLS en tabla referencias
alter table public.referencias enable row level security;

drop policy if exists "Usuarios ven sus propias referencias" on public.referencias;
create policy "Usuarios ven sus propias referencias"
  on public.referencias
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Usuarios insertan sus propias referencias" on public.referencias;
create policy "Usuarios insertan sus propias referencias"
  on public.referencias
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios actualizan sus propias referencias" on public.referencias;
create policy "Usuarios actualizan sus propias referencias"
  on public.referencias
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios eliminan sus propias referencias" on public.referencias;
create policy "Usuarios eliminan sus propias referencias"
  on public.referencias
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 3. Realtime (opcional, para sincronización instantánea entre dispositivos)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'referencias'
  ) then
    alter publication supabase_realtime add table public.referencias;
  end if;
end $$;

-- 4. Bucket privado 'medios' (límite 50 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'medios',
  'medios',
  false,
  52428800,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif',
    'video/mp4',
    'video/quicktime',
    'video/webm',
    'video/x-m4v'
  ]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- 5. Seguridad RLS en Storage: cada usuario accede solo a su carpeta {user_id}/...
drop policy if exists "Usuarios leen sus propios medios" on storage.objects;
create policy "Usuarios leen sus propios medios"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'medios'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuarios suben a su propia carpeta" on storage.objects;
create policy "Usuarios suben a su propia carpeta"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'medios'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuarios actualizan sus propios medios" on storage.objects;
create policy "Usuarios actualizan sus propios medios"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'medios'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'medios'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Usuarios eliminan sus propios medios" on storage.objects;
create policy "Usuarios eliminan sus propios medios"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'medios'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
