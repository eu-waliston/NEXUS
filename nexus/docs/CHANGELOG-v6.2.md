# NEXUS v6.2 — Gameplay systems migration

- `QuestSystem` controla estado, progresso, marcadores visíveis, recompensas, reset e descarte das interações das missões secundárias.
- `NPCManager` coordena spawn de NPCs adicionais, diálogos, rotas de pedestres, atualização e descarte de entidades, interações e colisores sob sua responsabilidade.
- `TrafficSystem` atualiza tráfego terrestre e aéreo, desaceleração, bloqueios, colisão do jogador e luzes das viaturas.
- `WorldBuilder` controla registro, carregamento e execução dos sete builders de distrito por estágios; suporta `dispose` para builders que forneçam uma rotina de descarte.
- `GameEngine` é o único proprietário de `requestAnimationFrame`; o loop legado agora é um callback injetado e não se agenda novamente.
- O antigo módulo monolítico `12-missions-and-population.js` saiu do bootstrap; definições de missão/população estão nos módulos data-only e a execução foi transferida para `QuestSystem`/`NPCManager`.
- A ponte de runtime expõe remoção de interações/colisores e permite restaurar o wrapper da função de objetivo.
- O bootstrap publica referências das instâncias em `window.NEXUS_MODULES`.
- Foram adicionados testes unitários dos cinco sistemas migrados, além dos testes de storage, Event Bus e dados.
- `npm run check` verifica imports relativos, arquivos obrigatórios, os cinco sistemas, os 13 adaptadores restantes e ausência de RAF duplicado.
- O legado restante continua como camada de compatibilidade, com suas limitações e próximas extrações documentadas.
