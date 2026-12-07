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
