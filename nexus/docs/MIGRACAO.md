# Plano de migração (Vite + TypeScript + React Three Fiber)

O jogo hoje é um arquivo único. Para modularizar, cada seção do script vira um módulo, seguindo o plano:

| Seção atual | Destino |
|---|---|
| renderer, cena, luzes, bloom, qualidade | `src/engine/` |
| cidade, ruas, Árvore de Dados, mercado, estação, skyline | `src/world/` |
| jogador, câmera, controles, colisão, interações, NPCs | `src/gameplay/` |
| HUD, menus, terminal, mapa, minimapa, toque | `src/interface/` |
| áudio, carregamento de assets, salvamento, perfil | `src/systems/` |
| estado (S, F, configurações) | `src/stores/` (Zustand) |
| interface `Interactable` | `src/types/` |

Ordem sugerida: (1) `engine` + `types`; (2) `stores`; (3) `gameplay`; (4) `world`; (5) `interface`; (6) trocar a colisão por Rapier.
Os GLB/glTF devem sair do HTML e ir para `public/assets/models/`, com compressão Meshopt/KTX2.
