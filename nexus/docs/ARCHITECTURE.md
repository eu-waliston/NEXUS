# NEXUS v6.4.0 — Arquitetura modular do mundo

## Objetivo

A v6.3 concluiu a migração dos seis builders de distrito para ES Modules. A v6.4 migra a camada de engine e interação: PlayerController, CameraController, Renderer, InputManager, AudioManager e InteractionSystem. Também formaliza o contexto de construção, separa a malha de rotas da simulação de tráfego e cria um registro com ciclo de vida para a frota.

## Fluxo de inicialização

1. `public/index.html` carrega Three.js, extensões locais, CSS e `src/main.js`.
2. `main.js` registra dados, configuração, persistência, Event Bus, `RoadNetwork` e `VehicleRegistry`; cria Renderer e AudioManager antes do core.
3. Os adaptadores de core/story inicializam a cena, o rig do jogador, a câmera, o estado e as interações legadas.
4. `PlayerController`, `CameraController`, `InputManager` e `InteractionSystem` são ligados às referências existentes e publicados no runtime modular.
5. `createWorldContext()` cria a fronteira explícita entre builders ES e o runtime legado.
6. `WorldBuilder` carrega o adapter de props e executa Central City; depois gameplay, distritos nativos e assets de entidades.
7. Builders registram rotas e veículos nos respectivos registries; cada distrito guarda suas funções de descarte.
8. `QuestSystem`, `NPCManager`, `TrafficSystem` e `GameEngine` são instanciados; a engine inicia um único RAF, que atualiza input, movimento, interações, câmera, cena e renderizador.

## Módulos migrados

| Módulo | Responsabilidade | Contrato |
|---|---|---|
| `core/world-context.js` | Injeção de core, story, serviços, cena e assets | `createWorldContext(options)` |
| `world/world-builder.js` | Registro e construção transacional de distritos | `register`, `registerModule`, `buildStage(entries, context)`, `build`, `dispose`, `disposeAll` |
| `world/road-network.js` | Rotas fechadas, suavização e dados de tangente | `createClosedRoute`, `registerRoute`, `removeRoute`, `removeMany`, `getStats` |
| `entities/vehicles/vehicle-registry.js` | Catálogo/deduplicação de veículos e raízes de assets | `register`, `registerMany`, `unregisterMany`, `getAssetRoots`, `getStats` |
| `world/districts/*.js` | Geometria e composição de cada região | `build(context) -> disposer` |
| `systems/quests/quest-system.js` | Estado, progresso, recompensas e marcadores | `initialize`, `start`, `collect`, `complete`, `reset`, `dispose` |
| `systems/npc/npc-manager.js` | NPCs adicionais e rotas de pedestres | `install`, `spawn`, `update`, `dispose` |
| `systems/traffic/traffic-system.js` | Simulação terrestre/aérea | `update(time, dt)`, `getStats` |
| `engine/game-engine.js` | Controle do RAF e lifecycle de engine | `start`, `stop`, `dispose` |

## Builders de distrito

Cada módulo nativo exporta `build(context)` e devolve uma função de descarte. `beginDistrictScope()` registra os objetos de cena, colliders, occluders, interações, hooks e globals explicitamente pertencentes ao builder. `captureGlobals()` fecha a janela de propriedade após a construção. O descarte remove os recursos do distrito e restaura somente callbacks/globals que ainda pertencem a ele, evitando sobrescrever um consumidor instalado posteriormente. Esse contrato possui teste dedicado.

Distritos ativos:

- `central-city.js`
- `expanded-world.js`
- `districts-and-transit.js`
- `underworld.js`
- `plaza-and-crossings.js`
- `ambient-landscape.js`

O snapshot dos scripts antigos foi movido para `docs/archive/legacy-district-builders/`. Esses arquivos não participam do runtime.

## WorldContext

O `WorldContext` faz leitura explícita de dois adaptadores limitados: `NEXUS_RUNTIME.core` e `NEXUS_RUNTIME.story`. Também injeta `THREE`, `KX`, `window`, `document`, `EventBus`, `RoadNetwork` e `VehicleRegistry`. O proxy encaminha setters dos hooks `liveTick`, `npcTick`, `npcInit` e estado de movimento permitido; uma tentativa de criar dependência sem contrato lança `TypeError`.

Isso é uma fronteira de transição: o core/story permanecem scripts clássicos porque várias rotinas do jogo compartilham bindings lexicais. Os builders de distrito não precisam mais ser carregados no mesmo escopo clássico.

## RoadNetwork e tráfego

