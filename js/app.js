// Estrutura da aplicação: login, menu lateral, filtros globais e navegação entre páginas.
// (Paginas é definido em ui.js, carregado antes das páginas)

const ICONES = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  mapa: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  cadastro: '<path d="M3 5h18v14H3z"/><path d="M3 10h18M3 15h18M9 5v14"/>',
  projetos: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  cidades: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  distritos: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/><circle cx="6.5" cy="6.5" r="1.5" fill="currentColor"/><circle cx="17.5" cy="6.5" r="1.5" fill="currentColor"/><circle cx="6.5" cy="17.5" r="1.5" fill="currentColor"/>',
  pdrs: '<path d="M7 21h10V9l-5-5-5 5v12z"/><path d="M7 9h10"/><path d="M12 4v17"/>',
  relatorios: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  usuarios: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  auditoria: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  backup: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  vagas: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20"/>',
  cargos: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13l2 2 4-4"/>',
  preadmissao: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6"/>',
  candidatos: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/><path d="m16 11 2 2 4-4"/>'
};
// logo do Safra RH: alfinete de mapa com um broto dentro (onde está a gente da safra), no verde-limão do sistema
function logo(tam = 28) { return `<svg class="logo-safra" width="${tam}" height="${tam}" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#b9ec4f"/><path fill="#121608" d="M16 27.6c-.5 0-8.2-7.3-8.2-13.9a8.2 8.2 0 0 1 16.4 0c0 6.600-7.700 13.900-8.200 13.900z"/><g fill="#b9ec4f"><rect x="15.35" y="12.4" width="1.3" height="6.6" rx=".65"/><path d="M16 15.700c-3 0-4.800-1.800-4.800-4.700 3 0 4.800 1.800 4.800 4.700z"/><path d="M16 13.600c0-2.900 1.800-4.700 4.800-4.700 0 2.900-1.800 4.700-4.800 4.700z"/></g></svg>`; }
function icone(nome, tam = 18) {
  return `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ''}</svg>`;
}

