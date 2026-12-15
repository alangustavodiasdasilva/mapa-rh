// Teste do pedido de vaga com aprovação (só o store.js, sem banco). Uso, na pasta do projeto: node testes/vagas.test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const raiz = process.argv[2] || path.join(__dirname, '..');
const fonte = fs.readFileSync(path.join(raiz, 'js/store.js'), 'utf8');

// ---------- um "navegador" só com o Store (mesmos stubs do nuvem.test.js, sem a nuvem) ----------
function navegador() {
  const guarda = new Map(); const avisos = [];
  const ctx = {
    console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {}, Date, JSON, Math, Object, Array, Map, Set, String, Number, Promise, Error, parseInt, parseFloat, isNaN, encodeURIComponent,
    localStorage: { getItem: k => guarda.has(k) ? guarda.get(k) : null, setItem: (k, v) => guarda.set(k, String(v)), removeItem: k => guarda.delete(k), key: i => [...guarda.keys()][i], get length() { return guarda.size; } },
    navigator: { onLine: true },
    document: { hidden: false, getElementById: () => null, querySelector: () => null, addEventListener: () => {}, createElement: () => ({}), head: { appendChild: () => {} } },
    UI: { toast: (m) => avisos.push(m), baixarArquivo: () => {}, confirmar: async () => true },
    sha256: s => 'h' + s, fetch: async () => ({ ok: true, json: async () => ({}) }),
    addEventListener: () => {}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fonte + '\n;this.Store = Store;', ctx);
  return ctx;
}
let falhas = 0;
const conferir = (nome, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FALHA') + ' ' + nome + (cond ? '' : ' ' + extra)); if (!cond) falhas++; };
const erroDe = fn => { try { fn(); return ''; } catch (e) { return e.message || String(e); } };
const diasAtras = n => new Date(Date.now() - n * 86400000).toISOString();
const dia = n => { const d = new Date(Date.now() + n * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const S = navegador().Store; S.init();
const admin = S.usuarios()[0];
const gestor = { login: 'beto', nome: 'Beto', perfil: 'gestor' };
conferir('ambiente: primeiro usuário é administrador', admin && admin.perfil === 'admin');
const proj = S.salvarProjeto({ nome: 'Sul 2026', uf: 'RS', ufs: ['RS', 'SC', 'PR'], ano: 2026 }, admin);
S.salvarCidade({ nome: 'Soledade', uf: 'RS', lat: -28.2, lng: -51.5, origem: 'manual' });
S.salvarCidade({ nome: 'Vacaria', uf: 'RS', lat: -28.5, lng: -50.9, origem: 'manual' });
const lv = S.resolverCidade('Soledade', 'RS'), vac = S.resolverCidade('Vacaria', 'RS');
const base = { titulo: 'Operador de secador', projetoId: proj.id, cidadeId: lv.id, tipo: 'LOCAL', quantidade: 2 };
const pedido = extra => ({ ...base, solicitante: 'Carla', prioridade: 'alta', dataNecessidade: dia(30), justificativa: { tipo: 'safra', texto: 'colheita de verão' }, recrutador: 'Ana', ...extra });

// 1) vaga nova nasce pendente, com os campos do pedido
const v1 = S.salvarVaga(pedido(), gestor);
conferir('vaga nova nasce aguardando aprovação', v1.status === 'aguardando' && v1.aprovacao.situacao === 'pendente' && v1.aprovada === false && v1.situacaoAprovacao === 'pendente');
conferir('campos do pedido gravados', v1.solicitante === 'Carla' && v1.prioridade === 'alta' && v1.dataNecessidade === dia(30) && v1.justificativa.tipo === 'safra' && v1.justificativa.texto === 'colheita de verão' && v1.recrutador === 'Ana');
conferir('status pedido na criação é ignorado (não pula a aprovação)', S.salvarVaga(pedido({ status: 'aberta' }), gestor).status === 'aguardando');
const minima = S.salvarVaga(base, gestor);
conferir('chamada antiga, sem os campos novos, continua funcionando', minima.status === 'aguardando' && minima.prioridade === 'normal' && minima.solicitante === 'Beto' && minima.dataNecessidade === null);

// 2) validação dos campos novos
conferir('prioridade inválida é recusada', /Prioridade/.test(erroDe(() => S.salvarVaga(pedido({ prioridade: 'ontem' }), gestor))));
conferir('data de necessidade inválida é recusada', /inválida/.test(erroDe(() => S.salvarVaga(pedido({ dataNecessidade: '31/12/2026' }), gestor))));
conferir('motivo inválido é recusado', /Motivo/.test(erroDe(() => S.salvarVaga(pedido({ justificativa: { tipo: 'vontade' } }), gestor))));
conferir('motivo "outro" exige o texto', /Descreva/.test(erroDe(() => S.salvarVaga(pedido({ justificativa: { tipo: 'outro', texto: ' ' } }), gestor))));

// 3) não aprovada não pode ser divulgada nem receber candidato
conferir('vaga pendente não pode ser divulgada', /aprovada/.test(erroDe(() => S.marcarDivulgacao(v1.id, 'sine', true, gestor))) && !Object.keys(S.vaga(v1.id).divulgacao).length && S.vaga(v1.id).status === 'aguardando');
conferir('vaga pendente não recebe candidato', /aprovada/.test(erroDe(() => S.salvarCandidato({ nome: 'Zé', vagaId: v1.id, cidadeId: vac.id }, gestor))) && S.candidatos().length === 0);
conferir('vaga pendente não pode ser aberta à mão', /aprovada/.test(erroDe(() => S.mudarStatusVaga(v1.id, 'aberta', gestor))) && S.vaga(v1.id).status === 'aguardando');
conferir('editar vaga pendente não muda o status', S.salvarVaga(pedido({ id: v1.id, status: 'divulgada' }), gestor).status === 'aguardando');

// 4) aprovar: só administrador
conferir('gestor não aprova', /administrador/.test(erroDe(() => S.aprovarVaga(v1.id, gestor))) && S.vaga(v1.id).status === 'aguardando');
conferir('gestor não cria vaga já aprovada', /administrador/.test(erroDe(() => S.salvarVaga(pedido({ jaAprovada: true }), gestor))));
const a1 = S.aprovarVaga(v1.id, admin);
conferir('administrador aprova: vaga fica aberta', a1.status === 'aberta' && a1.aprovada && a1.aprovacao.situacao === 'aprovada' && a1.aprovacao.por === admin.login && !!a1.aprovacao.em);
conferir('aprovar duas vezes dá erro', /já está aprovada/.test(erroDe(() => S.aprovarVaga(v1.id, admin))));
S.marcarDivulgacao(v1.id, 'sine', true, admin);
conferir('vaga aprovada pode ser divulgada', S.vaga(v1.id).status === 'divulgada' && !!S.vaga(v1.id).divulgacao.sine);
const cand = S.salvarCandidato({ nome: 'Zé da Silva', vagaId: v1.id, cidadeId: vac.id }, admin);
conferir('vaga aprovada recebe candidato', S.candidatos().length === 1 && cand.vagaId === v1.id);
const direta = S.salvarVaga(pedido({ titulo: 'Auxiliar de armazém', quantidade: 1, jaAprovada: true }), admin);
conferir('administrador cria vaga já aprovada', direta.status === 'aberta' && direta.aprovada && direta.aprovacao.por === admin.login);

// 5) recusar: só administrador e com motivo
const v2 = S.salvarVaga(pedido({ titulo: 'Motorista' }), gestor);
conferir('gestor não recusa', /administrador/.test(erroDe(() => S.recusarVaga(v2.id, 'sem verba', gestor))));
conferir('recusar sem motivo dá erro', /motivo/i.test(erroDe(() => S.recusarVaga(v2.id, '   ', admin))) && S.vaga(v2.id).status === 'aguardando');
const r2 = S.recusarVaga(v2.id, 'Sem orçamento neste mês', admin);
conferir('recusar fecha a vaga como Recusada e guarda o motivo', r2.status === 'recusada' && r2.aprovacao.situacao === 'recusada' && r2.aprovacao.motivo === 'Sem orçamento neste mês' && r2.aprovacao.por === admin.login && !r2.aprovada);
conferir('vaga recusada não pode ser divulgada', /aprovada/.test(erroDe(() => S.marcarDivulgacao(v2.id, 'sine', true, admin))));
conferir('vaga aprovada não pode ser recusada', /cancele/.test(erroDe(() => S.recusarVaga(v1.id, 'mudei de ideia', admin))));
S.mudarStatusVaga(v2.id, 'aguardando', gestor);
conferir('pedido recusado pode ser reenviado para aprovação', S.vaga(v2.id).status === 'aguardando' && S.vaga(v2.id).aprovacao.situacao === 'pendente');
S.mudarStatusVaga(v2.id, 'cancelada', gestor);
conferir('pedido pendente pode ser cancelado por quem pediu', S.vaga(v2.id).status === 'cancelada');
conferir('auditoria registra aprovar e recusar', ['vaga.aprovar', 'vaga.recusar'].every(a => S.auditoria().some(x => x.acao === a)));

// 6) vaga antiga, gravada antes da aprovação existir (sem o bloco `aprovacao`), conta como aprovada
S.dados.vagas.push({ id: 'antiga', criadoEm: diasAtras(40), criadoPor: 'ana', status: 'aberta', divulgacao: {}, titulo: 'Vigia', projetoId: proj.id, cidadeId: lv.id, tipo: 'LOCAL', quantidade: 1 });
const antiga = S.vagasVisiveis(admin).find(v => v.id === 'antiga');
conferir('vaga antiga sem aprovacao conta como aprovada', antiga && antiga.aprovada === true && antiga.situacaoAprovacao === 'aprovada' && antiga.prioridade === 'normal' && antiga.atrasada === false);
S.marcarDivulgacao('antiga', 'whatsapp', true, admin);
conferir('vaga antiga pode ser divulgada e editada sem ganhar aprovação pendente', S.vaga('antiga').status === 'divulgada' && S.salvarVaga({ ...S.vaga('antiga'), status: 'selecao' }, admin).status === 'selecao' && S.vaga('antiga').aprovacao === undefined);
conferir('vaga antiga: dias em aberto contados da criação', S.vagasVisiveis(admin).find(v => v.id === 'antiga').diasAberta === 40);

// 7) atraso: aberta, com posição em aberto e data de necessidade vencida
const enr = id => S.vagasVisiveis(admin).find(v => v.id === id);
conferir('data de necessidade no futuro: não está atrasada', enr(v1.id).atrasada === false && enr(v1.id).diasAtraso === 0);
S.vaga(v1.id).dataNecessidade = dia(-5);
conferir('data de necessidade vencida com posição em aberto: atrasada', enr(v1.id).atrasada === true && enr(v1.id).diasAtraso === 5);
S.vaga(v1.id).dataNecessidade = dia(0);
conferir('data de necessidade hoje ainda não é atraso', enr(v1.id).atrasada === false);
const v3 = S.salvarVaga(pedido({ titulo: 'Eletricista', dataNecessidade: dia(-10) }), gestor);
conferir('pedido pendente com data vencida não conta como atrasado', enr(v3.id).atrasada === false && enr(v3.id).diasAberta === null);
S.vaga(v1.id).dataNecessidade = dia(-5);
let resumo = S.resumoRecrutamento(admin);
conferir('resumo: aguardando aprovação e atrasadas', resumo.aguardandoAprovacao === 3 && resumo.atrasadas === 1, JSON.stringify(resumo));
conferir('resumo: chaves antigas mantidas e pendente fora das abertas', ['vagasAbertas', 'posicoes', 'semDivulgacao', 'prazoVencido', 'semCandidatos', 'semCidade', 'candidatos', 'emDocumentos', 'admitidos'].every(k => typeof resumo[k] === 'number') && resumo.vagasAbertas === 3, JSON.stringify(resumo));

// 8) indicadores
conferir('taxa de preenchimento sem vaga aprovada é null', S.taxaPreenchimento([]) === null && S.taxaPreenchimento([S.vaga(v3.id)]) === null);
conferir('tempo médio sem dados é null', S.tempoMedioContratacao(S.vagas()) === null && S.tempoMedioContratacao([]) === null);
conferir('taxa de preenchimento 0% antes de admitir', S.taxaPreenchimento(S.vagasVisiveis(admin)) === 0);
S.moverCandidato(cand.id, 'admitido', admin);
// aprovadas e não canceladas: v1 (2 posições), direta (1), antiga (1) = 4 posições; 1 preenchida = 25%
conferir('taxa de preenchimento = preenchidas ÷ aprovadas × 100', S.taxaPreenchimento(S.vagasVisiveis(admin)) === 25 && S.taxaPreenchimento(S.vagas()) === 25, String(S.taxaPreenchimento(S.vagasVisiveis(admin))));
conferir('vaga ainda com posição em aberto continua atrasada depois de 1 admissão', enr(v1.id).atrasada === true && enr(v1.id).faltam === 1);
S.vaga(v1.id).aprovacao.em = diasAtras(12); S.candidato(cand.id).admitidoEm = diasAtras(2);
conferir('tempo médio de contratação = aprovação até admissão', S.tempoMedioContratacao(S.vagas()) === 10, String(S.tempoMedioContratacao(S.vagas())));
// admissão em vaga antiga (sem data de aprovação) não entra na média
const cand2 = S.salvarCandidato({ nome: 'Maria', vagaId: 'antiga', cidadeId: vac.id }, admin);
S.moverCandidato(cand2.id, 'admitido', admin);
conferir('admissão em vaga sem data de aprovação fica fora do tempo médio', S.tempoMedioContratacao(S.vagas()) === 10 && S.tempoMedioContratacao([S.vaga('antiga')]) === null);
conferir('vaga completa deixa de estar atrasada e de contar dias', (() => { S.vaga('antiga').dataNecessidade = dia(-3); const a = enr('antiga'); return a.status === 'preenchida' && a.atrasada === false && a.diasAberta === null; })());
const ind = S.indicadoresVagas(S.vagasVisiveis(admin));
conferir('indicadores da tela', ind.aguardandoAprovacao === 3 && ind.abertas === 2 && ind.atrasadas === 1 && ind.taxaPreenchimento === 50 && ind.tempoMedioContratacao === 10, JSON.stringify(ind));

// 9) conta única de pedido x admitido x falta (Store.saldoVaga / saldoVagas / vagasDoFiltro): a mesma resposta em todas as telas
{
  const N = navegador().Store; N.init();
  const adm = N.usuarios()[0];
  const pj = N.salvarProjeto({ nome: 'Sul 2026', uf: 'RS', ufs: ['RS', 'SC'], ano: 2026 }, adm);
  for (const [n, uf, la, ln] of [['Soledade', 'RS', -28.2, -51.5], ['Vacaria', 'RS', -28.5, -50.9], ['Caxias do Sul', 'RS', -29.1, -51.1], ['Bento Goncalves', 'RS', -29.1, -51.5], ['Lages', 'SC', -27.8, -50.3]]) N.salvarCidade({ nome: n, uf, lat: la, lng: ln, origem: 'manual' });
  const C = (n, uf = 'RS') => N.resolverCidade(n, uf);
  const lv = C('Soledade'), vc = C('Vacaria'), cx = C('Caxias do Sul'), bg = C('Bento Goncalves'), lg = C('Lages', 'SC');
  const D1 = N.salvarDistrito({ nome: 'Norte', uf: 'RS' }, adm); N.salvarMicro(D1.id, { nome: 'Campos', cidadeIds: [lv.id, vc.id], poloCidadeId: lv.id }, adm);
  const D2 = N.salvarDistrito({ nome: 'Serra', uf: 'RS' }, adm); N.salvarMicro(D2.id, { nome: 'Uva', cidadeIds: [cx.id, bg.id], poloCidadeId: cx.id }, adm);
  const micro1 = N.distrito(D1.id).micros[0];
  const nova = (t, ext) => N.salvarVaga({ titulo: t, projetoId: pj.id, jaAprovada: true, ...ext }, adm);
  const vA = nova('Operador', { distritos: [{ distritoId: D1.id, locais: 3, moveis: 2 }] });
  const vB = nova('Classificador', { distritos: [{ distritoId: D2.id, locais: 2, moveis: 0 }] });
  N.salvarVaga({ titulo: 'Eletricista', projetoId: pj.id, distritos: [{ distritoId: D1.id, locais: 1, moveis: 0 }] }, adm);   // aguardando aprovação: fora
  const vD = nova('Motorista', { distritos: [{ distritoId: D2.id, locais: 0, moveis: 4 }] }); N.mudarStatusVaga(vD.id, 'cancelada', adm);   // cancelada: fora
  const vF = nova('Auxiliar', { distritos: [{ distritoId: D1.id, locais: 2, moveis: 0 }] }); N.mudarStatusVaga(vF.id, 'preenchida', adm);   // "Preenchida" à mão com 1 faltando
  // vagas antigas (sem distrito): LOCAL em Soledade (cai no Norte pela cidade) e MÓVEL em Lages (fora de qualquer distrito)
  N.dados.vagas.push({ id: 'vE', criadoEm: diasAtras(40), status: 'divulgada', divulgacao: { radio: { em: diasAtras(39) } }, titulo: 'Vigia', projetoId: pj.id, cidadeId: lv.id, tipo: 'LOCAL', quantidade: 2 });
  N.dados.vagas.push({ id: 'vG', criadoEm: diasAtras(40), status: 'divulgada', titulo: 'Tratorista', projetoId: pj.id, cidadeId: lg.id, tipo: 'MOVEL', quantidade: 1 });
  const p = (vaga, d, tipo, situacao = 'admitido', etapa = 'documentos') => ({ vaga_id: vaga, distrito_id: d, tipo, situacao, etapa });
  N.definirContagemVagas(N.contagemDoAndamento([
    p(vA.id, D1.id, 'LOCAL'), p(vA.id, D1.id, 'LOCAL'), p(vA.id, D1.id, 'MOVEL'), p(vA.id, D1.id, 'MOVEL', 'em_andamento', 'triagem'),
    p(vB.id, D2.id, 'LOCAL'), p(vD.id, D2.id, 'MOVEL'), p('vE', D1.id, 'MOVEL'), p(vF.id, D1.id, 'LOCAL'), p('vG', null, 'MOVEL')]));
  const todas = N.vagasVisiveis(adm), e = id => todas.find(v => v.id === id);
  const sv = f => N.saldoVagas(N.vagasDoFiltro(adm, f), f);
  // vaga antiga LOCAL não é completada por admitido MÓVEL
  conferir('conta única: vaga antiga LOCAL não conta o admitido MÓVEL', e('vE').admitidosValidos === 0 && e('vE').faltam === 2 && e('vE').admForaTipo === 1 && e('vE').status === 'divulgada', JSON.stringify({ a: e('vE').admitidosValidos, f: e('vE').faltam }));
  conferir('conta única: vaga antiga do tipo certo completa', e('vG').faltam === 0 && e('vG').status === 'preenchida');
  // sem filtro: Operador 3/5 + Classificador 1/2 + Vigia 0/2 + Auxiliar 1/2 + Tratorista 1/1 = 6 de 12
  const s0 = sv({});
  conferir('conta única: sem filtro 6 de 12, faltam 6 (aguardando e cancelada fora; Preenchida com falta dentro)', s0.pedidas === 12 && s0.admitidas === 6 && s0.faltam === 6 && s0.vagas === 5, JSON.stringify({ p: s0.pedidas, a: s0.admitidas, f: s0.faltam, v: s0.vagas }));
  conferir('conta única: avisa a vaga marcada Preenchida ainda com falta', s0.preenchidasComFalta === 1);
  conferir('conta única: vaga antiga cai no distrito da cidade; sem distrito vira linha própria', (() => { const n = s0.porDistrito.find(x => x.id === D1.id); return n.pedidas === 9 && n.admitidas === 4 && s0.semDistrito && s0.semDistrito.pedidas === 1 && s0.semDistrito.faltam === 0; })());
  // tipo MÓVEL: só o que é móvel (Operador 1 de 2 + Tratorista 1 de 1)
  const sM = sv({ tipo: 'MOVEL' });
  conferir('conta única: filtro MÓVEL = 2 de 3, faltam 1', sM.pedidas === 3 && sM.admitidas === 2 && sM.faltam === 1 && sM.vagas === 2, JSON.stringify({ p: sM.pedidas, a: sM.admitidas }));
  const sL = sv({ tipo: 'LOCAL' });
  conferir('conta única: local + móvel = total', sL.pedidas + sM.pedidas === s0.pedidas && sL.faltam + sM.faltam === s0.faltam);
  // distrito Norte: Operador 3/5 + Vigia 0/2 (pela cidade) + Auxiliar 1/2 = 4 de 9; micro Campos dá o mesmo
  const sN = sv({ distritoId: D1.id });
  conferir('conta única: distrito Norte 4 de 9 com a vaga antiga pela cidade', sN.pedidas === 9 && sN.admitidas === 4 && N.vagasDoFiltro(adm, { distritoId: D1.id }).some(v => v.id === 'vE'), JSON.stringify({ p: sN.pedidas, a: sN.admitidas }));
  const sMi = sv({ distritoId: D1.id, microId: micro1.id });
  conferir('conta única: microrregião usa o distrito dela', sMi.pedidas === 9 && sMi.faltam === 5);
  conferir('conta única: Norte + MÓVEL = 1 de 2', (() => { const x = sv({ distritoId: D1.id, tipo: 'MOVEL' }); return x.pedidas === 2 && x.admitidas === 1; })());
  conferir('conta única: Serra mostra só o Classificador (cancelada fora)', (() => { const x = sv({ distritoId: D2.id }); return x.pedidas === 2 && x.admitidas === 1 && x.vagas === 1; })());
  // uma vaga só: frase "faltam N de M"
  conferir('saldo de uma vaga e a frase para a tela', N.textoSaldo(N.saldoVaga(e(vA.id))) === 'faltam 2 de 5' && N.textoSaldo(N.saldoVaga(e(vA.id), { tipo: 'MOVEL' })) === 'falta 1 de 2' && N.textoSaldo(N.saldoVaga(e('vG'))) === 'completa (1 de 1)');
  // o resumo do Início usa a mesma conta e os mesmos filtros
  const r0 = N.resumoRecrutamento(adm, {}), rM = N.resumoRecrutamento(adm, { tipo: 'MOVEL' }), rS = N.resumoRecrutamento(adm, { distritoId: D2.id });
  conferir('resumo do Início: pessoas a contratar = a conta única', r0.posicoes === s0.faltam && rM.posicoes === 1 && r0.preenchidasComFalta === 1, JSON.stringify({ r0: r0.posicoes, rM: rM.posicoes }));
  conferir('resumo do Início: chamada antiga (só projeto) continua igual', N.resumoRecrutamento(adm, pj.id).posicoes === s0.faltam);
  conferir('resumo do Início: filtro de distrito vale para vagas abertas', rS.vagasAbertas === 1 && r0.vagasAbertas === 3, JSON.stringify({ rS: rS.vagasAbertas, r0: r0.vagasAbertas }));
  // "divulgada sem ninguém em processo" igual ao quadro de Vagas: Vigia (divulgada, faltam 2, ninguém em processo)
  conferir('resumo do Início: divulgada sem ninguém em processo (mesma regra de Vagas)', r0.semCandidatos === 1, String(r0.semCandidatos));
  // contratações por distrito: a admissão vai pelo distrito gravado; a antiga, pela cidade de atuação
  N.dados.registros.push({ id: 'adm-x', projetoId: pj.id, tipo: 'LOCAL', cidadeId: vc.id, atuacao: cx.id, baseContratacao: cx.id, distritoId: D1.id, preadmissaoId: 'x', criadoEm: diasAtras(1) });
  N.dados.registros.push({ id: 'old1', projetoId: pj.id, tipo: 'LOCAL', cidadeId: vc.id, atuacao: vc.id, criadoEm: diasAtras(60) });
  const ids = f => N.registrosFiltrados({ usuario: adm, ...f }).map(r => r.id).sort().join(',');
  conferir('contratações: distrito gravado na admissão vale mais que a cidade', ids({ distritoId: D1.id }) === 'adm-x,old1' && ids({ distritoId: D2.id }) === '', ids({ distritoId: D1.id }) + ' | ' + ids({ distritoId: D2.id }));
  conferir('contratações: microrregião continua pela cidade de atuação', ids({ distritoId: D1.id, microId: micro1.id }) === 'old1');
  // anúncio por distrito (local x móvel): com a contagem, só o que falta; distrito completo sai
  const e2 = id => N.vagasVisiveis(adm).find(v => v.id === id);
  const adA = N.anuncioPorDistrito(e2(vA.id));
  conferir('anúncio: vaga com local e móvel mostra o que falta em cada um', adA.total === 2 && adA.linhas.length === 1 && adA.linhas[0] === 'Norte: 1 para quem mora na região e 1 com deslocamento', JSON.stringify(adA));
  conferir('anúncio: um distrito só, sem mistura, não divide', N.anuncioPorDistrito(e2(vB.id)).linhas.length === 0 && N.anuncioPorDistrito(e2('vE')).linhas.length === 0);
  const vDois = nova('Safrista', { distritos: [{ distritoId: D1.id, locais: 3, moveis: 0 }, { distritoId: D2.id, locais: 0, moveis: 4 }] });
  N.definirContagemVagas({ ...N.contagemDoAndamento([p(vDois.id, D1.id, 'LOCAL'), p(vDois.id, D1.id, 'LOCAL'), p(vDois.id, D1.id, 'LOCAL')]) });
  const adD = N.anuncioPorDistrito(e2(vDois.id));
  conferir('anúncio: dois distritos, o completo sai e o total é o que falta', adD.total === 4 && adD.linhas.join('|') === 'Serra: 4 com deslocamento', JSON.stringify(adD));
  N.definirContagemVagas(null);
  const adSem = N.anuncioPorDistrito(e2(vDois.id));
  conferir('anúncio: sem a contagem, anuncia o pedido inteiro por distrito', adSem.total === 7 && adSem.linhas.join('|') === 'Norte: 3 para quem mora na região|Serra: 4 com deslocamento', JSON.stringify(adSem));
  const txt = N.textoAnuncio(e2(vDois.id));
  conferir('anúncio completo traz a divisão por distrito', /Quantidade: 7 vagas/.test(txt) && txt.includes('- Norte: 3 para quem mora na região') && txt.includes('- Serra: 4 com deslocamento'), txt);
  conferir('anúncio completo de vaga crua (sem enriquecer) continua funcionando', /VAGA: SAFRISTA/.test(N.textoAnuncio(N.vaga(vDois.id))));
}

// 10) aumento de vaga já aprovada (auditoria dez/26: vagas 4 e 5, perfis 4): vira pedido à parte, a vaga segue em andamento
{
  const N = navegador().Store; N.init();
  const adm = N.usuarios()[0], gil = { login: 'gil', nome: 'Gil', perfil: 'gestor' };
  const pj = N.salvarProjeto({ nome: 'Sul 2026', uf: 'RS', ufs: ['RS'], ano: 2026 }, adm);
  for (const [n, la, ln] of [['Passo Fundo', -28.3, -52.4], ['Vacaria', -28.5, -50.9], ['Soledade', -28.2, -51.5]]) N.salvarCidade({ nome: n, uf: 'RS', lat: la, lng: ln, origem: 'manual' });
  const C = n => N.resolverCidade(n, 'RS');
  const DP = N.salvarDistrito({ nome: 'Passo Fundo', uf: 'RS' }, adm); N.salvarMicro(DP.id, { nome: 'PF', cidadeIds: [C('Passo Fundo').id], poloCidadeId: C('Passo Fundo').id }, adm);
  const DV = N.salvarDistrito({ nome: 'Vacaria', uf: 'RS' }, adm); N.salvarMicro(DV.id, { nome: 'VC', cidadeIds: [C('Vacaria').id], poloCidadeId: C('Vacaria').id }, adm);
  const DL = N.salvarDistrito({ nome: 'Planalto', uf: 'RS' }, adm); N.salvarMicro(DL.id, { nome: 'PL', cidadeIds: [C('Soledade').id], poloCidadeId: C('Soledade').id }, adm);
  const distAprov = [{ distritoId: DP.id, locais: 3, moveis: 2 }, { distritoId: DV.id, locais: 0, moveis: 4 }];
  const ped = (dist, ext) => ({ titulo: 'Operador de secador', projetoId: pj.id, distritos: dist, solicitante: 'Gil', dataNecessidade: dia(30), ...ext });
  const v = N.salvarVaga(ped(distAprov), gil);
  N.aprovarVaga(v.id, adm, [adm.login]);
  const emOriginal = diasAtras(20);
  N.vaga(v.id).aprovacao.em = emOriginal; N.vaga(v.id).aprovacao.primeiraEm = emOriginal;
  N.marcarDivulgacao(v.id, 'sine', true, adm);
  const pa = (d, tipo, situacao = 'admitido') => ({ vaga_id: v.id, distrito_id: d, tipo, situacao, etapa: 'documentos' });
  N.definirContagemVagas(N.contagemDoAndamento([pa(DP.id, 'LOCAL'), pa(DP.id, 'LOCAL'), pa(DV.id, 'MOVEL'), pa(DP.id, 'LOCAL', 'em_andamento'), pa(DV.id, 'MOVEL', 'em_andamento')]));
  const e = () => N.vagasVisiveis(adm).find(x => x.id === v.id);
  // o gestor muda Vacaria de 4 para 6 móveis
  const maior = [{ distritoId: DP.id, locais: 3, moveis: 2 }, { distritoId: DV.id, locais: 0, moveis: 6 }];
  const r1 = N.salvarVaga(ped(maior, { id: v.id }), gil);
  const cru = N.vaga(v.id);
  conferir('aumento: a vaga continua aprovada e em andamento (não volta para aguardando)', cru.status === 'divulgada' && cru.aprovacao.situacao === 'aprovada' && r1.aprovada === true, cru.status + ' ' + cru.aprovacao.situacao);
  conferir('aumento: vira pedido à parte (de 9 para 11) e a vaga segue com o aprovado', !!cru.aumentoPendente && cru.aumentoPendente.de === 9 && cru.aumentoPendente.para === 11 && cru.quantidade === 9 && cru.distritos.find(d => d.distritoId === DV.id).moveis === 4 && cru.aumentoPendente.distritos.find(d => d.distritoId === DV.id).moveis === 6 && cru.aumentoPendente.por === 'gil', JSON.stringify(cru.aumentoPendente));
  conferir('aumento: a data de aprovação original não muda (dias em aberto certos)', cru.aprovacao.em === emOriginal && e().diasAberta === 20, String(e().diasAberta));
  conferir('aumento: admitidos e candidatos continuam aparecendo (faltam 6 de 9, 2 em processo)', e().admitidos === 3 && e().faltam === 6 && e().emProcesso === 2 && N.textoSaldo(N.saldoVaga(e())) === 'faltam 6 de 9' && !!e().aumentoPendente);
  conferir('aumento: o pedido que vale na conta é o aprovado', N.saldoVagas(N.vagasVisiveis(adm)).pedidas === 9);
  conferir('aumento: conta como aguardando aprovação (Início e Vagas) sem sair das abertas', N.resumoRecrutamento(adm).aguardandoAprovacao === 1 && N.resumoRecrutamento(adm).vagasAbertas === 1 && N.indicadoresVagas(N.vagasVisiveis(adm)).aguardandoAprovacao === 1);
  conferir('aumento: a vaga continua podendo ser divulgada', (() => { N.marcarDivulgacao(v.id, 'whatsapp', true, gil); return !!N.vaga(v.id).divulgacao.whatsapp; })());
  conferir('aumento: tempo de contratação conta da 1ª aprovação', N.tempoContratacao([N.vaga(v.id)], [{ vaga_id: v.id, situacao: 'admitido', admitido_em: diasAtras(5) }]).admissao === 15);
  // mudar só a data (o formulário de prazo manda o pedido aprovado) não apaga o aumento que espera
  N.salvarVaga(ped(distAprov, { id: v.id, dataNecessidade: dia(40) }), gil);
  conferir('aumento: editar só a data mantém o aumento esperando', !!N.vaga(v.id).aumentoPendente && N.vaga(v.id).aumentoPendente.para === 11);
  // só o administrador decide
  conferir('aumento: gestor não aprova nem recusa', /administrador/.test(erroDe(() => N.aprovarAumento(v.id, gil))) && /administrador/.test(erroDe(() => N.recusarAumento(v.id, 'x', gil))) && !!N.vaga(v.id).aumentoPendente);
  conferir('aumento: recusar sem motivo dá erro', /motivo/i.test(erroDe(() => N.recusarAumento(v.id, '  ', adm))) && !!N.vaga(v.id).aumentoPendente);
  // quem pediu desiste: o formulário dele manda os números com refazerPedido
  N.salvarVaga(ped(distAprov, { id: v.id, refazerPedido: true }), gil);
  conferir('aumento: quem pediu pode desistir voltando ao número aprovado', !N.vaga(v.id).aumentoPendente && N.vaga(v.id).quantidade === 9 && N.vaga(v.id).status === 'divulgada');
  // pede de novo e o administrador aprova (pelo aprovarVaga, como no botão antigo)
  N.salvarVaga(ped(maior, { id: v.id }), gil);
  const ap = N.aprovarVaga(v.id, adm);
  const c2 = N.vaga(v.id);
  conferir('aumento aprovado: passa a valer 11 (Vacaria 6 móveis) e a data de aprovação não muda', c2.quantidade === 11 && c2.distritos.find(d => d.distritoId === DV.id).moveis === 6 && !c2.aumentoPendente && c2.aprovacao.em === emOriginal && c2.status === 'divulgada' && ap.faltam === 8, JSON.stringify({ q: c2.quantidade, f: ap.faltam }));
  conferir('aumento aprovado: fica no histórico da vaga', (c2.aumentos || []).length === 1 && c2.aumentos[0].decisao === 'aprovado' && c2.aumentos[0].de === 9 && c2.aumentos[0].para === 11);
  conferir('aumento aprovado: sem aumento esperando, aprovar de novo dá erro', /já está aprovada/.test(erroDe(() => N.aprovarVaga(v.id, adm))) && /não tem aumento/.test(erroDe(() => N.aprovarAumento(v.id, adm))));
  // novo aumento (distrito novo) e o administrador recusa
  const comLagoa = [...maior, { distritoId: DL.id, locais: 2, moveis: 0 }];
  N.salvarVaga(ped(comLagoa, { id: v.id }), gil);
  conferir('aumento com distrito novo: o distrito só entra depois de aprovado', !!N.vaga(v.id).aumentoPendente && N.vaga(v.id).aumentoPendente.para === 13 && !N.vaga(v.id).distritos.some(d => d.distritoId === DL.id));
  N.recusarVaga(v.id, 'Planalto já está coberto', adm);
  const c3 = N.vaga(v.id);
  conferir('aumento recusado: a vaga segue como estava, com o motivo guardado', !c3.aumentoPendente && c3.quantidade === 11 && c3.status === 'divulgada' && c3.aprovacao.situacao === 'aprovada' && c3.aumentos.length === 2 && c3.aumentos[1].decisao === 'recusado' && c3.aumentos[1].motivo === 'Planalto já está coberto');
  // administrador muda os números: vale na hora e o aumento que esperava deixa de valer
  N.salvarVaga(ped(comLagoa, { id: v.id }), gil);
  N.salvarVaga(ped([{ distritoId: DP.id, locais: 3, moveis: 2 }, { distritoId: DV.id, locais: 0, moveis: 5 }], { id: v.id }), adm);
  conferir('administrador edita os números: aplica direto e o aumento esperando sai', !N.vaga(v.id).aumentoPendente && N.vaga(v.id).quantidade === 10);
  // vaga marcada Preenchida que ganha aumento aprovado volta a ficar Aberta
  N.mudarStatusVaga(v.id, 'preenchida', adm);
  N.salvarVaga(ped(maior, { id: v.id, status: 'preenchida' }), gil);
  conferir('aumento em vaga Preenchida: continua Preenchida até aprovar', N.vaga(v.id).status === 'preenchida' && !!N.vaga(v.id).aumentoPendente);
  N.aprovarAumento(v.id, adm);
  conferir('aumento aprovado em vaga Preenchida: volta para Aberta', N.vaga(v.id).status === 'aberta' && N.vaga(v.id).quantidade === 11);
  // diminuir não precisa de aprovação
  N.salvarVaga(ped(distAprov, { id: v.id }), gil);
  conferir('diminuir a vaga não precisa de aprovação', N.vaga(v.id).quantidade === 9 && !N.vaga(v.id).aumentoPendente);
  // primeira aprovação guardada (item 5): o objeto de aprovação traz primeiraEm
  const v2 = N.salvarVaga(ped(distAprov, { titulo: 'Classificador' }), gil);
  const a2 = N.aprovarVaga(v2.id, adm);
  conferir('aprovar guarda a data da primeira aprovação', !!a2.aprovacao.primeiraEm && a2.aprovacao.primeiraEm === a2.aprovacao.em && N.aprovadaEm(N.vaga(v2.id)) === a2.aprovacao.primeiraEm);
}

// 11) perfis e permissões (auditoria dez/26: perfis 2, 3 e 5)
{
  const N = navegador().Store; N.init();
  const adm = N.usuarios()[0];
  const sul = N.salvarProjeto({ nome: 'Safra Sul 2027', uf: 'RS', ufs: ['RS'], ano: 2027 }, adm);
  const norte = N.salvarProjeto({ nome: 'Safra Norte 2027', uf: 'RS', ufs: ['RS'], ano: 2027 }, adm);
  N.salvarCidade({ nome: 'Passo Fundo', uf: 'RS', lat: -28.3, lng: -52.4, origem: 'manual' });
  const pf = N.resolverCidade('Passo Fundo', 'RS');
  const novoU = (login, perfil, projetos) => N.salvarUsuario({ nome: login[0].toUpperCase() + login.slice(1), login, senha: '1234', perfil, ativo: true, projetos }, adm);
  const ana = novoU('ana', 'analista', [sul.id]), bia = novoU('bia', 'analista', null), gil = novoU('gil', 'gestor', [sul.id]), leo = novoU('leo', 'leitor', null);
  // item 3: a marca "Acessa Candidatos" só vale para o gestor
  leo.rh = true; gil.rh = true;
  conferir('leitor com a marca rh ligada não acessa candidatos nem vê todos', !N.podeRh(leo) && !N.rhVeTudo(leo) && !N.equipeRh().some(u => u.login === 'leo'));
  conferir('gestor com a marca rh continua vendo os candidatos de todos', N.podeRh(gil) && N.rhVeTudo(gil) && N.equipeRh().some(u => u.login === 'gil'));
  conferir('RH (analista) acessa candidatos pelo perfil, só os dele', N.podeRh(ana) && !N.rhVeTudo(ana));
  // item 2: RH sem acesso ao projeto da vaga
  conferir('podeVerProjeto: projeto liberado, todos os projetos e administrador', N.podeVerProjeto(ana, sul.id) && !N.podeVerProjeto(ana, norte.id) && N.podeVerProjeto(bia, norte.id) && N.podeVerProjeto(adm, norte.id));
  const mot = N.salvarVaga({ titulo: 'Motorista', projetoId: norte.id, cidadeId: pf.id, tipo: 'LOCAL', quantidade: 2 }, adm);
  conferir('aprovar com RH sem acesso ao projeto dá erro claro e a vaga segue aguardando', /Ana não tem acesso ao projeto Safra Norte 2027/.test(erroDe(() => N.aprovarVaga(mot.id, adm, ['ana']))) && N.vaga(mot.id).status === 'aguardando');
  conferir('aprovar com RH que vê o projeto funciona', N.aprovarVaga(mot.id, adm, ['bia']).status === 'aberta');
  conferir('editar a vaga pondo RH sem acesso ao projeto dá erro', /não tem acesso/.test(erroDe(() => N.salvarVaga({ id: mot.id, titulo: 'Motorista', projetoId: norte.id, cidadeId: pf.id, tipo: 'LOCAL', quantidade: 2, recrutadores: ['bia', 'ana'] }, adm))) && N.responsaveisDe(N.vaga(mot.id)).join() === 'bia');
  ana.projetos = [sul.id, norte.id];
  N.salvarVaga({ id: mot.id, titulo: 'Motorista', projetoId: norte.id, cidadeId: pf.id, tipo: 'LOCAL', quantidade: 2, recrutadores: ['bia', 'ana'] }, adm);
  ana.projetos = [sul.id];   // tiraram o projeto depois: editar a vaga sem mexer nos RHs não trava
  conferir('quem já era responsável não trava a edição da vaga', !erroDe(() => N.salvarVaga({ id: mot.id, titulo: 'Motorista B', projetoId: norte.id, cidadeId: pf.id, tipo: 'LOCAL', quantidade: 2, recrutadores: ['bia', 'ana'] }, adm)) && N.vaga(mot.id).titulo === 'Motorista B');
  // item 5: RH com candidato em vaga de outro RH enxerga essa vaga (só para acompanhar)
  const arm = N.salvarVaga({ titulo: 'Auxiliar de armazém', projetoId: sul.id, cidadeId: pf.id, tipo: 'LOCAL', quantidade: 3, jaAprovada: true, recrutadores: ['bia'] }, adm);
  const op = N.salvarVaga({ titulo: 'Operador', projetoId: sul.id, cidadeId: pf.id, tipo: 'LOCAL', quantidade: 1, jaAprovada: true, recrutadores: ['ana'] }, adm);
  const daAna = o => N.vagasVisiveis(ana, o).map(v => v.titulo).sort().join(',');
  conferir('RH vê só as vagas dela', daAna() === 'Operador');
  conferir('RH com candidato na vaga de outro RH: com extras ela aparece', daAna({ extras: new Set([arm.id]) }) === 'Auxiliar de armazém,Operador' && N.vagasDoFiltro(ana, {}, { extras: new Set([arm.id]) }).length === 2 && N.vagasDoFiltro(ana, {}).length === 1);
  conferir('extras não abrem vaga de projeto que a RH não vê', !N.vagasVisiveis(ana, { extras: new Set([mot.id]) }).some(v => v.id === mot.id));
  conferir('extras não mudam nada para quem já vê todas', N.vagasVisiveis(gil).length === N.vagasVisiveis(gil, { extras: new Set([arm.id]) }).length && N.vagasVisiveis(gil).some(v => v.id === op.id));
}

console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTUDO OK');
process.exit(falhas ? 1 : 0);
