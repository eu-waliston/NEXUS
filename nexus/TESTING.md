# NEXUS v6.4.0 — checklist de regressão

## 1. Checagens automatizadas

A v6.4 acrescenta `tests/controllers.test.mjs`, cobrindo Renderer, CameraController, PlayerController, InputManager (fontes concorrentes, gamepad e remapeamento), AudioManager e InteractionSystem.


```bash
npm run check
npm test
npm run build
```

- [ ] A checagem compila todos os módulos JavaScript em `public/src/`.
- [ ] Renderer, PlayerController, CameraController, InputManager, AudioManager e InteractionSystem são importados pelo bootstrap.
- [ ] `tests/controllers.test.mjs` passa os testes de controller, render, áudio, input e interação.
- [ ] Os sete adaptadores clássicos ativos estão referenciados no bootstrap.
- [ ] Os seis builders de distrito ES Modules exportam `build(context)`.
- [ ] `WorldContext`, `RoadNetwork` e `VehicleRegistry` estão conectados ao bootstrap.
- [ ] Imports relativos são resolvidos.
- [ ] Os 22 testes unitários passam (controllers, storage, Event Bus, dados, gameplay, builders nativos/legados, rotas, frota, engine, WorldContext e descarte condicional de DistrictScope).

## 2. Inicialização local

```bash
npm run start
# http://localhost:3000/
# Porta alternativa: PORT=3001 npm run start
```

- [ ] Tela NEXUS aparece e o botão `ENTRAR NA CIDADE` fica disponível.
- [ ] Console registra `[NEXUS] Arquitetura modular v6.4.0 carregada.`.
- [ ] Não há `404` nos arquivos `src/main.js`, módulos de `src/systems/*`, `src/world/*`, `src/engine/*`, `src/entities/*`, `src/core/*` ou `src/styles/main.css`.
- [ ] Three.js, GLTFLoader e bibliotecas locais carregam normalmente.
- [ ] O contador de FPS atualiza e há somente um ciclo RAF ativo.
- [ ] A instância de InputManager permanece em `window.NEXUS_INPUT_MANAGER` após `install()` e recebe polling por frame.

## 3. WorldBuilder e distritos

- [ ] Central City, Expanded World, Districts & Transit, Underworld, Plaza & Crossings e Ambient Landscape são construídos na ordem declarada.
- [ ] `WorldBuilder.getBuiltStages()` retorna os seis distritos ativos e o adapter Kenney.
- [ ] Cada builder nativo retorna uma função de descarte.
- [ ] Reexecutar um builder já construído não duplica geometria.
- [ ] `dispose(name)` remove objetos, colliders, interações, hooks, rotas e veículos pertencentes ao distrito.
- [ ] Falha de um builder desfaz os builders concluídos no mesmo estágio.
- [ ] Descartar um distrito não remove globals ou callbacks que outro sistema substituiu depois.

## 4. RoadNetwork e VehicleRegistry

- [ ] Oito rotas (`cw`, `ccw`, `r2`, `r3`, `ring`, `market`, `industry`, `under`) são registradas.
- [ ] As tangentes das rotas são unitárias e o último ponto conecta ao primeiro.
- [ ] `window.NEXUS_MODULES.roadNetwork.getStats()` lista as rotas esperadas.
- [ ] Central City registra veículos orbitais.
- [ ] Districts & Transit registra tráfego terrestre e aéreo.
- [ ] `VehicleRegistry.getAssetRoots()` contém a frota única sem duplicações.
- [ ] O descarte de um distrito remove somente os veículos registrados por ele.
- [ ] O loader GLB continua usando os modelos CC0 existentes.

## 5. Gameplay

- [ ] Missões secundárias iniciam, avançam, concluem e concedem recompensa uma única vez.
- [ ] NPCs adicionais aparecem uma única vez após o carregamento do rig.
- [ ] Diálogos e interações para aceitar missões funcionam.
- [ ] Pedestres seguem rotas, respeitam colisores e param quando o jogo está pausado ou em terminal.
- [ ] Veículos terrestres percorrem as rotas, respeitam obstáculos e não atravessam pedestres.
- [ ] Tráfego aéreo continua ativo e viaturas alternam as luzes.
- [ ] Metrô, entradas e transições entre regiões continuam funcionando.

## 6. Save e Novo Jogo

1. Altere qualidade, sensibilidade, áudio, hora/clima e remapeie uma tecla.
2. Avance uma missão, colete um item e mova o personagem.
3. Use **Novo Jogo**.
4. Confirme que posição, missões, inventário e flags da campanha reiniciaram.
5. Confirme que as configurações gerais foram preservadas.
6. Recarregue e confirme que a campanha permanece limpa.
7. Confirme que um save antigo da v5.0.1 ainda é carregado.

## 7. Servidor e assets

```bash
PORT=3001 npm run start
# em outro terminal:
curl -I http://localhost:3001/
curl -I http://localhost:3001/src/main.js
curl -I http://localhost:3001/src/core/world-context.js
curl -I http://localhost:3001/src/world/road-network.js
curl -I http://localhost:3001/src/entities/vehicles/vehicle-registry.js
curl -I http://localhost:3001/src/world/districts/central-city.js
curl -I http://localhost:3001/src/world/districts/districts-and-transit.js
curl -I http://localhost:3001/vendor/three.min.js
```

- [ ] Todas as rotas respondem HTTP 200.
- [ ] Modelos externos carregam com conexão ativa e CORS permitido.

A automação local valida sintaxe, contratos unitários e entrega HTTP. A validação visual de WebGL, animações, colisões e performance precisa ser realizada em navegador com aceleração gráfica.
