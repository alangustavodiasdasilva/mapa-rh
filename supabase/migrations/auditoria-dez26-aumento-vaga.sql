-- 14/12/2026 — Auditoria (vagas 4 e 5, perfis 4): aumento de vaga já aprovada.
--
-- Antes: quando o gestor aumentava uma vaga aprovada, o navegador gravava a vaga inteira de volta como
-- "aguardando" (aprovacao.situacao = 'pendente') e já com a quantidade/distritos novos. A vaga sumia de
-- "Em andamento", escondia admitidos e candidatos, e a trava de admissão (maparh_admitir, que lê
-- dados->'distritos') passava a usar o pedido AINDA NÃO aprovado.
--
-- Agora (js/store.js, salvarVaga): o aumento fica guardado à parte em dados->'aumentoPendente' e a vaga
-- continua aprovada, com quantidade/distritos aprovados. O administrador aprova (aprovarAumento: aplica os
-- números) ou recusa (recusarAumento). Por isso maparh_admitir NÃO precisa mudar: ele continua lendo o
-- pedido aprovado.
--
-- Esta migração só reforça a regra no banco: quem não é administrador não consegue AUMENTAR direto o pedido
-- de uma vaga aprovada (quantidade maior, distrito novo ou mais locais/móveis num distrito). Diminuir, mudar
-- texto, data, status e gravar o aumentoPendente continuam liberados. O JS novo já respeita isso, então
-- funciona antes e depois desta migração. É idempotente (create or replace + drop/create trigger).
--
-- O resto da função é igual à versão de lote-a-travas.sql / esquema-atual.sql.

create or replace function maparh_priv.guardar_item() returns trigger
language plpgsql security definer set search_path to '' as $$
declare v_old public.maparh_itens; v_base text; v_perfil text; v_cresceu boolean;
begin
  if new.colecao = 'auditoria' then return new; end if;
  select * into v_old from public.maparh_itens where colecao = new.colecao and id = new.id;
  if new.dados is not null and new.dados ? '_base' then
    v_base := nullif(new.dados->>'_base', '');
    new.dados := new.dados - '_base';
    if v_old.id is not null and not v_old.removido and v_base is not null and auth.uid() is not null
       and nullif(v_old.dados->>'atualizadoEm', '') is not null and (v_old.dados->>'atualizadoEm') is distinct from v_base then
      raise exception 'CONFLITO_VERSAO_ITEM: outra pessoa alterou "%" antes de você', coalesce(v_old.dados->>'titulo', v_old.dados->>'nome', new.id) using errcode = 'P0001';
    end if;
  end if;
  -- excluir guarda o conteúdo (recuperável)
  if new.removido and (new.dados is null or new.dados = '{}'::jsonb) and v_old.id is not null then new.dados := v_old.dados; end if;
  if auth.uid() is not null and new.colecao = 'vagas' then
    v_perfil := maparh_priv.perfil();
    -- aprovar/recusar: só administrador
    if coalesce(new.dados->'aprovacao'->>'situacao', '') in ('aprovada', 'recusada')
       and coalesce(new.dados->'aprovacao'->>'situacao', '') is distinct from coalesce(v_old.dados->'aprovacao'->>'situacao', '')
       and v_perfil is distinct from 'admin' then
      raise exception 'REGRA_VAGA: só um administrador pode aprovar ou recusar vagas' using errcode = 'P0001';
    end if;
    -- aumentar o pedido de uma vaga já aprovada: só administrador (os outros pedem o aumento, que fica em aumentoPendente)
    -- vaga antiga, sem o bloco "aprovacao", conta como aprovada (igual ao sistema)
    if v_perfil is distinct from 'admin' and v_old.id is not null and not coalesce(v_old.removido, false)
       and not coalesce(new.removido, false) and new.dados is not null
       and coalesce(v_old.dados->'aprovacao'->>'situacao', 'aprovada') = 'aprovada'
       and coalesce(new.dados->'aprovacao'->>'situacao', 'aprovada') = 'aprovada' then
      v_cresceu := coalesce(nullif(new.dados->>'quantidade', '')::numeric, 0) > coalesce(nullif(v_old.dados->>'quantidade', '')::numeric, 0)
        or exists (
          select 1
          from jsonb_array_elements(case when jsonb_typeof(new.dados->'distritos') = 'array' then new.dados->'distritos' else '[]'::jsonb end) n
          left join lateral (
            select o from jsonb_array_elements(case when jsonb_typeof(v_old.dados->'distritos') = 'array' then v_old.dados->'distritos' else '[]'::jsonb end) o
            where o->>'distritoId' = n->>'distritoId' limit 1
          ) ant on true
          where coalesce(nullif(n->>'locais', '')::numeric, 0) > coalesce(nullif(ant.o->>'locais', '')::numeric, 0)
             or coalesce(nullif(n->>'moveis', '')::numeric, 0) > coalesce(nullif(ant.o->>'moveis', '')::numeric, 0));
      if v_cresceu then
        raise exception 'REGRA_VAGA: o aumento da vaga "%" precisa da aprovação de um administrador; atualize a tela e peça o aumento de novo', coalesce(v_old.dados->>'titulo', new.id) using errcode = 'P0001';
      end if;
    end if;
    -- excluir vaga com candidatos: não (cancele a vaga)
    if new.removido and not coalesce(v_old.removido, true)
       and exists (select 1 from public.maparh_preadmissoes p where p.vaga_id = new.id and p.situacao in ('em_andamento', 'admitido')) then
      raise exception 'REGRA_VAGA: a vaga "%" tem candidatos; use Cancelar vaga em vez de excluir', coalesce(v_old.dados->>'titulo', new.id) using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists maparh_itens_guardar on public.maparh_itens;
create trigger maparh_itens_guardar before insert or update on public.maparh_itens
  for each row execute function maparh_priv.guardar_item();
