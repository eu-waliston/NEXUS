# Correções — NPCs, tráfego e sobreposições

## NPCs parados
- `central-city.js` / `underworld.js`: o `npcTick` era reatribuído só à variável local do módulo e nunca chegava ao loop
  (`context.npcTick`). Agora é publicado e encadeado com o tick anterior (NPCManager).
- Novo `systems/npc/walker-nav.js` (`stepWalker`): realoca waypoints dentro de colliders, contorna obstáculos por desvio angular
  e se recupera de travamentos. Usado por central, mercado/industrial, Sky, submundo e NPCManager.
- `__npcCanMove` agora considera elevação (`h > y + .65`): caminhantes do Sky District (y=40) eram bloqueados por prédios do térreo.
- Rotas dentro de paredes corrigidas: calçadas do mercado (x=-105.6/-90.4), submundo (z=-26.5/27/57 e rotas do NPCManager) e route 35.

## Props Kenney não carregavam
- `KT` (mapa de texturas) era exportado por `kenney-urban-kit.js` mas nunca chegava aos scripts clássicos
  (`GLB falhou: KT is not defined`). Agora passa por `embedded-assets.js` e `00-engine-and-core.js`.

## Carros / ruas
- `traffic-system.js`: a meia-largura do obstáculo era somada duas vezes na colisão, bloqueando faixas muito além das paredes.
- Objetos que ficavam sobre as faixas foram realocados: prédios do mercado em z=±45, tanque/válvula industrial em z=-46,
  contêineres em z=48, empilhadeiras (agora no pátio leste), árvores digitais da praça, NPC do centro (-24.2,8) e stand (4.5,22),
  barris e guarda do submundo em z=±42..44, caminhantes que entravam na pista.
- Resultado medido: 114 pontos de rota bloqueados → 0; todos os 28 carros circulam (antes `cw` ≈ 94, `r2` ≈ 47, `r3` ≈ 19 unidades/min).

## Sobreposições
- Ruas coplanares no mesmo `y` (near=.1) sofriam z-fighting: cada trecho em `expanded-world.js` e `districts-and-transit.js`
  ganhou `polygonOffset` próprio.

## Pendente / decisão sua
- A rua norte da praça central (x=0, z -34…-62) continua sem saída: dois prédios fecham o corredor.

## Fonte na Árvore de Dados
- `legacy/systems/05-traffic-and-materials.js`: removida a textura de musgo ("matos") aplicada à ilha da árvore.
- `world/districts/central-city.js`: a ilha virou uma fonte — borda (torus), lâmina d'água com normal map animado,
  12 luzes submersas, 4 ondulações concêntricas partindo do tronco e 240 gotas em arco (12 bicos). O brilho da água
  reage à interação com a árvore (`pulse`). A árvore, as raízes e a colisão não foram alteradas.

## Elenco de personagens (base para trocar os modelos)
- Novo `systems/npc/character-roster.js`: carrega `public/models/characters/manifest.json` e distribui vários GLB entre os NPCs
  (antes os 103 NPCs eram clones do mesmo robô). Normaliza a altura, aceita animações de um GLB separado e tem fallback para o robô.
- `resolveClip`: reconhecimento tolerante de animações (Idle_Loop, Walk_Loop, Jog_Fwd_Loop, Mixamo...). Também usado no jogador.
- `central-city.js` (`mkN`): usa o elenco; modelos do elenco ficam sem tinta/acessórios do robô.
- Testes: `tests/character-roster.test.mjs` (4). Teste e2e: 103 NPCs distribuídos entre 3 modelos, alturas normalizadas.
