-- Cria o perfil 'comercial' automaticamente no primeiro login (Microsoft 365 ou e-mail).
-- Gestores/admins continuam sendo promovidos manualmente: update perfis set papel='gestor' where email='...';
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome, email, papel)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    'comercial'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_criar_perfil_novo_usuario on auth.users;
create trigger trg_criar_perfil_novo_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();
