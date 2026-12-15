-- Auditoria dez/2026 (Candidatos até admitir): mensagens claras quando a vaga não aceita a pessoa no distrito/tipo dela.
--
-- Problema: na vaga com distritos, a trava de maparh_admitir soma o pedido do distrito da pessoa. Quando a pessoa está
-- SEM distrito, num distrito que a vaga não tem, ou num tipo (local/móvel) que a vaga não pede ali, o pedido dá 0 e a
-- mensagem saía "a vaga já completou os locais deste distrito (0 de 0)", que o RH não entende.
-- Agora, no ramo com distritos, antes da conta:
--   * pessoa sem distrito → "defina o distrito da pessoa (a vaga é por distrito)";
--   * distrito fora da vaga → "o distrito da pessoa não está nesta vaga";
--   * tipo não pedido no distrito → "esta vaga não pede locais/móveis neste distrito".
-- A regra (quem pode e quem não pode ser admitido) é a MESMA de antes: só muda o texto do erro.
-- A tela (js/pages/candidatos.js, travaDaVaga/bloqueios) já não libera o botão Admitir nesses casos, então funciona
-- antes e depois desta migração.
--
-- Esta é a versão completa da função: inclui também a regra da vaga antiga (sem distritos) de
-- auditoria-dez26-vaga-antiga-tipo.sql (só admite do tipo da vaga e conta só os admitidos desse tipo).
-- Pode rodar depois dela, ou no lugar dela. Idempotente: create or replace, pode rodar mais de uma vez.

create or replace function public.maparh_admitir(p_pre uuid, p_atuacao text, p_base text default null)
returns jsonb language plpgsql set search_path to '' as $$
declare v_id uuid; r record; v jsonb; v_ped int; v_adm int; v_outro text; v_tipo text; r_tipo text; v_tem_dist boolean;
begin
  select * into r from public.maparh_preadmissoes where id = p_pre;
  if r.id is null then raise exception 'Não deu para admitir: candidato não encontrado ou sem permissão.'; end if;
  -- a mesma pessoa não pode estar admitida em outro processo (outro projeto) ao mesmo tempo
  select pr.projeto_id into v_outro from public.maparh_preadmissoes pr where pr.pessoa_id = r.pessoa_id and pr.id <> r.id and pr.situacao = 'admitido' limit 1;
  if v_outro is not null then raise exception 'ADMISSAO_BLOQUEADA: esta pessoa já está admitida em outro projeto; desfaça lá antes'; end if;
  -- não passar do pedido da vaga (por distrito e tipo; vaga antiga sem distritos: pela quantidade, só do tipo da vaga)
  if r.vaga_id is not null then
    perform pg_advisory_xact_lock(hashtext('maparh-vaga-' || r.vaga_id));
    select dados into v from public.maparh_itens where colecao = 'vagas' and id = r.vaga_id and not removido;
    if v is not null then
      if jsonb_typeof(v->'distritos') = 'array' and jsonb_array_length(v->'distritos') > 0 then
        r_tipo := case when r.tipo = 'MOVEL' then 'MOVEL' else 'LOCAL' end;
        if r.distrito_id is null then
          raise exception 'ADMISSAO_BLOQUEADA: defina o distrito da pessoa na ficha (esta vaga é por distrito)';
        end if;
        select exists (select 1 from jsonb_array_elements(v->'distritos') d where d->>'distritoId' = r.distrito_id) into v_tem_dist;
        if not v_tem_dist then
          raise exception 'ADMISSAO_BLOQUEADA: o distrito da pessoa não está nesta vaga; mude o distrito na ficha ou use outra vaga';
        end if;
        select coalesce(sum(case when r_tipo = 'MOVEL' then coalesce(nullif(d->>'moveis', '')::int, 0) else coalesce(nullif(d->>'locais', '')::int, 0) end), 0) into v_ped
          from jsonb_array_elements(v->'distritos') d where d->>'distritoId' = r.distrito_id;
        if v_ped = 0 then
          raise exception 'ADMISSAO_BLOQUEADA: esta vaga não pede % neste distrito; mude o tipo (local ou móvel) ou o distrito na ficha',
            case when r_tipo = 'MOVEL' then 'móveis' else 'locais' end;
        end if;
        select count(*) into v_adm from public.maparh_preadmissoes x
          where x.vaga_id = r.vaga_id and x.situacao = 'admitido' and x.distrito_id is not distinct from r.distrito_id and x.tipo = r.tipo;
        if v_adm >= v_ped then
          raise exception 'ADMISSAO_BLOQUEADA: a vaga já completou os % deste distrito (% de %); aumente o pedido da vaga ou escolha outro distrito',
            case when r_tipo = 'MOVEL' then 'móveis' else 'locais' end, v_adm, v_ped;
        end if;
      else
        v_tipo := case when v->>'tipo' = 'MOVEL' then 'MOVEL' else 'LOCAL' end;
        r_tipo := case when r.tipo = 'MOVEL' then 'MOVEL' else 'LOCAL' end;
        if r_tipo <> v_tipo then
          raise exception 'ADMISSAO_BLOQUEADA: esta vaga pede só pessoas %; mude o tipo do candidato ou use uma vaga que peça %',
            case when v_tipo = 'MOVEL' then 'móveis' else 'locais' end, case when r_tipo = 'MOVEL' then 'móveis' else 'locais' end;
        end if;
        v_ped := nullif(v->>'quantidade', '')::int;
        select count(*) into v_adm from public.maparh_preadmissoes x
          where x.vaga_id = r.vaga_id and x.situacao = 'admitido' and (case when x.tipo = 'MOVEL' then 'MOVEL' else 'LOCAL' end) = v_tipo;
        if v_ped is not null and v_adm >= v_ped then raise exception 'ADMISSAO_BLOQUEADA: a vaga já está completa (% de %)', v_adm, v_ped; end if;
      end if;
    end if;
  end if;
  perform set_config('maparh.via_funcao', '1', true);
  update public.maparh_preadmissoes set situacao = 'admitido', registro_id = 'adm-' || p_pre::text
    where id = p_pre and situacao = 'em_andamento' returning id into v_id;
  perform set_config('maparh.via_funcao', '', true);
  if v_id is null then raise exception 'Não deu para admitir: o candidato não está em andamento ou você não tem permissão sobre ele.'; end if;
  return maparh_priv.registro_da_admissao(p_pre, p_atuacao, p_base);
end $$;

-- mesmas permissões de hoje (esquema-atual.sql): authenticated pode chamar; anon não
grant execute on function public.maparh_admitir(uuid, text, text) to authenticated;
revoke execute on function public.maparh_admitir(uuid, text, text) from anon;
