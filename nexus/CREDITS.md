# Créditos

## Modelos 3D (CC0, domínio público)
- **Kenney** — *Retro Urban Kit* — https://kenney.nl / https://opengameart.org/content/retro-urban-kit
  Usados: postes de luz, semáforo, caçambas, barreiras, bancos, palete, tábuas e caminhões.
- **Quaternius** — *Cyberpunk Game Kit* — https://quaternius.com/packs/cyberpunkgamekit.html
  Usados: personagem animado, computador, caixa, drone, postes, placas e ar-condicionado.
- **Quaternius** — *Sci-Fi Essentials Kit* — https://quaternius.com/packs/scifiessentialskit.html
  Usados: barril e armário.
- **Quaternius** — *Modular Sci-Fi MegaKit* — coluna e painel de parede na estação Underground.

Conforme o autor, atribuição não é obrigatória, mas é apreciada. Considere apoiar os autores no Patreon.

## Texturas (CC0)
- **Poly Haven** — asphalt_02, gravel_embedded_concrete_02 e moss_01 (redimensionadas para 1024/512 px) — https://polyhaven.com

## Bibliotecas
- Three.js (MIT) — https://threejs.org (GLTFLoader e SkeletonUtils pelo CDN jsDelivr).

## Música, sons e texturas
Gerados por código (Web Audio e canvas). Nenhum arquivo de áudio de terceiros.


## Veículos adicionais (CC0 1.0)
- **Mint — Cyberpunk Sports Car**: modelo GLB de 19.258 triângulos, com detalhes neon magenta/ciano. https://mint.gg/free-3d-models/cyberpunk-sports-car
- **Mint — Black Sports Car**: modelo GLB de 19.556 triângulos. https://mint.gg/pt/modelos-3d-gratis/carro-esportivo-preto
- **Mint — Silver Sports Car**: modelo GLB de 19.286 triângulos. https://mint.gg/pt/modelos-3d-gratis/carro-esportivo-prateado

Os arquivos são carregados em runtime pelos endereços CDN publicados nas páginas dos modelos. Em v5.0, os carros procedurais de placeholder ficam ocultos; se a CDN falhar (rede ou CORS), o lote afetado permanece invisível em vez de exibir veículos geométricos improvisados. A frota completa requer internet.


## Personagens robóticos
- O personagem principal e os NPCs reutilizam o modelo robótico animado incluído no **Quaternius — Cyberpunk Game Kit** (CC0), já incorporado ao projeto. Os NPCs recebem variações de cor sem alterar o rig ou a escala.
- **Quaternius — LowPoly Robot** foi avaliado como alternativa CC0: https://quaternius.itch.io/lowpoly-robot. A página oficial lista FBX, OBJ e Blend (não GLB), então não foi incorporado diretamente ao carregador glTF do jogo.
- **Mint — Low Poly Robot** é outra alternativa estática em GLB sob CC0: https://mint.gg/pt/modelos-3d-gratis/robo-low-poly. Foi pesquisada, mas não usada como NPC principal por não trazer rig/animações e por divergir das proporções do robô atual.


## NPCs robóticos
- Todos os NPCs usam o mesmo personagem robótico low-poly rigado do protagonista, clonado via `SkeletonUtils` e dimensionado para 1,80 m. Isso mantém rig, animações e proporções consistentes, sem dependência de modelos humanos externos.


## NEXUS 4.5
- Os vendedores das três barracas centrais usam o personagem robótico low-poly já incluído no kit de personagens do projeto (rig/animações compartilhados); não são adicionados modelos humanos externos.
- Os três modelos GLB CC0 da Mint são compartilhados por toda a frota terrestre, orbital e aérea. As viaturas usam os mesmos modelos com barra luminosa. Os materiais emissivos são neutralizados para remover o halo excessivo; os placeholders geométricos antigos não são exibidos.

## Texturas procedurais do hotfix v6.7.1

Os arquivos em `public/Textures/` (`concrete.png`, `metal.png`, `metal_wall.png`, `planks.png`, `roof.png`, `signs.png`, `truck.png`, `truck_alien.png` e `wall.png`) foram gerados proceduralmente para este projeto como substitutos locais de URIs ausentes referenciados nos GLBs. Eles não são os bitmaps originais de Kenney.