const App = {
  usuario: null,
  filtros: { projetoId: '', distritoId: '', microId: '', tipo: '', uf: '' },
  paginaAtual: null,
  destruirAtual: null,
  // O menu segue a ordem do trabalho do RH: abrir a vaga → selecionar → contratar → acompanhar
  GRUPOS: [{ id: 'inicio', rotulo: '' }, { id: 'recrutamento', rotulo: 'Recrutamento' }, { id: 'acompanhamento', rotulo: 'Resultados' }, { id: 'cadastros', rotulo: 'Cadastros' }, { id: 'sistema', rotulo: 'Sistema' }],
  MENU: [
    { id: 'dashboard', rotulo: 'Início', grupo: 'inicio' },
    { id: 'vagas', rotulo: 'Vagas', grupo: 'recrutamento' },
    { id: 'candidatos', rotulo: 'Candidatos', grupo: 'recrutamento' },
    { id: 'cadastro', rotulo: 'Contratações', grupo: 'acompanhamento' },
    { id: 'mapa', rotulo: 'Mapa', grupo: 'acompanhamento' },
    { id: 'relatorios', rotulo: 'Relatórios', grupo: 'acompanhamento' },
    { id: 'projetos', rotulo: 'Projetos (estado/ano)', grupo: 'cadastros' },
    { id: 'distritos', rotulo: 'Distritos e micros', grupo: 'cadastros' },
    { id: 'cidades', rotulo: 'Cidades', grupo: 'cadastros' },
    { id: 'pdrs', rotulo: 'Unidades (PDR)', grupo: 'cadastros' },
    { id: 'cargos', rotulo: 'Cargos e documentos', grupo: 'cadastros' },
    { id: 'usuarios', rotulo: 'Usuários e acesso', grupo: 'sistema' },
    { id: 'auditoria', rotulo: 'Auditoria', grupo: 'sistema' },
    { id: 'backup', rotulo: 'Backup', grupo: 'sistema' }
  ],

  init() {
    Store.init();
    if (typeof Malha !== 'undefined') Malha.limparCacheAntigo();
    try { Object.assign(this.filtros, JSON.parse(localStorage.getItem('maparh:filtros') || '{}')); } catch (e) { /* ignora */ }
    if (this.nuvem()) return this.iniciarComNuvem();
    this.usuario = Store.usuarioAtual();
    if (!this.usuario) return this.renderLogin();
    this.entrarNoApp();
  },
  nuvem() { return typeof Nuvem !== 'undefined' && Nuvem.ativa; },
  // projeto do "Seu dia" (e da busca antecipada dos candidatos): o do filtro do topo; sem filtro, o da primeira vaga
  // em andamento que o usuário enxerga (para o RH, a vaga dele); sem vaga, o primeiro projeto ativo
  projetoDoDia() {
    if (this.filtros.projetoId) return this.filtros.projetoId;
    try {
      const ativos = new Set(this.projetosVisiveis().filter(p => p.ativo !== false).map(p => p.id));
      const v = Store.vagasVisiveis(this.usuario).find(x => x.aprovada && ['aberta', 'divulgada', 'selecao'].includes(x.status) && ativos.has(x.projetoId));
      if (v) return v.projetoId;
    } catch (e) { /* segue na regra antiga */ }
    return ((this.projetosVisiveis().filter(p => p.ativo !== false)[0] || {}).id) || '';
  },
  entrarNoApp() {
    this.renderShell();
    window.onhashchange = () => this.rotear();
    // já busca os candidatos do projeto por trás: Candidatos, Contratações e Início abrem sem "Carregando…"
    try { const pid = this.projetoDoDia(); if (pid && this.nuvem && this.nuvem() && Nuvem.rh && !Nuvem.rh.emCache(pid) && !/candidatos/.test(location.hash)) Nuvem.rh.listar(pid).catch(() => {}); } catch (e) { /* segue */ }
    this.rotear();
    this.prepararBases();
  },
  // Banco central: retoma a sessão guardada (ou pede login) e passa a receber o que os outros alteram
  async iniciarComNuvem() {
    Nuvem.aoReceber((n, mudadas) => this.aoReceberDaNuvem(false, { colecoes: mudadas }));
    if (Nuvem.aoMudarRh) Nuvem.aoMudarRh(info => this.aoReceberDaNuvem(true, info));
    if (Nuvem.aoMudarPresenca) Nuvem.aoMudarPresenca(() => document.dispatchEvent(new CustomEvent('maparh:presenca')));
    try { this.usuario = await Nuvem.iniciar(); }
    catch (e) { console.warn(e); this.usuario = null; this._erroLogin = e.message || String(e); }
    if (!this.usuario) return this.renderLogin();
    this.entrarNoApp();
  },
  // Chegaram dados de outro computador: atualiza a tela sem atrapalhar quem está digitando ou olhando o mapa
  // soCandidatos: o aviso veio da tabela de candidatos (as telas que não usam candidatos não precisam mudar)
  aoReceberDaNuvem(soCandidatos = false, info) {
    if (!this.usuario) return;
    const atual = Store.usuarioAtual();
    if (!atual) return this.sair();
    this.usuario = atual;
    if (soCandidatos && !['candidatos', 'cadastro', 'dashboard', 'vagas'].includes(this.paginaAtual)) return;
    clearTimeout(this._timerNuvem);
    const tentar = () => {
      // tela com função própria de atualizar: troca só os dados, mesmo com janela aberta (a janela não é mexida)
      if (this.atualizarAtual) { try { this.atualizarAtual(soCandidatos ? (info || {}) : { colecoes: info && info.colecoes, semCandidatos: true }); } catch (e) { console.warn(e); } this.atualizarFiltroProjetos(); this.atualizarFiltroDistrito(); return; }
      const ocupado = document.querySelector('.modal-overlay') || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
      if (ocupado) { this._timerNuvem = setTimeout(tentar, 2000); return; }
      if (this.paginaAtual === 'mapa') { this.atualizarFiltroProjetos(); this.atualizarFiltroDistrito(); return; }
      this.recarregar();
    };
    tentar();
  },
  // presença: o que estou olhando agora (cidade:<id>, candidato:<id>, ou a tela)
  olhar(v) { if (typeof Nuvem !== 'undefined' && Nuvem.onde) Nuvem.onde(v); },
  // fotos de quem (fora eu) está olhando aquilo, com o nome
  olhandoHtml(v, tam = 22, comigo = false) {
    let l = typeof Nuvem !== 'undefined' && Nuvem.olhando ? Nuvem.olhando(v) : [];
    if (comigo && this.usuario && l.length) l = [{ login: this.usuario.login, nome: this.usuario.nome, eu: true }, ...l];   // "Você e …" só quando tem mais alguém
    if (!l.length) return '';
    const nomes = l.map(x => x.eu ? 'Você' : String(x.nome || x.login).split(' ')[0]);
    const txt = nomes.length === 1 ? (l[0].eu ? 'Você está olhando' : `${nomes[0]} está olhando`) : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]} estão olhando`;
    return `<span class="olhando" title="${UI.esc(l.map(x => x.nome || x.login).join(', '))}">${l.map(x => `<span class="olhando-foto">${UI.avatar(Store.usuarioPorLogin(x.login) || { nome: x.nome || x.login }, tam)}</span>`).join('')}<span class="olhando-txt">${UI.esc(txt)}</span></span>`;
  },
  // a tela aberta registra como se atualiza sem ser apagada (some ao trocar de tela)
  aoAtualizar(fn) { this.atualizarAtual = fn; },
  // ---------- busca de agências em segundo plano (continua mesmo trocando de tela) ----------
  loteSine: null,
  buscarSineLote(cidades) {
    if (this.loteSine && this.loteSine.ativo) return this.loteSine;
    const lote = { ativo: true, total: cidades.length, feitas: 0, achadas: 0, atual: '', erros: 0 };
    this.loteSine = lote;
    const semChave = !(Store.config().googleKey || '').trim();
    (async () => {
      for (const ci of cidades) {
        if (!lote.ativo) break;
        lote.atual = `${ci.nome}/${ci.uf}`; this.atualizarStatusLote();
        try { const r = await Geo.buscarSineOnline(ci); lote.achadas += r.agencias.length; } catch (e) { lote.erros++; console.warn(e); }
        lote.feitas++; this.atualizarStatusLote();
        if (semChave) await new Promise(res => setTimeout(res, 1200)); // limite de uso do OpenStreetMap
      }
      lote.ativo = false; lote.atual = ''; this.atualizarStatusLote();
      UI.toast(`Busca de agências concluída: ${lote.achadas} encontrada(s) em ${lote.feitas} cidade(s).`, 'sucesso', 6000);
    })();
    return lote;
  },
  textoStatusLote() {
    const l = this.loteSine; if (!l) return '';
    return l.ativo ? `Buscando agências na internet: ${l.feitas} de ${l.total} cidade(s), ${l.achadas} achada(s)${l.atual ? ' — agora ' + l.atual : ''}…`
      : `Última busca: ${l.achadas} agência(s) em ${l.feitas} cidade(s).`;
  },
  atualizarStatusLote() {
    const el = document.getElementById('sine-lote-status'); if (el) el.textContent = this.textoStatusLote();
    const b = document.getElementById('lote-topo');
    if (this.loteSine && this.loteSine.ativo) {
      if (!b) { const d = document.createElement('div'); d.id = 'lote-topo'; d.className = 'lote-topo'; document.body.appendChild(d); }
      document.getElementById('lote-topo').textContent = this.textoStatusLote();
    } else if (b) b.remove();
  },
  // Estados em uso sem base oficial: caça as agências na internet sozinho (uma vez por mês), em segundo plano
  cacaSineEstados: null,
  async cacarSineEstados(forcar = false) {
    if (this.cacaSineEstados) return this.cacaSineEstados;
    const ufs = Store.ufsSemBaseSine().filter(u => forcar || !Store.buscaEstadoRecente(u));
    if (!ufs.length || !navigator.onLine) return null;
    this.cacaSineEstados = (async () => {
      for (const uf of ufs) {
        this.loteSine = { ativo: true, total: 1, feitas: 0, achadas: 0, atual: `estado ${uf} inteiro`, erros: 0 }; this.atualizarStatusLote();
        try {
          const r = await Geo.buscarSineEstado(uf);
          this.loteSine.achadas = r.achou; this.loteSine.feitas = 1;
          UI.toast(r.achou ? `${Store.UFS[uf] || uf}: ${r.achou} agência(s) do SINE encontrada(s) na internet e salva(s).` : `${Store.UFS[uf] || uf}: ${r.aviso}`, r.achou ? 'sucesso' : 'aviso', 7000);
        } catch (e) { console.warn(e); }
        this.loteSine.ativo = false; this.atualizarStatusLote();
        if (this.paginaAtual === 'cidades') this.rotear(true);
      }
      this.cacaSineEstados = null;
    })();
    return this.cacaSineEstados;
  },
  // Confere se há versão nova publicada (a página pode ficar presa no cache do navegador)
  async verificarVersao() {
    try {
      const r = await fetch('index.html?nocache=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const m = (await r.text()).match(/js\/app\.js\?v=(\d+)/);
      const nova = m ? m[1] : null, atual = this.versao();
      if (nova && atual && nova !== atual && parseInt(nova, 10) > parseInt(atual, 10)) {
        const b = document.getElementById('banner');
        if (b) { b.innerHTML = `<div class="banner banner-aviso"><b>Nova versão disponível (${UI.esc(nova)}; esta é a ${UI.esc(atual)}).</b> <a href="#" id="banner-atualizar">Atualizar agora</a>.</div>`;
          b.querySelector('#banner-atualizar').addEventListener('click', e => { e.preventDefault(); location.reload(); }); }
        this._versaoNova = nova;
      }
    } catch (e) { /* sem internet */ }
  },
  // Tudo que o sistema consegue buscar sozinho: bases do SINE dos estados em uso e a lista completa de municípios do IBGE
  prepararBases() {
    this.verificarVersao();
    Store.carregarBasesSineEmUso().then(() => this.cacarSineEstados());
    if (!Store.temIBGE() && typeof Geo !== 'undefined' && navigator.onLine && !this._baixandoIBGE) {
      this._baixandoIBGE = true;
      Geo.importarIBGE(() => {}).then(n => { UI.toast(`Lista de municípios do IBGE carregada (${UI.fmtNum(n)} cidades).`, 'sucesso'); this.atualizarBanner(); if (['cidades', 'dashboard'].includes(this.paginaAtual)) this.rotear(true); })
        .catch(e => console.warn('IBGE indisponível agora', e)).finally(() => { this._baixandoIBGE = false; });
    }
  },

  // ---------- login ----------
  renderLogin() {
    if (this.nuvem()) return this.renderLoginNuvem();
    document.getElementById('app').innerHTML = `
      <div class="login-wrap">
        <form class="login card" id="form-login" autocomplete="off">
          <div class="marca-login">${logo(34)}<span>Safra RH</span></div>
          <p class="muted">Controle de contratações por cidade de origem</p>
          <label>Usuário<input id="login-usuario" autocomplete="username" required></label>
          <label>Senha<input type="password" id="login-senha" autocomplete="current-password" required></label>
          <button class="btn btn-primario btn-bloco" type="submit">Entrar</button>
          <p class="erro" id="login-erro" hidden></p>
          <p class="muted small">Primeiro acesso: usuário <b>admin</b> e senha <b>admin</b>. Altere a senha depois de entrar.</p>
        </form>
      </div>`;
    document.getElementById('form-login').addEventListener('submit', e => {
      e.preventDefault();
      const u = Store.login(document.getElementById('login-usuario').value, document.getElementById('login-senha').value);
      if (!u) { const er = document.getElementById('login-erro'); er.textContent = 'Usuário ou senha inválidos (ou usuário inativo).'; er.hidden = false; return; }
      this.usuario = u;
      this.entrarNoApp();
    });
    setTimeout(() => document.getElementById('login-usuario').focus(), 50);
  },
  // Login com o banco central. Enquanto não existe nenhum usuário, a tela cria o administrador.
  async renderLoginNuvem() {
    const app = document.getElementById('app');
    const moldura = miolo => `<div class="login-wrap"><form class="login card" id="form-login" autocomplete="off">
      <div class="marca-login">${logo(34)}<span>Safra RH</span></div>${miolo}<p class="erro" id="login-erro" hidden></p></form></div>`;
    const erro = msg => { const er = document.getElementById('login-erro'); if (er) { er.textContent = msg; er.hidden = !msg; } };
    app.innerHTML = moldura('<p class="muted">Conectando ao banco de dados…</p>');
    let temAdmin = true, semConexao = false;
    try { temAdmin = await Nuvem.temAdmin(); } catch (e) { semConexao = true; }
    if (!temAdmin) {
      app.innerHTML = moldura(`
        <p class="muted"><b>Primeiro acesso.</b> Crie o usuário administrador. Depois, em <b>Usuários e acesso</b>, você cadastra o resto da equipe.</p>
        <label>Seu nome<input id="pa-nome" required></label>
        <label>Usuário (login)<input id="pa-login" autocomplete="username" placeholder="ex.: alan" required></label>
        <label>Senha (mínimo 6 caracteres)<input type="password" id="pa-senha" autocomplete="new-password" minlength="6" required></label>
        <label>Repita a senha<input type="password" id="pa-conf" autocomplete="new-password" minlength="6" required></label>
        <button class="btn btn-primario btn-bloco" type="submit">Criar administrador e entrar</button>
        <p class="muted small">O que já está neste navegador (projetos, vagas, candidatos, distritos, unidades PDR) sobe para o banco na hora. As contratações antigas não sobem: fica um backup baixado.</p>`);
    } else {
      app.innerHTML = moldura(`
        <p class="muted">Vagas, seleção e contratações</p>
        <label>Usuário<input id="login-usuario" autocomplete="username" required></label>
        <label>Senha<input type="password" id="login-senha" autocomplete="current-password" required></label>
        <button class="btn btn-primario btn-bloco" type="submit">Entrar</button>
        <p class="muted small">Não tem usuário? Peça ao administrador do sistema.</p>`);
    }
    if (this._erroLogin) { erro(this._erroLogin); this._erroLogin = null; }
    else if (semConexao) erro('Sem conexão com o banco de dados. Verifique a internet.');
    const form = document.getElementById('form-login');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const q = id => (document.getElementById(id) || {}).value || '';
      const bt = form.querySelector('button[type="submit"]'); const rotulo = bt.textContent;
      bt.disabled = true; bt.textContent = 'Entrando…'; erro('');
      try {
        if (!temAdmin) {
          if (q('pa-senha') !== q('pa-conf')) throw new Error('As senhas não conferem.');
          this.usuario = await Nuvem.criarPrimeiroAdmin({ nome: q('pa-nome'), login: q('pa-login'), senha: q('pa-senha') });
        } else this.usuario = await Nuvem.entrar(q('login-usuario'), q('login-senha'));
        this.entrarNoApp();
      } catch (err) { erro(err.message || String(err)); bt.disabled = false; bt.textContent = rotulo; }
    });
    const primeiro = form.querySelector('input'); if (primeiro) setTimeout(() => primeiro.focus(), 50);
  },

  async sair() {
    Store.logout();
    if (this.nuvem()) { try { await Nuvem.sair(); } catch (e) { /* segue */ } }
    this.filtros = { projetoId: '', distritoId: '', microId: '', tipo: '', uf: '' };
    this.usuario = null;
    if (this.destruirAtual) { try { this.destruirAtual(); } catch (e) { /* ignora */ } this.destruirAtual = null; }
    location.hash = '';
    this.renderLogin();
  },

  // ---------- estrutura ----------
  renderShell() {
    const u = this.usuario;
    const itens = this.GRUPOS.map(g => {
      const links = this.MENU.filter(m => m.grupo === g.id && Store.pode(u, m.id))
        .map(m => `<a href="#/${m.id}" data-pagina="${m.id}">${icone(m.id)}<span>${m.rotulo}</span></a>`).join('');
      return links ? (g.rotulo ? `<div class="menu-grupo">${g.rotulo}</div>` : '') + links : '';
    }).join('');
    document.getElementById('app').innerHTML = `
      <div class="layout">
        <aside class="sidebar" id="sidebar">
          <div class="marca">${logo(30)}<div><div>Safra RH</div><small>Vagas, seleção e contratações da safra</small></div></div>
          <nav>${itens}</nav>
          <div class="rodape">
            <div class="rodape-quem">${UI.avatar(u, 34)}<div><div class="usuario-nome">${UI.esc(u.nome)}</div>
            <div class="usuario-perfil">${UI.esc(Store.PERFIS[u.perfil])}</div></div></div>
            <div class="acoes">${this.nuvem() ? '<a href="#" id="link-foto">Minha foto</a>' : ''}<a href="#" id="link-senha">Minha senha</a><a href="#" id="link-tema">${document.documentElement.dataset.tema === 'escuro' ? 'Tema claro' : 'Tema escuro'}</a><a href="#" id="link-sair">${icone('sair', 14)} Sair</a></div>
            ${this.nuvem() ? `<div class="muted small" id="nuvem-status" style="margin-top:6px">${UI.esc(Nuvem.textoEstado())}</div>` : ''}
            <div class="muted small" style="margin-top:6px" title="Se o número não bater com a versão publicada, aperte Ctrl+F5">versão ${UI.esc(App.versao())}</div>
          </div>
        </aside>
        <div class="sidebar-fundo" id="sidebar-fundo"></div>
        <div class="conteudo">
          <header class="topo">
            <button class="btn-icone" id="btn-menu" title="Mostrar / esconder o menu">${icone('menu', 22)}</button>
            <h1 id="titulo-pagina"></h1>
            <div class="filtros" id="filtros-wrap" title="Os filtros valem para todas as telas (mapa, dashboard, relatórios)">
              <span class="filtros-rotulo">${icone('busca', 14)} Mostrando</span>
              <div class="filtro-item" title="Projeto = estado/ano das contratações">
                <label class="filtro-label">Projeto</label>
                <select id="filtro-projeto"></select>
              </div>
              <div class="filtro-sep"></div>
              <div class="filtro-item" title="Só contratações com atuação nas cidades do distrito">
                <label class="filtro-label">Distrito</label>
                <select id="filtro-distrito"><option value="">Todos</option></select>
              </div>
              <div class="filtro-item" title="Só contratações com atuação nas cidades da microrregião">
                <label class="filtro-label">Microrregião</label>
                <select id="filtro-micro"><option value="">Todas</option></select>
              </div>
              <div class="filtro-sep"></div>
              <div class="filtro-item" title="Tipo da contratação">
                <label class="filtro-label">Local / Móvel</label>
                <select id="filtro-tipo">
                  <option value="">Todos</option>
                  <option value="LOCAL">Só LOCAL</option>
                  <option value="MOVEL">Só MÓVEL</option>
                </select>
              </div>
              <div class="filtro-item" id="filtro-item-uf" title="Estado de onde a pessoa vem">
                <label class="filtro-label">Vem de (estado)</label>
                <select id="filtro-uf">
                  <option value="">Todos</option>
                </select>
              </div>
              <button class="btn-limpar-filtros" id="btn-limpar-filtros" title="Limpar todos os filtros" style="display:none">✕ Limpar</button>
            </div>
          </header>
          <div id="banner"></div>
          <main class="pagina" id="pagina"></main>
        </div>
      </div>`;
    document.getElementById('link-sair').addEventListener('click', e => { e.preventDefault(); this.sair(); });
    // altura do topo numa variável: os painéis do mapa se encostam logo abaixo dele, mesmo quando os filtros quebram de linha
    const topoEl = document.querySelector('.topo');
    if (topoEl && window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--topo-h', topoEl.offsetHeight + 'px')).observe(topoEl);
    document.getElementById('link-tema').addEventListener('click', e => {
      e.preventDefault();
      localStorage.setItem('maparh:tema', document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro');
      location.reload();   // gráficos e mapa pegam as cores do tema ao desenhar
    });
    document.getElementById('link-senha').addEventListener('click', e => { e.preventDefault(); this.modalSenha(); });
    const lf = document.getElementById('link-foto');
    if (lf) lf.addEventListener('click', e => {
      e.preventDefault();
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.addEventListener('change', async () => {
        try { const foto = await UI.reduzirImagem(inp.files[0]); const eu = await Nuvem.minhaFoto(foto); if (eu) this.usuario = eu; this.renderShell(); this.rotear(true); UI.toast('Foto atualizada.', 'sucesso'); }
        catch (err) { UI.toast(err.message, 'erro'); }
      });
      inp.click();
    });
    // Menu lateral: em telas largas o botão recolhe/expande (lembrado); em telas pequenas abre por cima
    const telaLarga = () => window.innerWidth > 900;
    document.body.classList.toggle('menu-recolhido', localStorage.getItem('maparh:menu-recolhido') === '1');
    document.getElementById('btn-menu').addEventListener('click', () => {
      if (telaLarga()) {
        const rec = document.body.classList.toggle('menu-recolhido');
        localStorage.setItem('maparh:menu-recolhido', rec ? '1' : '0');
        if (App.mapaAtual) setTimeout(() => App.mapaAtual.invalidateSize(), 250);
      } else document.body.classList.toggle('menu-aberto');
    });
    document.getElementById('sidebar-fundo').addEventListener('click', () => document.body.classList.remove('menu-aberto'));
    document.querySelectorAll('#sidebar nav a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-aberto')));
    document.getElementById('filtro-tipo').value = this.filtros.tipo || '';
    document.getElementById('filtro-tipo').addEventListener('change', e => { this.filtros.tipo = e.target.value; this.aoMudarFiltros(); });
    document.getElementById('filtro-projeto').addEventListener('change', e => { this.filtros.projetoId = e.target.value; this.aoMudarFiltros(); });
    document.getElementById('filtro-distrito').addEventListener('change', e => { this.filtros.distritoId = e.target.value; this.filtros.microId = ''; this.aoMudarFiltros(); });
    document.getElementById('filtro-micro').addEventListener('change', e => {
      this.filtros.microId = e.target.value;
      const d = Store.distritos().find(x => (x.micros || []).some(m => m.id === this.filtros.microId));
      if (d) this.filtros.distritoId = d.id; // escolher a micro já define o distrito
      this.aoMudarFiltros();
    });
    document.getElementById('filtro-uf').addEventListener('change', e => { this.filtros.uf = e.target.value; this.aoMudarFiltros(); });
    document.getElementById('btn-limpar-filtros').addEventListener('click', () => {
      this.filtros.projetoId = ''; this.filtros.distritoId = ''; this.filtros.microId = ''; this.filtros.tipo = ''; this.filtros.uf = '';
      this.aoMudarFiltros();
    });
    this.atualizarFiltroProjetos();
    this.atualizarFiltroDistrito();
    this.atualizarFiltroUF();
    this.atualizarBanner();
  },

  atualizarFiltroProjetos() {
    const sel = document.getElementById('filtro-projeto');
    if (!sel) return;
    const lista = this.projetosVisiveis();
    if (this.filtros.projetoId && !lista.some(p => p.id === this.filtros.projetoId)) this.filtros.projetoId = '';
    sel.innerHTML = `<option value="">Todos os projetos</option>` +
      lista.map(p => `<option value="${p.id}" ${p.id === this.filtros.projetoId ? 'selected' : ''}>${UI.esc(Store.rotuloProjeto(p))}${p.ativo ? '' : ' (inativo)'}</option>`).join('');
  },

  atualizarFiltroDistrito() {
    const selD = document.getElementById('filtro-distrito'), selM = document.getElementById('filtro-micro');
    if (!selD || !selM) return;
    const distritos = this.distritosFiltrados().slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    if (this.filtros.distritoId && !distritos.some(d => d.id === this.filtros.distritoId)) { this.filtros.distritoId = ''; this.filtros.microId = ''; }
    selD.innerHTML = `<option value="">Todos</option>` + distritos.map(d => `<option value="${d.id}" ${d.id === this.filtros.distritoId ? 'selected' : ''}>${UI.esc(d.nome)}</option>`).join('');
    // microrregiões: as do distrito escolhido, ou todas agrupadas por distrito
    const fonte = this.filtros.distritoId ? distritos.filter(d => d.id === this.filtros.distritoId) : distritos;
    const opcoes = fonte.map(d => {
      const micros = (d.micros || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
        .map(m => `<option value="${m.id}" ${m.id === this.filtros.microId ? 'selected' : ''}>${UI.esc(m.nome)}</option>`).join('');
      return this.filtros.distritoId ? micros : `<optgroup label="${UI.esc(d.nome)}">${micros}</optgroup>`;
    }).join('');
    if (this.filtros.microId && !fonte.some(d => (d.micros || []).some(m => m.id === this.filtros.microId))) this.filtros.microId = '';
    selM.innerHTML = `<option value="">Todas</option>` + opcoes;
    const wrapD = selD.closest('.filtro-item'), wrapM = selM.closest('.filtro-item');
    if (wrapD) wrapD.style.display = distritos.length ? '' : 'none';
    if (wrapM) wrapM.style.display = distritos.length ? '' : 'none';
  },

  atualizarFiltroUF() {
    const sel = document.getElementById('filtro-uf');
    if (!sel) return;
    // Coleta UFs distintas dos registros visíveis (sem filtro de UF)
    const regsAll = Store.registrosFiltrados({ projetoId: this.filtros.projetoId, tipo: this.filtros.tipo, distritoId: this.filtros.distritoId, microId: this.filtros.microId, usuario: this.usuario });
    const ufs = [...new Set(regsAll.map(r => r.cidade.uf))].sort();
    sel.innerHTML = `<option value="">Todos</option>` +
      ufs.map(u => `<option value="${u}" ${u === this.filtros.uf ? 'selected' : ''}>${u} — ${UI.esc(Store.UFS[u] || u)}</option>`).join('');
    if (this.filtros.uf && !ufs.includes(this.filtros.uf)) this.filtros.uf = '';
    // só faz sentido quando há origem em mais de um estado
    const wrapUF = document.getElementById('filtro-item-uf');
    if (wrapUF) wrapUF.style.display = ufs.length > 1 || this.filtros.uf ? '' : 'none';
    // Exibe/oculta botão Limpar
    const btnLimpar = document.getElementById('btn-limpar-filtros');
    if (btnLimpar) btnLimpar.style.display = (this.filtros.projetoId || this.filtros.distritoId || this.filtros.microId || this.filtros.tipo || this.filtros.uf) ? '' : 'none';
  },

  atualizarBanner() {
    const b = document.getElementById('banner');
    if (!b) return;
    if (this._versaoNova) { this.verificarVersao(); return; }
    const descartados = Store.registrosDescartados ? Store.registrosDescartados().length : 0;
    if (descartados && this.paginaAtual !== 'mapa') {
      b.innerHTML = `<div class="banner banner-aviso"><b>${descartados}</b> contratação(ões) não aparecem em nenhuma tela porque a cidade ou o projeto não foi reconhecido. <a href="#/cidades">Baixe a lista do IBGE</a> ou restaure um backup completo.</div>`;
      return;
    }
    if (this.usuario.senhaPadrao) {
      if (sessionStorage.getItem('maparh:banner-senha-fechado')) { b.innerHTML = ''; return; }
      b.innerHTML = `<div class="banner banner-aviso">Você ainda usa a senha padrão. <a href="#" id="banner-senha">Alterar senha agora</a>.<button class="fechar-banner" title="Fechar este aviso">&times;</button></div>`;
      b.querySelector('#banner-senha').addEventListener('click', e => { e.preventDefault(); this.modalSenha(); });
      b.querySelector('.fechar-banner').addEventListener('click', () => { sessionStorage.setItem('maparh:banner-senha-fechado', '1'); b.innerHTML = ''; });
    } else b.innerHTML = '';
  },

  aoMudarFiltros() {
    localStorage.setItem('maparh:filtros', JSON.stringify(this.filtros));
    this.atualizarFiltroDistrito();
    this.atualizarFiltroUF();
    this.rotear(true);
  },
  // nome da microrregião / distrito filtrados (para títulos e legendas)
  regiaoFiltrada() {
    const d = this.filtros.distritoId ? Store.distrito(this.filtros.distritoId) : null;
    const m = d && this.filtros.microId ? (d.micros || []).find(x => x.id === this.filtros.microId) : null;
    return { distrito: d, micro: m };
  },

  // ---------- navegação ----------
  rotear(forcar = false) {
    // tela inicial: o RH (analista) começa em Candidatos, que é onde ele trabalha; os demais no Início
    let nome = (location.hash || '').replace(/^#\/?/, '').split('?')[0] || (this.usuario && this.usuario.perfil === 'analista' && Store.pode(this.usuario, 'candidatos') ? 'candidatos' : 'dashboard');
    if (nome === 'preadmissao') nome = 'candidatos'; // as duas telas viraram uma
    if (!Paginas[nome] || !Store.pode(this.usuario, nome)) {
      const primeira = this.MENU.find(m => Paginas[m.id] && Store.pode(this.usuario, m.id));
      if (!primeira) { document.getElementById('pagina').innerHTML = '<div class="card">Seu usuário não tem acesso a nenhuma tela. Peça a um administrador para revisar o seu perfil.</div>'; return; }
      nome = primeira.id;
      location.hash = '#/' + nome;
      return;
    }
    if (this.destruirAtual) { try { this.destruirAtual(); } catch (e) { console.warn(e); } this.destruirAtual = null; }
    const mesmaTela = forcar && this.paginaAtual === nome, rolagem = mesmaTela ? window.scrollY : 0;
    this.atualizarAtual = null;
    this.paginaAtual = nome;
    this.olhar('pagina:' + nome);
    document.querySelectorAll('#sidebar nav a').forEach(a => a.classList.toggle('ativo', a.dataset.pagina === nome));
    const pag = Paginas[nome];
    document.getElementById('titulo-pagina').textContent = pag.titulo;
    document.title = pag.titulo + ' · Safra RH';
    document.querySelector('.filtros').style.display = pag.semFiltros ? 'none' : '';
    // cada tela diz quais filtros do topo usa; os outros somem para não parecer que "não funcionam"
    const usados = pag.filtrosUsados || ['projeto', 'regiao', 'tipo', 'uf'];
    document.querySelectorAll('#filtros-wrap .filtro-item').forEach(fi => {
      const f = fi.dataset.f || (fi.id === 'filtro-item-uf' ? 'uf' : fi.querySelector('#filtro-projeto') ? 'projeto' : fi.querySelector('#filtro-tipo') ? 'tipo' : 'regiao');
      fi.dataset.f = f;
      fi.classList.toggle('filtro-oculto', !usados.includes(f) || !!pag.semFiltros);
    });
    const wrapF = document.getElementById('filtros-wrap');
    if (wrapF) wrapF.hidden = !!pag.semFiltros;
    const el = document.getElementById('pagina');
    el.className = 'pagina pagina-' + nome;
    document.body.classList.toggle('na-pagina-mapa', nome === 'mapa');
    el.innerHTML = '';
    this.atualizarBanner();
    window.scrollTo(0, 0);
    try {
      const r = pag.render(el);
      if (typeof r === 'function') this.destruirAtual = r;
    } catch (e) {
      console.error(e);
      el.innerHTML = `<div class="card erro">Erro ao abrir a página: ${UI.esc(e.message)}</div>`;
    }
    if (rolagem) window.scrollTo(0, rolagem);   // redesenho da mesma tela: continua onde estava
  },
  ir(pagina) { if (location.hash === '#/' + pagina) this.rotear(true); else location.hash = '#/' + pagina; },
  // depois de salvar algo: a tela mostra na hora, sem apagar e sem voltar para o topo
  recarregar() {
    this.atualizarFiltroProjetos(); this.atualizarFiltroDistrito(); this.atualizarFiltroUF();
    if (this.atualizarAtual) { try { this.atualizarAtual(); return; } catch (e) { console.warn(e); } }
    this.rotear(true);
  },

  // ---------- atalhos de dados ----------
  regs(extra = {}) { return Store.registrosFiltrados({ ...this.filtros, usuario: this.usuario, ...extra }); },
  // Estados do projeto filtrado (null = sem filtro de projeto). Vale para PDRs, agências do SINE, distritos e malha.
  ufsFiltro() {
    if (!this.filtros.projetoId) return null;
    const p = Store.projeto(this.filtros.projetoId);
    return p ? Store.ufsProjeto(p) : null;
  },
  ufNoFiltro(uf) { const u = this.ufsFiltro(); return !u || u.includes(String(uf || '').toUpperCase()); },
  // Unidades PDR que entram no filtro atual (projeto → estados; distrito/micro → região)
  silosFiltrados(distritoId = this.filtros.distritoId, microId = this.filtros.microId) {
    let lista = Store.silosNaRegiao(Store.todosSilosPdr(), distritoId, microId);
    const ufs = this.ufsFiltro();
    if (ufs) lista = lista.filter(s => { const c = Store.cidadeDoSilo(s, ''); const uf = (c && c.uf) || s.uf; return !uf || ufs.includes(uf); });
    return lista;
  },
  distritosFiltrados() { return Store.distritos().filter(d => this.ufNoFiltro(d.uf) || Store.cidadesDoDistrito(d).some(c => this.ufNoFiltro(c.uf))); },
  projetosVisiveis() { return Store.projetosVisiveis(this.usuario); },
  podeEditar() { return this.usuario.perfil === 'admin' || this.usuario.perfil === 'gestor'; },
  descricaoFiltro() {
    const p = this.filtros.projetoId ? Store.projeto(this.filtros.projetoId) : null;
    const partes = [p ? Store.rotuloProjeto(p) : 'Todos os projetos'];
    const reg = this.regiaoFiltrada();
    if (reg.micro) partes.push('microrregião ' + reg.micro.nome + ' (' + reg.distrito.nome + ')');
    else if (reg.distrito) partes.push('distrito ' + reg.distrito.nome);
    if (this.filtros.tipo) partes.push('somente ' + UI.rotuloTipo(this.filtros.tipo));
    if (this.filtros.uf) partes.push('origem: ' + this.filtros.uf);
    return partes.join(' · ');
  },

  modalSenha() {
    UI.modal({
      titulo: 'Alterar minha senha',
      largura: '420px',
      corpo: `
        <label>Senha atual<input type="password" id="s-atual"></label>
        <label>Nova senha<input type="password" id="s-nova"></label>
        <label>Confirmar nova senha<input type="password" id="s-conf"></label>`,
      botoes: [
        { texto: 'Cancelar' },
        { texto: 'Salvar', classe: 'btn-primario', acao: async (m) => {
          const atual = m.corpo.querySelector('#s-atual').value, nova = m.corpo.querySelector('#s-nova').value, conf = m.corpo.querySelector('#s-conf').value;
          if (nova !== conf) throw new Error('A confirmação não confere com a nova senha.');
          if (this.nuvem()) await Nuvem.alterarSenha(atual, nova); else Store.alterarSenha(this.usuario, atual, nova);
          this.usuario = Store.usuarioAtual();
          this.atualizarBanner();
          UI.toast('Senha alterada com sucesso.', 'sucesso');
        } }
      ]
    });
  }
};

// versão = o "?v=" dos scripts no index.html (sobe a cada publicação)
App.versao = () => ((document.querySelector('script[src*="js/app.js"]') || {}).src || '').replace(/.*v=(\d+).*/, '$1') || '?';
document.addEventListener('DOMContentLoaded', () => App.init());
