// Dados FICTÍCIOS para demonstração (botão "Carregar dados de exemplo" no Início, só numa base vazia).
// Nada aqui é real: os distritos, as unidades e as contratações foram inventados.
// As cidades são municípios de verdade só para o mapa saber onde desenhar.
window.MAPARH_EXEMPLO = {
  projeto: { nome: 'Exemplo — Safra fictícia RS', uf: 'RS', ano: 2026, cor: '#2563eb',
    descricao: 'Projeto de demonstração com dados inventados. Pode ser editado ou excluído.' },

  // distrito -> microrregiões (cidade polo + cidades atendidas)
  distritos: [
    { nome: 'Distrito Sul (exemplo)', uf: 'RS', cor: '#16a34a', micros: [
      { nome: 'Pelotas', polo: 'Pelotas', cidades: ['Pelotas', 'Capão do Leão', 'Morro Redondo', 'Arroio do Padre'] },
      { nome: 'Camaquã', polo: 'Camaquã', cidades: ['Camaquã', 'Cristal', 'Arambaré'] },
      { nome: 'Jaguarão', polo: 'Jaguarão', cidades: ['Jaguarão', 'Arroio Grande', 'Herval'] },
      { nome: 'Canguçu', polo: 'Canguçu', cidades: ['Canguçu', 'Piratini', 'Cerrito'] }
    ] },
    { nome: 'Distrito Centro (exemplo)', uf: 'RS', cor: '#d97706', micros: [
      { nome: 'Santa Maria', polo: 'Santa Maria', cidades: ['Santa Maria', 'Itaara', 'Silveira Martins'] },
      { nome: 'Cachoeira do Sul', polo: 'Cachoeira do Sul', cidades: ['Cachoeira do Sul', 'Novo Cabrais', 'Cerro Branco'] },
      { nome: 'São Gabriel', polo: 'São Gabriel', cidades: ['São Gabriel', 'Vila Nova do Sul'] }
    ] }
  ],

  // unidades (PDR): nomes inventados; a posição sai perto da cidade
  mapaPdr: { nome: 'Unidades de exemplo (fictícias)', unidades: [
    ['Armazém Aurora 01', 'Pelotas', 'INJETAR', '8H', '756h'],
    ['Armazém Aurora 02', 'Pelotas', 'MANTER', '4H', '384h'],
    ['Silo Campo Verde', 'Capão do Leão', 'INJETAR', '8H', '612h'],
    ['Cooperativa Fictícia A — un. 1', 'Morro Redondo', 'MANTER', '2H/4H', '192h'],
    ['Graneleiro Horizonte', 'Camaquã', 'INJETAR', '8H', '702h'],
    ['Graneleiro Horizonte II', 'Cristal', 'INVESTIGAR', '-', '120h'],
    ['Silo Lagoa Azul', 'Arambaré', 'MANTER', '4H', '310h'],
    ['Armazém Fronteira', 'Jaguarão', 'INJETAR', '8H', '540h'],
    ['Cooperativa Fictícia A — un. 2', 'Arroio Grande', 'MANTER', '4H', '288h'],
    ['Silo Serra Baixa', 'Herval', 'INVESTIGAR', '2H', '96h'],
    ['Armazém Colina', 'Canguçu', 'INJETAR', '8H', '650h'],
    ['Silo Três Pontes', 'Piratini', 'MANTER', '4H', '256h'],
    ['Graneleiro Pampa', 'Cerrito', 'INVESTIGAR', '-', '80h'],
    ['Armazém Central Exemplo', 'Santa Maria', 'INJETAR', '8H', '820h'],
    ['Silo Planície', 'Itaara', 'MANTER', '4H', '300h'],
    ['Cooperativa Fictícia B — un. 1', 'Cachoeira do Sul', 'INJETAR', '8H', '690h'],
    ['Cooperativa Fictícia B — un. 2', 'Novo Cabrais', 'MANTER', '2H/4H', '210h'],
    ['Silo Vale do Rio', 'Cerro Branco', 'INVESTIGAR', '-', '72h'],
    ['Armazém Coxilha', 'São Gabriel', 'INJETAR', '8H', '580h'],
    ['Silo Estância Nova', 'Vila Nova do Sul', 'MANTER', '4H', '264h']
  ] },

  // contratações: [LOCAL|MOVEL, cidade de origem, cidade onde trabalha]
  contratacoes: [
    ['LOCAL', 'Pelotas', 'Pelotas'], ['LOCAL', 'Pelotas', 'Pelotas'], ['LOCAL', 'Capão do Leão', 'Pelotas'],
    ['LOCAL', 'Morro Redondo', 'Pelotas'], ['MOVEL', 'Santa Vitória do Palmar', 'Pelotas'], ['MOVEL', 'Bagé', 'Pelotas'],
    ['LOCAL', 'Camaquã', 'Camaquã'], ['LOCAL', 'Cristal', 'Camaquã'], ['MOVEL', 'São Lourenço do Sul', 'Camaquã'],
    ['MOVEL', 'Porto Alegre', 'Camaquã'], ['LOCAL', 'Jaguarão', 'Jaguarão'], ['LOCAL', 'Arroio Grande', 'Jaguarão'],
    ['MOVEL', 'Rio Grande', 'Jaguarão'], ['LOCAL', 'Canguçu', 'Canguçu'], ['LOCAL', 'Piratini', 'Canguçu'],
    ['MOVEL', 'Pinheiro Machado', 'Canguçu'], ['LOCAL', 'Santa Maria', 'Santa Maria'], ['LOCAL', 'Santa Maria', 'Santa Maria'],
    ['LOCAL', 'Itaara', 'Santa Maria'], ['MOVEL', 'Santiago', 'Santa Maria'], ['MOVEL', 'Alegrete', 'Santa Maria'],
    ['LOCAL', 'Cachoeira do Sul', 'Cachoeira do Sul'], ['LOCAL', 'Novo Cabrais', 'Cachoeira do Sul'], ['MOVEL', 'Santa Cruz do Sul', 'Cachoeira do Sul'],
    ['MOVEL', 'Caxias do Sul', 'Cachoeira do Sul'], ['LOCAL', 'São Gabriel', 'São Gabriel'], ['MOVEL', 'Rosário do Sul', 'São Gabriel'],
    ['MOVEL', 'Uruguaiana', 'São Gabriel'], ['MOVEL', 'Lages/SC', 'Santa Maria'], ['MOVEL', 'Chapecó/SC', 'Pelotas']
  ]
};
