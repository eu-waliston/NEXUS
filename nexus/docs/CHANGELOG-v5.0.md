# NEXUS 5.0 — Atualização geral

## Mapa e tráfego
- Fechamento dos laços viários do Neon Market e da Zona Industrial, extensão do acesso norte e perímetro viário do Submundo.
- Correção dos quatro pontos tangentes da curva na Zona Industrial para alinhar asfalto e rota.
- Tráfego expandido para 28 veículos terrestres, três orbitais e três aéreos; todos usam os modelos GLB CC0 já integrados no projeto.
- Viaturas policiais usam o mesmo modelo esportivo com barra de luzes, distribuídas entre Centro, Market, Industrial e Submundo.
- Placeholders geométricos antigos são ocultados; em falha da CDN, os modelos daquele lote não aparecem em formato improvisado.
- Frenagem progressiva, verificação de obstáculos/pedestres, busca de ponto livre e altura estável no asfalto.

## NPCs e exploração
- Novos contatos robóticos, comerciantes e pedestres nos distritos.
- Mercadorias visuais adicionais nas bancas.
- Três missões secundárias com objetivos e recompensas integradas ao save.
- Canteiros, árvores sintéticas e elementos neon em áreas de circulação pedonal.

## Metrô
- Portas deslizantes automáticas com colisão dinâmica.

## Persistência
- Preferências e progresso guardados separadamente em `nexus-settings` e `nexus-save`.
- Novo Jogo remove dados da campanha e preserva preferências.
- Autosave de saída não recria o save antigo durante o reset.

## Personagem principal
- Hook para `public/models/player-character.glb` com validação das animações Idle/Walk.
- O modelo separado referido no briefing não estava no pacote v4.5 recebido; o robô incorporado é mantido como fallback.
