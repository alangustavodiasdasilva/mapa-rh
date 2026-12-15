// Contratações: quem foi admitido pelo RH em Candidatos (pessoa, cargo, onde trabalha, chegada).
// A contratação nasce da admissão; para mudar ou desfazer, é em Candidatos. O Mapa, o Início e os Relatórios contam estas
// e também as contratações antigas, importadas da planilha (sem candidato), que não aparecem aqui: a tela avisa quantas são.
Paginas.cadastro = {
  titulo: 'Contratações',
  filtrosUsados: ['regiao', 'tipo', 'uf'],
  render(el) {
    const projetos = App.projetosVisiveis();
    if (!projetos.length) {
      el.innerHTML = `<div class="card"><h2>Nenhum projeto disponível</h2><p>Crie um projeto (um estado, com ano opcional) antes de contratar.</p><button class="btn btn-primario" id="ir-projetos">Ir para Projetos</button></div>`;
      el.querySelector('#ir-projetos').addEventListener('click', () => App.ir('projetos'));
      return;
    }
    let projetoId = App.filtros.projetoId && projetos.some(p => p.id === App.filtros.projetoId) ? App.filtros.projetoId : projetos[0].id;
    let busca = '', pessoas = null, erro = '', limite = 100;
    let cargoF = '';               // filtro pelo cargo (a faixa "Por cargo")
    let ord = { k: 'adm', inv: false };   // ordem da lista: clicar no título da coluna (de novo inverte)
    let rapido = '', ondeF = '';   // filtro rápido (os totais do topo) e "onde trabalha"

    el.innerHTML = `
      <div class="card sem-padding">
        <div class="cad-barra">
          <label class="cad-proj">Projeto<select id="cad-projeto"></select></label>
          <label class="cad-proj nao-imprimir">Onde trabalha<select id="cad-onde"><option value="">Todos os lugares</option></select></label>
          <span class="espaco"></span>
          <input class="busca nao-imprimir" id="cad-busca" placeholder="Procurar por nome, CPF, cargo ou cidade…">
          <button class="btn nao-imprimir" id="ct-lote" hidden title="Uma pessoa por vez: recontrataria? Sim, Talvez ou Não">Avaliar em lote</button>
          <button class="btn nao-imprimir" id="ct-dp" title="Planilha de pré-cadastro de admissão (eSocial) de quem está na tela: o que o sistema tem já vem preenchido, o resto o DP completa. Sem dados bancários.">Planilha para o DP (eSocial)</button>
          <button class="btn nao-imprimir" id="btn-exportar">Exportar planilha</button>
        </div>
        <div class="ct-resumo" id="ct-resumo"></div>
        <div class="ct-cargos nao-imprimir" id="ct-cargos" hidden></div>
        <div id="ct-corpo"></div>
      </div>`;

    const q = s => el.querySelector(s);
    q('#cad-projeto').innerHTML = projetos.map(p => `<option value="${p.id}" ${p.id === projetoId ? 'selected' : ''}>${UI.esc(Store.rotuloProjeto(p))}${p.ativo ? '' : ' (inativo)'}</option>`).join('');
    q('#cad-projeto').addEventListener('change', e => {
      projetoId = e.target.value;
      App.filtros.projetoId = projetoId; try { localStorage.setItem('maparh:filtros', JSON.stringify(App.filtros)); } catch (er) { /* ok */ }
      App.atualizarFiltroProjetos(); App.atualizarFiltroDistrito(); App.atualizarFiltroUF();
      ondeF = ''; rapido = ''; cargoF = '';
      carregar();
    });
    q('#cad-onde').addEventListener('change', e => { ondeF = e.target.value; limite = 100; desenhar(); });
    q('#cad-busca').addEventListener('input', UI.debounce(e => { busca = e.target.value; limite = 100; desenhar(); }, 150));
    q('#btn-exportar').addEventListener('click', exportar);
    // avaliação de fim de safra e planilha do DP (funções em candidatos.js, que carrega antes)
    const Safra = window.RhSafra || null;
    const podeAvaliar = p => !!(Safra && Safra.podeAvaliar(p, App.usuario));
    const descFiltros = () => [rapido && RAPIDOS[rapido] ? RAPIDOS[rapido].rot : '', ondeF ? (ondeF === '(sem)' ? 'sem lugar definido' : 'em ' + ondeF) : '', cargoF ? 'cargo ' + cargoF : '', busca ? 'busca "' + busca + '"' : '',
      App.filtros.tipo ? (App.filtros.tipo === 'MOVEL' ? 'móvel' : 'local') : '', App.filtros.distritoId ? 'distrito ' + ((Store.distrito(App.filtros.distritoId) || {}).nome || '') : '', App.filtros.uf ? 'origem ' + App.filtros.uf : ''].filter(Boolean).join(', ');
    q('#ct-dp').addEventListener('click', () => { if (!Safra) return UI.toast('Recarregue a página para usar esta planilha.', 'aviso'); Safra.planilhaDP(filtradas(), projetoId, descFiltros()); });
    q('#ct-lote').addEventListener('click', () => { if (Safra) Safra.emLote(filtradas().filter(p => !p.avaliacao_recontrataria && podeAvaliar(p)), () => desenhar()); });

    const nomeCidade = id => { const c = id && Store.cidade(id); return c ? `${c.nome}/${c.uf}` : ''; };
    const nomeRh = p => { const u = p.analista_login && Store.usuarioPorLogin(p.analista_login); return u ? u.nome : (p.analista || ''); };
    const ondeTrabalha = p => { const d = p.distrito_id && Store.distrito(p.distrito_id); const c = nomeCidade(p.cidade_atuacao_id); return [d ? d.nome : '', c].filter(Boolean).join(' · '); };
    const dia = d => d ? RH.fmtDataBR(String(d).slice(0, 10)) : '';
    // chegada no campo (marcada em Candidatos): chegou / faltou / remarcou / aguardando
    const CHEGADA_ST = { aguardando: 'aguardando', chegou: 'chegou', faltou: 'faltou', remarcou: 'remarcou' };
    const seloChegada = p => {
      if (!p.chegada_data) return '';
      const st = p.chegada_status || 'aguardando';
      return st === 'chegou' ? '<span class="ct-cheg ct-cheg-ok" title="Chegou ao campo">chegou ✓</span>'
        : st === 'faltou' ? '<span class="ct-cheg ct-cheg-ruim" title="Não chegou ao campo">faltou</span>'
        : st === 'remarcou' ? '<span class="ct-cheg ct-cheg-meio" title="Chegada remarcada">remarcou</span>'
        : `<span class="ct-cheg ${p.chegada_data < RH.hoje() ? 'ct-cheg-meio' : ''}" title="${p.chegada_data < RH.hoje() ? 'A data passou e ninguém confirmou a chegada' : 'Aguardando a chegada'}">aguardando</span>`;
    };
    const podeCandidatos = Store.pode(App.usuario, 'candidatos');
    // quem admitiu: a anotação "Admitido…" do histórico (o banco grava quem fez); sem ela, o RH responsável
    const quemAdmitiu = p => { const a = (p.anotacoes || []).filter(x => /^Admitido/.test(x.texto || '')).pop(); return a ? { login: a.por, nome: a.nome || a.por || '' } : null; };

    async function carregar(suave) {
      const c = !suave && typeof Nuvem !== 'undefined' && Nuvem.rh && Nuvem.rh.emCache && Nuvem.rh.emCache(projetoId);
      if (c) { pessoas = c.filter(p => p.situacao === 'admitido'); erro = ''; desenhar(); suave = true; }
      if (!suave) { pessoas = null; erro = ''; desenhar(); }
      if (typeof Nuvem === 'undefined' || !Nuvem.ativa) { erro = 'As contratações vêm do banco central. Entre com seu usuário para ver.'; return desenhar(); }
      try { pessoas = (await Nuvem.rh.listar(projetoId)).filter(p => p.situacao === 'admitido'); }
      catch (e) { erro = e.message || 'Não foi possível carregar.'; }
      desenhar();
    }

    // onde trabalha, para o filtro: a cidade de atuação; sem ela, o distrito
    const chaveOnde = p => nomeCidade(p.cidade_atuacao_id) || ((p.distrito_id && Store.distrito(p.distrito_id)) || {}).nome || '(sem)';
    // filtros rápidos (os totais do topo): semana = segunda a domingo de hoje
    const semanaAtual = () => { const seg = RH.segundaDaSemana(RH.hoje()), d = new Date(seg + 'T12:00:00'); d.setDate(d.getDate() + 6); return [seg, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`]; };
    const RAPIDOS = {
      admsemana: { rot: 'admitidos esta semana', teste: (p, s, f) => { const a = String(p.admitido_em || '').slice(0, 10); return a >= s && a <= f; } },
      chegasemana: { rot: 'chegam esta semana', teste: (p, s, f) => !!p.chegada_data && p.chegada_data >= s && p.chegada_data <= f },
      semchegada: { rot: 'sem data de chegada', teste: p => !p.chegada_data, dica: 'Admitidos sem a data de chegada no campo: marque em Candidatos' },
      chegvenc: { rot: 'chegada sem confirmação', teste: p => !!p.chegada_data && p.chegada_data < RH.hoje() && (p.chegada_status || 'aguardando') === 'aguardando', dica: 'A data de chegada passou e ninguém marcou se chegou ou faltou', ruim: true },
      chegou: { rot: 'chegaram ao campo', teste: p => p.chegada_status === 'chegou' },
      faltou: { rot: 'faltaram na chegada', teste: p => p.chegada_status === 'faltou', ruim: true },
      semaval: { rot: 'sem avaliação de fim de safra', teste: p => !p.avaliacao_recontrataria, dica: 'Ainda sem a avaliação "recontrataria?" (Sim, Talvez ou Não), que forma o banco de talentos da próxima safra' }
    };
    const chaveCargo = p => (p.cargo || '').trim() || '(sem cargo)';
    // ordem da lista: cada coluna tem o seu sentido natural; o desempate é sempre o mais recente e o nome
    const txt = (a, b2) => String(a || '').localeCompare(String(b2 || ''), 'pt-BR');
    const ORDENS = {
      nome: (a, b2) => txt(a.pessoa.nome, b2.pessoa.nome),
      cargo: (a, b2) => txt(a.cargo, b2.cargo),
      onde: (a, b2) => txt(ondeTrabalha(a), ondeTrabalha(b2)),
      adm: (a, b2) => txt(b2.admitido_em, a.admitido_em),
      // chegada: a mais próxima primeiro; quem não tem data fica no fim (mesmo invertendo)
      cheg: (a, b2) => txt((a.chegada_data || '') + (a.chegada_hora || ''), (b2.chegada_data || '') + (b2.chegada_hora || ''))
    };
    const microCids = () => { const r = App.regiaoFiltrada(); return new Set(r && r.micro ? r.micro.cidadeIds || [] : []); };
    function filtradas(semRapido = false, semCargo = false) {
      const f = App.filtros, b = Store.normalizar(busca), [s, fim] = semanaAtual();
      return (pessoas || []).filter(p => {
        if (f.tipo && p.tipo !== f.tipo) return false;
        if (f.distritoId && p.distrito_id !== f.distritoId) return false;
        // microrregião: pela cidade onde trabalha (móvel: a base), igual ao Mapa
        if (f.microId && !microCids().has(p.cidade_atuacao_id || p.base_id)) return false;
        // UF: o estado da cidade de origem da pessoa, igual ao Início e ao Mapa
        if (f.uf && (Store.cidade(p.pessoa && p.pessoa.cidade_origem_id) || {}).uf !== f.uf) return false;
        if (ondeF && chaveOnde(p) !== ondeF) return false;
        if (!semCargo && cargoF && chaveCargo(p) !== cargoF) return false;
        if (!semRapido && rapido && RAPIDOS[rapido] && !RAPIDOS[rapido].teste(p, s, fim)) return false;
        if (!b) return true;
        const pe = p.pessoa || {};
        return Store.normalizar([pe.nome, pe.cpf, RH.soDigitos(pe.cpf), p.cargo, nomeCidade(pe.cidade_origem_id), ondeTrabalha(p), nomeRh(p)].join(' ')).includes(b);
      }).sort((a, b2) => (ord.k === 'cheg' ? (!a.chegada_data) - (!b2.chegada_data) : 0) || (ord.inv ? -1 : 1) * ORDENS[ord.k](a, b2)
        || txt(b2.admitido_em, a.admitido_em) || txt(a.pessoa.nome, b2.pessoa.nome));
    }

    function desenhar() {
      const corpo = q('#ct-corpo'), resumo = q('#ct-resumo');
      q('#ct-lote').hidden = true;
      const fxCargos = q('#ct-cargos'); fxCargos.hidden = true;
      if (erro) { resumo.innerHTML = ''; corpo.innerHTML = `<div class="vazio">${UI.esc(erro)} <button class="btn btn-pequeno" id="ct-tentar">Tentar de novo</button></div>`; q('#ct-tentar').addEventListener('click', carregar); return; }
      if (!pessoas) { resumo.innerHTML = ''; corpo.innerHTML = '<div class="vazio">Carregando…</div>'; return; }
      // "onde trabalha": só os lugares que têm gente neste projeto (com a contagem)
      const selO = q('#cad-onde'), contO = new Map();
      for (const p of pessoas) { const k = chaveOnde(p); contO.set(k, (contO.get(k) || 0) + 1); }
      if (ondeF && !contO.has(ondeF)) ondeF = '';
      selO.innerHTML = `<option value="">Todos os lugares</option>` + [...contO.entries()].sort((a, b) => (a[0] === '(sem)') - (b[0] === '(sem)') || a[0].localeCompare(b[0], 'pt-BR'))
        .map(([k, n]) => `<option value="${UI.esc(k)}" ${k === ondeF ? 'selected' : ''}>${k === '(sem)' ? 'Sem lugar definido' : UI.esc(k)} (${n})</option>`).join('');
      // totais do topo = filtros rápidos (contam o que sobra da busca, do "onde trabalha" e dos filtros do topo)
      const lBase = filtradas(true), [s, fimS] = semanaAtual(), local = lBase.filter(p => p.tipo !== 'MOVEL').length;
      const n = k => lBase.filter(p => RAPIDOS[k].teste(p, s, fimS)).length;
      const botao = (k, num, rot, extra = '', titulo = '') => `<button type="button" class="ct-rapido ${rapido === k ? 'ativo' : ''} ${extra}" data-rapido="${k}" ${titulo ? `title="${UI.esc(titulo)}"` : ''} aria-pressed="${rapido === k}"><b>${UI.fmtNum(num)}</b>${rot}</button>`;
      // contratações antigas (planilha, sem candidato) deste projeto e filtro: contam no Início, Mapa e Relatórios, mas não aparecem aqui
      const antigas = Store.registrosFiltrados({ projetoId, usuario: App.usuario, tipo: App.filtros.tipo, uf: App.filtros.uf, distritoId: App.filtros.distritoId, microId: App.filtros.microId })
        .filter(r => !r.preadmissaoId && !String(r.id || '').startsWith('adm-')).length;
      const avisoProj = !App.filtros.projetoId && projetos.length > 1 ? `Mostrando só o projeto ${UI.esc((Store.projeto(projetoId) || {}).nome || '')}. ` : '';
      const avisoAnt = antigas ? `+ ${UI.fmtNum(antigas)} ${antigas === 1 ? 'contratação antiga' : 'contratações antigas'} da planilha, que ${antigas === 1 ? 'aparece' : 'aparecem'} só no Início, no Mapa e nos Relatórios.` : '';
      resumo.innerHTML = (avisoProj || avisoAnt ? `<div class="muted small" style="flex-basis:100%;grid-column:1/-1">${avisoProj}${avisoAnt}</div>` : '') + (pessoas.length ? botao('', lBase.length, `${lBase.length === 1 ? 'pessoa contratada' : 'pessoas contratadas'} <small>${UI.fmtNum(local)} local · ${UI.fmtNum(lBase.length - local)} móvel</small>`, 'ct-rapido-todos', 'Mostrar todos')
        + Object.entries(RAPIDOS).map(([k, r]) => { const x = n(k); return botao(k, x, r.rot, x && r.ruim ? 'ct-rapido-ruim' : (x ? '' : 'ct-rapido-zero'), r.dica || ''); }).join('') : '');
      // faixa "Por cargo": quantos de cada cargo (no que sobra dos outros filtros); clicar filtra, clicar de novo solta
      const contC = new Map();
      for (const p of filtradas(false, true)) { const k = chaveCargo(p); contC.set(k, (contC.get(k) || 0) + 1); }
      if (cargoF && !contC.has(cargoF)) cargoF = '';
      const cargos = [...contC.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
      if (cargos.length > 1 || cargoF) {
        const MAXC = 8, vis0 = cargos.slice(0, MAXC), resto = cargos.slice(MAXC);
        if (cargoF && !vis0.some(c => c[0] === cargoF)) vis0.push(cargos.find(c => c[0] === cargoF));
        fxCargos.hidden = false;
        fxCargos.innerHTML = `<span class="ct-cargos-rot">Por cargo</span>` + vis0.map(([k, x]) => `<button type="button" class="ct-cargo ${cargoF === k ? 'ativo' : ''}" data-cargo="${UI.esc(k)}" aria-pressed="${cargoF === k}" title="${cargoF === k ? 'Mostrar todos os cargos' : 'Mostrar só este cargo'}">${k === '(sem cargo)' ? 'Sem cargo' : UI.esc(k)} <b>${UI.fmtNum(x)}</b></button>`).join('')
          + (resto.length ? `<span class="muted small" title="${UI.esc(resto.map(c => c[0] + ' ' + c[1]).join(' · '))}">+ ${resto.length} ${resto.length === 1 ? 'cargo' : 'cargos'}</span>` : '');
      }
      const l = filtradas();
      if (!pessoas.length) {
        corpo.innerHTML = `<div class="vazio ct-vazio"><b>Ninguém contratado neste projeto ainda.</b><br>Quando o RH admite um candidato em ${podeCandidatos ? '<a href="#/candidatos">Candidatos</a>' : 'Candidatos'}, a pessoa aparece aqui, no Mapa e nos Relatórios.</div>`;
        return;
      }
      if (!l.length) {
        const motivos = [rapido && `em "${RAPIDOS[rapido].rot}"`, cargoF && `no cargo ${UI.esc(cargoF)}`, ondeF && (ondeF === '(sem)' ? 'sem lugar definido' : `trabalhando em ${UI.esc(ondeF)}`), busca && 'com essa busca', (App.filtros.tipo || App.filtros.distritoId || App.filtros.uf) && 'com os filtros do topo'].filter(Boolean);
        corpo.innerHTML = `<div class="vazio">Ninguém ${motivos.join(' ') || 'com esse filtro'}. ${rapido || ondeF || cargoF ? '<button class="btn btn-pequeno" data-limpar-ct>Ver todos</button>' : ''}</div>`; return;
      }
      const vis = l.slice(0, limite);
      // avaliar em lote: quem está na tela, sem avaliação, que este usuário pode avaliar
      const nLote = l.filter(p => !p.avaliacao_recontrataria && podeAvaliar(p)).length, bl = q('#ct-lote');
      bl.hidden = !nLote; bl.textContent = `Avaliar em lote (${nLote})`;
      const celAval = p => podeAvaliar(p)
        ? (p.avaliacao_recontrataria ? `<button type="button" class="rhs-selo-b" data-avaliar="${p.id}" title="Mudar a avaliação">${Safra.selo(p, true)}</button>` : `<button type="button" class="btn btn-pequeno" data-avaliar="${p.id}" title="Recontrataria na próxima safra?">Avaliar</button>`)
        : (Safra && Safra.selo(p, true)) || '<span class="muted">—</span>';
      corpo.innerHTML = `<div class="ct-lista ct-lista-aval">
        <div class="ct-linha ct-cab">${[['nome', 'Pessoa', 'nome'], ['cargo', 'Cargo', 'cargo'], ['onde', 'De onde vem → onde trabalha', 'lugar onde trabalha'], ['adm', 'Admitido em', 'data da admissão'], ['cheg', 'Chegada', 'data de chegada']]
          .map(([k, r, d]) => `<button type="button" class="ct-ord ${ord.k === k ? 'ativo' : ''}" data-ord="${k}" title="Ordenar por ${d}${ord.k === k ? ' (clique para inverter)' : ''}">${r}${ord.k === k ? `<i>${(k === 'adm') !== ord.inv ? '▾' : '▴'}</i>` : ''}</button>`).join('')}<span>Admitido por</span><span title="Recontrataria na próxima safra?">Fim de safra</span><span></span></div>
        ${vis.map(p => {
          const pe = p.pessoa || {}, origem = nomeCidade(pe.cidade_origem_id), onde = ondeTrabalha(p);
          return `<div class="ct-linha ${podeCandidatos ? 'ct-linha-clic' : ''}" data-id="${p.id}" ${podeCandidatos ? `title="Clique para abrir a ficha de ${UI.esc((pe.nome || '').split(' ')[0])}"` : ''}>
            <span class="ct-pessoa ct-com-foto">${pe.foto ? `<img class="ct-foto" src="${UI.esc(pe.foto)}" alt="">` : `<span class="ct-foto ct-foto-ini">${UI.avatar({ nome: pe.nome || '?' }, 40)}</span>`}<span class="ct-pessoa-txt"><b>${UI.esc(pe.nome)}</b><small>${pe.cpf ? RH.fmtCPF(pe.cpf) : 'sem CPF'}${pe.telefone ? ' · ' + UI.esc(pe.telefone) : ''}</small></span></span>
            <span data-rot="Cargo">${UI.esc(p.cargo || '—')}</span>
            <span data-rot="Onde">${UI.badgeTipo(p.tipo || 'LOCAL')} ${origem ? UI.esc(origem) : '<span class="muted">origem?</span>'} <span class="muted">→</span> ${onde ? UI.esc(onde) : '<span class="muted">—</span>'}${p.distancia_km != null && +p.distancia_km > 0 ? ` <span class="muted small">(${UI.fmtKm(+p.distancia_km)})</span>` : ''}</span>
            <span data-rot="Admitido em">${dia(p.admitido_em) || '—'}</span>
            <span data-rot="Chegada">${p.chegada_data ? dia(p.chegada_data) + (p.chegada_hora ? ` <span class="muted">${String(p.chegada_hora).slice(0, 5)}</span>` : '') + ' ' + seloChegada(p) : '<span class="muted">—</span>'}</span>
            <span data-rot="Admitido por" class="ct-quem">${(() => { const q2 = quemAdmitiu(p); const nome = q2 ? q2.nome : nomeRh(p); const u = q2 && q2.login ? Store.usuarioPorLogin(q2.login) : null;
              return nome ? `${UI.avatar(u || { nome }, 22)}<span title="${UI.esc(q2 ? 'Admitido por ' + nome : 'RH responsável (admissão anterior ao histórico)')}">${UI.esc(String(nome).split(' ')[0])}</span>` : '—'; })()}</span>
            <span data-rot="Fim de safra" class="ct-aval">${celAval(p)}</span>
            <span class="ct-acao nao-imprimir">${podeCandidatos ? `<button class="btn-link" data-abrir="${p.id}" title="Abre a ficha da pessoa (para ver, mudar ou desfazer a admissão)">Abrir ficha</button>` : ''}</span>
          </div>`;
        }).join('')}
      </div>
      ${l.length > limite ? `<div class="vazio"><button class="btn" id="ct-mais">Mostrar mais ${Math.min(100, l.length - limite)}</button></div>` : ''}`;
      const mais = q('#ct-mais'); if (mais) mais.addEventListener('click', () => { limite += 100; desenhar(); });
    }
    q('#ct-resumo').addEventListener('click', e => {
      const b = e.target.closest('[data-rapido]'); if (!b) return;
      rapido = rapido === b.dataset.rapido ? '' : b.dataset.rapido; limite = 100; desenhar();
    });
    q('#ct-cargos').addEventListener('click', e => {
      const b = e.target.closest('[data-cargo]'); if (!b) return;
      cargoF = cargoF === b.dataset.cargo ? '' : b.dataset.cargo; limite = 100; desenhar();
    });
    q('#ct-corpo').addEventListener('click', e => {
      if (e.target.closest('[data-limpar-ct]')) { rapido = ''; ondeF = ''; cargoF = ''; limite = 100; desenhar(); return; }
      const o = e.target.closest('[data-ord]');
      if (o) { ord = { k: o.dataset.ord, inv: ord.k === o.dataset.ord ? !ord.inv : false }; limite = 100; desenhar(); const n2 = q(`[data-ord="${ord.k}"]`); if (n2) n2.focus(); return; }
      const av = e.target.closest('[data-avaliar]');
      if (av) { const p = (pessoas || []).find(x => x.id === av.dataset.avaliar); if (p && Safra) Safra.janela(p, () => desenhar()); return; }
      // "Abrir" ou qualquer parte livre da linha: abre a ficha da pessoa em Candidatos
      const b = e.target.closest('[data-abrir]') || (!e.target.closest('a, button, input, select') && e.target.closest('.ct-linha[data-id]'));
      if (!b) return;
      const sel = window.getSelection && window.getSelection(); if (!b.dataset.abrir && sel && String(sel).trim()) return;
      const p = (pessoas || []).find(x => x.id === (b.dataset.abrir || b.dataset.id)); if (!p) return;
      if (!podeCandidatos) { UI.toast('A ficha fica em Candidatos, que o seu acesso não abre. Peça ao gestor.', 'aviso'); return; }
      try { sessionStorage.setItem('maparh:cand-seg', 'admitido'); sessionStorage.setItem('maparh:cand-busca', (p.pessoa || {}).nome || ''); sessionStorage.setItem('maparh:cand-abrir', p.id); localStorage.setItem('maparh:cand-projeto', projetoId); } catch (er) { /* ok */ }
      App.ir('candidatos');
    });

    async function exportar() {
      const l = filtradas(); if (!l.length) { UI.toast('Nada para exportar.', 'aviso'); return; }
      // LGPD: CPF sai mascarado, a não ser que peça o completo; a exportação fica registrada na auditoria
      // três saídas: cancelar (ou fechar a janela) não baixa nada nem registra; mascarado; completo
      const escolha = await new Promise(resolve => {
        let r = null;
        UI.modal({ titulo: 'Exportar contratações', largura: '480px', fecharAoClicarFora: true, aoFechar: () => resolve(r),
          corpo: `<p style="margin-top:0">A planilha leva dados pessoais de <b>${l.length === 1 ? '1 pessoa' : l.length + ' pessoas'}</b>${rapido || ondeF || cargoF ? ` (só ${[rapido && RAPIDOS[rapido].rot, cargoF && 'cargo ' + UI.esc(cargoF), ondeF && (ondeF === '(sem)' ? 'sem lugar definido' : 'em ' + UI.esc(ondeF))].filter(Boolean).join(', ')})` : ''}. Como sai o CPF?</p>
            <p class="muted small" style="margin-bottom:0">Mascarado mostra só parte do número (ex.: ***.982.247-**). A exportação fica registrada na auditoria.</p>`,
          botoes: [{ texto: 'Cancelar' }, { texto: 'CPF mascarado', classe: 'btn-secundario', acao: () => { r = 'mascarado'; } }, { texto: 'CPF completo', classe: 'btn-primario', acao: () => { r = 'completo'; } }] });
      });
      if (!escolha) return;
      const completo = escolha === 'completo';
      const cpfDe = c => !c ? '' : completo ? RH.fmtCPF(c) : '***.' + RH.fmtCPF(c).slice(4, 11) + '-**';
      const p = Store.projeto(projetoId);
      const linhas = [['NOME', 'CPF', 'TELEFONE', 'CARGO', 'MOVEL/LOCAL', 'CIDADE DE ORIGEM', 'DISTRITO', 'CIDADE DE ATUAÇÃO', 'DISTANCIA KM', 'ADMITIDO EM', 'CHEGADA', 'HORA CHEGADA', 'CHEGOU NO CAMPO', 'RH', 'ADMITIDO POR', 'RECONTRATARIA', 'NOTA (1-5)', 'OBS. DA AVALIAÇÃO']];
      const RECON = { sim: 'SIM', talvez: 'TALVEZ', nao: 'NÃO' };
      l.forEach(x => { const pe = x.pessoa || {}, d = x.distrito_id && Store.distrito(x.distrito_id);
        linhas.push([pe.nome, cpfDe(pe.cpf), pe.telefone || '', x.cargo || '', x.tipo === 'MOVEL' ? 'MÓVEL' : 'LOCAL', nomeCidade(pe.cidade_origem_id), d ? d.nome : '', nomeCidade(x.cidade_atuacao_id),
          x.distancia_km == null ? '' : Math.round(+x.distancia_km), dia(x.admitido_em), dia(x.chegada_data), x.chegada_hora ? String(x.chegada_hora).slice(0, 5) : '', x.chegada_data ? (CHEGADA_ST[x.chegada_status] || CHEGADA_ST.aguardando).toUpperCase() : '', nomeRh(x), (quemAdmitiu(x) || {}).nome || '',
          RECON[x.avaliacao_recontrataria] || '', x.avaliacao_nota || '', x.avaliacao_obs || '']); });
      // planilha do Excel (título, filtro e filtro no cabeçalho); sem a biblioteca (sem internet), cai para o CSV
      const nomeArq = `contratacoes-${Store.normalizar(p.nome).replace(/ /g, '-')}`;
      if (typeof XLSX === 'undefined') UI.baixarCSV(nomeArq + '.csv', linhas);
      else {
        const filtro = descFiltros(), topo = [[`Safra RH — Contratações · ${p.nome}`], [`${l.length === 1 ? '1 pessoa' : l.length + ' pessoas'}${filtro ? ' · ' + filtro : ''} · gerado em ${UI.fmtDataHora(new Date().toISOString())}`], []];
        const ws = XLSX.utils.aoa_to_sheet(topo.concat(linhas)), cab = linhas[0];
        ws['!cols'] = cab.map((c, i) => { let m = String(c).length; for (const r of linhas) { const t = String(r[i] == null ? '' : r[i]).length; if (t > m) m = t; } return { wch: Math.min(44, m + 2) }; });
        ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: topo.length, c: 0 }, e: { r: topo.length + linhas.length - 1, c: cab.length - 1 } }) };
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Contratações');
        XLSX.writeFile(wb, `${nomeArq}-${RH.hoje()}.xlsx`);
      }
      Store.auditar('contratacoes.exportar', `Exportou ${l.length} contratação(ões) de ${p.nome}${completo ? ' (CPF completo)' : ' (CPF mascarado)'}`, App.usuario);
    }

    carregar();
    // info: { ids } = candidatos que mudaram (troca só esses); { semCandidatos } = mudou vaga/cadastro (só redesenha)
    App.aoAtualizar(async info => {
      if (!document.body.contains(q('#ct-corpo'))) return;
      info = info || {};
      if (info.semCandidatos) { if (pessoas) desenhar(); return; }
      if (info.ids && info.ids.length && pessoas && typeof Nuvem !== 'undefined' && Nuvem.rh && Nuvem.rh.atualizarIds) {
        try { const pid = projetoId, l = await Nuvem.rh.atualizarIds(pid, info.ids); if (pid !== projetoId || !document.body.contains(q('#ct-corpo'))) return; pessoas = l.filter(p => p.situacao === 'admitido'); erro = ''; desenhar(); return; }
        catch (e) { /* cai para a lista inteira */ }
      }
      carregar(true);
    });
  }
};
