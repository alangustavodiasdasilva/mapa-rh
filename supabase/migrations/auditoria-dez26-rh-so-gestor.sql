-- Auditoria dez/2026 (Perfis e permissões): "Acessa Candidatos" (maparh_membros.rh) só vale para o GESTOR.
--
-- Problema: a caixa "Acessa Candidatos" do formulário de usuário ficava só escondida para os outros perfis, mas era
-- enviada mesmo assim. Um gestor com a caixa marcada que virava Visualizador (leitor) continuava com rh = true, e o
-- banco aceitava: pode_rh() olhava só m.rh e rh_ve_tudo() aceitava m.rh de qualquer perfil que não fosse analista.
-- Resultado: o leitor lia CPF, nascimento e telefone de todos os candidatos, enquanto a tela dizia
-- "Visualizador: não vê dados pessoais".
--
-- O que esta migração faz (a tela, js/pages/usuarios.js e js/store.js, já grava e confere a mesma regra, então
-- funciona antes e depois dela):
--   1) pode_rh() e rh_ve_tudo() só contam a marca rh quando o perfil é gestor;
--   2) maparh_definir_rh recusa ligar a marca para quem não é gestor;
--   3) um gatilho em maparh_membros desliga a marca sempre que o perfil não é gestor (cobre também a troca de perfil
--      feita pela função maparh-usuarios, que não mexe na coluna rh);
--   4) corrige quem já está assim (rh = true em perfil que não é gestor).
-- Idempotente: create or replace / drop trigger if exists; pode rodar mais de uma vez.

-- 1) regras de leitura de candidatos
create or replace function maparh_priv.pode_rh() returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.maparh_membros m where m.user_id = (select auth.uid()) and m.ativo
  and (m.perfil in ('admin', 'analista') or (m.rh and m.perfil = 'gestor'))) $$;

create or replace function maparh_priv.rh_ve_tudo() returns boolean language sql stable security definer set search_path to ''
as $$ select exists (select 1 from public.maparh_membros m where m.user_id = (select auth.uid()) and m.ativo
  and (m.perfil = 'admin' or (m.rh and m.perfil = 'gestor'))) $$;

-- 2) só o administrador liga a marca, e só para gestor
create or replace function public.maparh_definir_rh(p_usuario uuid, p_rh boolean) returns void
language plpgsql security definer set search_path to '' as $$
begin
  if (select maparh_priv.perfil()) is distinct from 'admin' then raise exception 'Somente administradores podem liberar o acesso à pré-admissão.'; end if;
  if p_rh and (select m.perfil from public.maparh_membros m where m.user_id = p_usuario) is distinct from 'gestor' then
    raise exception 'Só o gestor recebe o acesso a Candidatos. O RH (analista) e o administrador já têm pelo perfil; o visualizador não vê dados pessoais.';
  end if;
  update public.maparh_membros set rh = coalesce(p_rh, false) where user_id = p_usuario;
end $$;

-- 3) gatilho: perfil que não é gestor fica sempre com a marca desligada
create or replace function maparh_priv.rh_so_gestor() returns trigger language plpgsql set search_path to '' as $$
begin
  if new.perfil is distinct from 'gestor' then new.rh := false; end if;
  return new;
end $$;

drop trigger if exists maparh_membros_rh_so_gestor on public.maparh_membros;
create trigger maparh_membros_rh_so_gestor before insert or update on public.maparh_membros
  for each row execute function maparh_priv.rh_so_gestor();

-- 4) corrige quem já está com a marca ligada fora do perfil gestor
update public.maparh_membros set rh = false where rh and perfil is distinct from 'gestor';

-- permissões iguais às das versões anteriores das funções
revoke all on function maparh_priv.pode_rh() from public, anon;
revoke all on function maparh_priv.rh_ve_tudo() from public, anon;
grant execute on function maparh_priv.pode_rh() to authenticated;
grant execute on function maparh_priv.rh_ve_tudo() to authenticated;
revoke all on function public.maparh_definir_rh(uuid, boolean) from public, anon;
grant execute on function public.maparh_definir_rh(uuid, boolean) to authenticated;
