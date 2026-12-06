/** Dados de NPCs adicionais e rotas de pedestres. Sem lógica de Three.js. */
export const QUEST_NPCS = [
  { id: 24, x: 14, z: -24, rotation: Math.PI, name: 'NOVA-3', quest: 'market',
    lines: ['A rede de sinal do mercado está sendo sabotada. Preciso de três fragmentos para rastrear a origem.', 'Os vendedores perderam seus terminais. Traga três registros de sinal e eu pago.'] },
  { id: 25, x: -14, z: 24, rotation: 0, name: 'BIP-04',
    lines: ['Eu patrulho a praça. À noite, os anúncios falam mais alto que as pessoas.', 'A Árvore central pulsa em frequências que não aparecem no mapa.'] },
  { id: 26, x: -76, z: 7, rotation: Math.PI, name: 'LUMA-9', quest: 'market',
    lines: ['Os letreiros escondem sinais antigos. Encontre os três fragmentos espalhados pela calçada.', 'A rede está muda. Traga os três nós de dados.'] },
  { id: 27, x: -90, z: -34, rotation: 0, name: 'K-FOOD',
    lines: ['Dumplings quentes, firmware frio. Só aceito créditos limpos.', 'O mercado acorda quando os trens param de funcionar.'] },
  { id: 28, x: 77, z: 8, rotation: Math.PI, name: 'S0L-4', quest: 'industry',
    lines: ['A pressão caiu nos três tanques. Abra as válvulas e estabilize a rede.', 'Não mexa nos dutos amarelos. As três válvulas marcadas são as que importam.'] },
  { id: 29, x: 75, z: -7, rotation: Math.PI, name: 'P-UNIT',
    lines: ['A patrulha foi reforçada depois do último apagão.', 'A fábrica mantém as luzes acesas mesmo quando não há turno.'] },
  { id: 30, x: 187, z: -3, rotation: 0, name: 'STATION-12',
    lines: ['Linha um ativa. Há destinos que não aparecem nos painéis públicos.', 'A estação registra todo mundo, mesmo quem não compra passagem.'] },
  { id: 31, x: 425, z: 34, rotation: Math.PI, name: 'RUST-13', quest: 'underworld',
    lines: ['O Livro de Cinzas registra dívidas e favores do Submundo. Traga os três fragmentos.', 'Sem o Livro, ninguém sabe quem deve a quem. Recupere os três registros.'] },
  { id: 32, x: 435, z: 35, rotation: 0, name: 'MICA-8',
    lines: ['Aqui não há garantia. Só uma segunda chance, mais cara.', 'As patrulhas passam pela borda. O centro continua sendo nosso.'] },
];

export const PEDESTRIAN_ROUTES = [
  { id: 33, points: [[-14, -24], [14, -24], [14, 24], [-14, 24]], speed: 1.05 },
  { id: 34, points: [[-17, -27], [17, -27], [17, 27], [-17, 27]], speed: .92 },
  { id: 35, points: [[-108.4, -34], [-108.4, 34], [-108.4, -34]], speed: .82 },
  { id: 36, points: [[103.2, -34], [103.2, 34], [103.2, -34]], speed: .9 },
  { id: 37, points: [[352, -38], [448, -38], [448, 38], [352, 38]], speed: 1.05 },
  { id: 38, points: [[360, 36], [440, 36], [440, -36], [360, -36]], speed: .96 },
];
