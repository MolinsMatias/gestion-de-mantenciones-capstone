begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'evidencias',
  'evidencias',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists evidencias_storage_select on storage.objects;
create policy evidencias_storage_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'evidencias'
    and (select public.perfil_operativo_habilitado())
  );

drop policy if exists evidencias_storage_insert on storage.objects;
create policy evidencias_storage_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'evidencias'
    and (select public.perfil_operativo_habilitado())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists evidencias_storage_update on storage.objects;
create policy evidencias_storage_update
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'evidencias'
    and (select public.perfil_operativo_habilitado())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'evidencias'
    and (select public.perfil_operativo_habilitado())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists evidencias_storage_delete on storage.objects;
create policy evidencias_storage_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'evidencias'
    and (select public.perfil_operativo_habilitado())
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists evidencia_select_authenticated on public.evidencia;
create policy evidencia_select_authenticated
  on public.evidencia
  for select
  to authenticated
  using (true);

drop policy if exists evidencia_insert_own_mantencion on public.evidencia;
create policy evidencia_insert_own_mantencion
  on public.evidencia
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.mantencion m
      where m.id = mantencion_id
        and m.tecnico_id = (select auth.uid())
    )
  );

create or replace function public.validar_maximo_evidencias_mantencion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  select count(*)
  into v_count
  from public.evidencia e
  where e.mantencion_id = new.mantencion_id;

  if v_count >= 3 then
    raise exception 'Solo se permiten hasta 3 evidencias por mantención.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validar_maximo_evidencias_mantencion on public.evidencia;
create trigger trg_validar_maximo_evidencias_mantencion
  before insert on public.evidencia
  for each row
  execute function public.validar_maximo_evidencias_mantencion();

commit;