`RoadNetwork` gera pontos arredondados e tangentes unitárias a partir dos vértices dos anéis. `districts-and-transit.js` registra `cw`, `ccw`, `r2`, `r3`, `ring`, `market`, `industry` e `under`; os carros guardam as referências às rotas e `TrafficSystem` continua responsável por atualizar suas posições e velocidades.

O `RoadNetwork` não constrói meshes das estradas; a geometria visual continua no builder do distrito. Isso mantém a malha lógica e sua renderização separadas.

## VehicleRegistry

Cada distrito registra seus veículos no registry e guarda as funções de remoção retornadas por `registerMany()`. Central City registra a frota orbital; Districts & Transit registra tráfego terrestre e aéreo. O loader GLB consulta `getAssetRoots()`, não precisa concatenar globals independentes. No descarte de um distrito, seus veículos são removidos do registry.

## WorldBuilder e rollback

`buildStage()` aceita entradas com `path` (adaptador clássico) ou `build` (módulo nativo). Um estágio é transacional: caso uma construção falhe, os builders concluídos naquele estágio são descartados em ordem inversa. Builders de distrito devem ser síncronos e retornar função ou objeto `dispose()`.

## Engine, controles e interação (v6.4)

| Módulo | Responsabilidade | Contrato |
|---|---|---|
| `engine/renderer.js` | WebGLRenderer, sizing, quality, composer e render | `attachCamera`, `setQuality`, `setComposer`, `render`, `dispose` |
| `engine/camera-controller.js` | Câmera de terceira pessoa, input e obstrução | `rotate`, `rotateAxes`, `update`, `setPosition`, `dispose` |
| `entities/player/player-controller.js` | Locomoção, gravidade, colisões, rig animation | `update`, `resolveCollisions`, `teleport`, `dispose` |
| `core/input-manager.js` | Teclado, remapeamento, pointer lock, gamepad e toque | `install`, `setBindings`, `setKey`, `update`, `dispose` |
| `systems/audio/audio-manager.js` | WebAudio, volumes, efeitos, música e listener | `initialize`, `beep`, `hum`, `startMusic`, `updateListener`, `dispose` |
| `systems/interaction/interaction-system.js` | Registro e ativação de interações por proximidade | `add`, `remove`, `update`, `interact`, `dispose` |

`main.js` injeta os serviços e referências do runtime. O renderer e o áudio são criados antes do runtime clássico; player, câmera, input e interações são ligados depois que o core cria cena, rig, câmera, teclas e interações iniciais. O antigo rig do jogador permanece como asset e recebe animação pelo `PlayerController`. A variável global `focus` é temporariamente sincronizada com o foco do `InteractionSystem` para a animação de interação do rig antigo continuar funcionando.

O `InputManager` combina estados por fonte (teclado, gamepad e toque), para que soltar um controle não cancele outro que ainda esteja pressionado. O remapeamento valida conflitos entre ações. O áudio e o renderer podem ser descartados de forma explícita.

## Adaptadores restantes

O bootstrap carrega sete arquivos clássicos:

- `legacy/core/00-engine-and-core.js`
- `legacy/core/01-story-and-interactions.js`
- `legacy/systems/04-gameplay-systems.js`
- `legacy/systems/05-traffic-and-materials.js`
- `legacy/systems/10-vehicle-fleet.js`
- `legacy/entities/11-robot-characters.js`
- `legacy/world/02-kenney-props.js`

Eles preservam o runtime atual e os assets incorporados. Os seis antigos builders de distrito foram removidos da pasta `src/legacy/world` e arquivados em `docs/archive` como referência, não sendo carregados.

## Validação

```bash
npm run check
npm test
npm run build
npm run start
```

Os 22 testes cobrem storage, Event Bus, dados, QuestSystem, NPCManager, TrafficSystem, WorldBuilder (legado e nativo), GameEngine, RoadNetwork, VehicleRegistry, WorldContext, descarte condicional de `DistrictScope`, Renderer, CameraController, PlayerController, InputManager (incluindo fontes concorrentes, gamepad e remapeamento), AudioManager e InteractionSystem. A validação visual WebGL e de performance precisa ser feita em navegador com aceleração gráfica.

## Próximas migrações

1. Separar o `CoreRuntime` ainda clássico em estado de jogo, UI de pause/terminal e ciclo de atualização.
2. Migrar o rig/factory de robôs e os adapters de assets para APIs ES com ciclo de vida explícito.
3. Extrair a construção visual das estradas para `RoadGeometryBuilder`, separada do grafo lógico `RoadNetwork`.
4. Transformar os últimos callbacks globais de story/NPC em registros e eventos declarativos.
5. Remover os sete adapters restantes e o `legacy-loader` quando nenhum binding lexical compartilhado depender deles.
