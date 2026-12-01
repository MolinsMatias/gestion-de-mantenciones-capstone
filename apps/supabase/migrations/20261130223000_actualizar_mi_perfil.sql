begin;

create or replace function public.actualizar_mi_perfil(
  p_nombre text,
  p_segundo_nombre text default null,
  p_apellido_paterno text default null,
  p_apellido_materno text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_nombre text := nullif(btrim(coalesce(p_nombre, '')), '');
  v_segundo text := nullif(btrim(coalesce(p_segundo_nombre, '')), '');
  v_paterno text := nullif(btrim(coalesce(p_apellido_paterno, '')), '');
  v_materno text := nullif(btrim(coalesce(p_apellido_materno, '')), '');
  v_updated_id uuid;
begin
  if v_uid is null then
    raise exception 'Sesión no válida.';
  end if;

  if v_nombre is null
    or v_paterno is null
    or greatest(
      length(v_nombre),
      coalesce(length(v_segundo), 0),
      length(v_paterno),
      coalesce(length(v_materno), 0)
    ) > 80
  then
    raise exception 'Completa nombre y apellido paterno. Usa hasta 80 caracteres por campo.';
  end if;

  update public.usuario
  set
    nombre = v_nombre,
    segundo_nombre = v_segundo,
    apellido_paterno = v_paterno,
    apellido_materno = v_materno
  where id = v_uid
    and activo is true
  returning id into v_updated_id;

  if v_updated_id is null then
    raise exception 'Tu perfil no está disponible o se encuentra inactivo.';
  end if;

  return v_updated_id;
end;
$$;

revoke all on function public.actualizar_mi_perfil(text, text, text, text) from public, anon;
grant execute on function public.actualizar_mi_perfil(text, text, text, text) to authenticated;

commit;
