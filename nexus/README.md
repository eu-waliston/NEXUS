# NEXUS — Night City v6.4.0

> Mundo aberto cyberpunk em terceira pessoa. A v6.4 extrai PlayerController, CameraController, Renderer, InputManager, AudioManager e InteractionSystem para ES Modules com dependências explícitas, preservando adaptadores de compatibilidade para o runtime existente.

## Executar localmente

Requisitos: Node.js 18+ e navegador com suporte a WebGL.

```bash
npm run start
# http://localhost:3000/

# Se a porta 3000 já estiver ocupada:
PORT=3001 npm run start
```

Não há dependências npm obrigatórias para execução. O servidor local usa APIs nativas do Node.js.

## Desenvolvimento

```bash
npm run check  # sintaxe, imports, módulos ativos e fronteira legada
npm test       # testes unitários de controllers, sistemas e contratos
npm run build  # validação estática antes da publicação
```

## Estrutura

```text
nexus/
├── public/
│   ├── index.html
│   ├── vendor/                    # Three.js, GLTFLoader e pós-processamento
│   └── src/
│       ├── main.js                # composição e bootstrap v6.4
│       ├── core/                  # EventBus, WorldContext, InputManager e loader
│       ├── engine/                # Renderer, CameraController e GameEngine
│       ├── world/
│       │   ├── world-builder.js   # registro, estágios, rollback e dispose
│       │   ├── road-network.js    # rotas suavizadas
│       │   └── districts/         # seis builders ES Modules
│       ├── entities/
│       │   ├── player/            # PlayerController e rig atual
│       │   └── vehicles/          # VehicleRegistry
│       ├── systems/
│       │   ├── quests/            # progresso, objetivos e recompensas
│       │   ├── npc/               # população, diálogos e percursos
│       │   ├── traffic/           # tráfego terrestre e aéreo
│       │   ├── audio/             # AudioManager e áudio espacial
│       │   ├── interaction/       # InteractionSystem e proximidade
│       │   └── persistence/       # adaptador localStorage
│       ├── data/                  # missões, NPCs, props e assets
│       ├── assets/                # registries de assets incorporados
│       ├── config/                # perfis de qualidade
│       ├── styles/                # CSS externo
│       └── legacy/                # sete adaptadores temporários
├── tests/                         # testes unitários dos módulos e contratos
├── scripts/                       # checagens e tarefas de desenvolvimento
├── docs/                          # arquitetura, migração e snapshots históricos
├── server.js
└── package.json
```

## Engine e controllers (v6.4)

- **PlayerController:** movimentação, gravidade, salto, colisores e animação do rig de jogador existente.
- **CameraController:** câmera em terceira pessoa, rotação por mouse/toque/gamepad, obstruções, intro e FOV de corrida.
- **Renderer:** instância WebGL, redimensionamento, perfis de qualidade, composer e saída final.
- **InputManager:** teclado, remapeamento com verificação de conflito, pointer lock, gamepad e controles de toque. Mantém o estado das teclas por origem para evitar que um dispositivo solte uma tecla ainda pressionada por outro.
- **AudioManager:** ciclo de vida WebAudio, volumes, efeitos sintetizados, trilha procedural e listener espacial.
- **InteractionSystem:** registro de interações, proximidade, foco, marcadores, prompt, ativação e descarte.

O bootstrap cria Renderer e AudioManager antes do core legado. PlayerController, CameraController, InputManager e InteractionSystem são ligados após a criação da cena, câmera, rig, teclas e interações iniciais. A instância do InputManager é preservada após `install()` e exposta ao loop, aos adaptadores de gameplay e ao objeto `NEXUS_MODULES`.

## Sistemas e módulos

- **WorldContext:** fachada de dependências para builders, com getters/setters explícitos do runtime e serviços injetados. Novas dependências implícitas são rejeitadas.
- **WorldBuilder:** registra módulos nativos e adaptadores antigos, constrói estágios em ordem e faz rollback do estágio se um builder falhar.
- **District builders:** Central City, Expanded World, Districts & Transit, Underworld, Plaza & Crossings e Ambient Landscape exportam `build(context)` e retornam descarte.
- **RoadNetwork:** cria rotas fechadas suavizadas, valida vértices e administra o ciclo de vida dos dados das rotas.
- **VehicleRegistry:** classifica veículos por distrito/categoria, remove duplicações e permite que cada distrito descarte seus próprios registros.
- **QuestSystem:** estado, progresso, marcadores, recompensas, reset e eventos de missões secundárias.
- **NPCManager:** criação dos NPCs adicionais, diálogos, rotas de pedestres, atualização e descarte. Os habitantes dos distritos ainda utilizam a factory de robôs herdada por meio de uma ponte de callback.
- **TrafficSystem:** atualização de tráfego terrestre e aéreo, obstáculos/pedestres, desaceleração, colisão com jogador e sinalização de viaturas. As rotas são descritas pelo `RoadNetwork`.
- **GameEngine:** ciclo `requestAnimationFrame`, start/stop/dispose e tratamento de erros. A atualização/renderização de cena ainda passa pelo adaptador de runtime do core.

## Fronteira temporária de compatibilidade

A v6.4 mantém sete scripts clássicos: dois de core/story, dois de sistemas, dois de entidades e um adaptador de assets Kenney. Os seis antigos builders de distrito não são mais carregados. Seus snapshots foram movidos para `docs/archive/legacy-district-builders/` apenas como referência histórica.

Os adaptadores restantes continuam em `public/src/legacy/` e são carregados em ordem determinística por `legacy-loader.js`, porque seus bindings lexicais ainda são compartilhados entre core, story, tráfego e character factory. Os builders nativos não acessam esses bindings diretamente: recebem `WorldContext`.

Para código novo: usar ES Modules, dependências injetadas, dados separados e `dispose()` para listeners, objetos de cena, callbacks, rotas ou entidades registradas.

## Compatibilidade de saves

O adaptador de persistência mantém a separação entre dados da campanha e preferências do usuário. A v6.4 não altera deliberadamente as chaves existentes de save. Faça backup do progresso local antes de testar alterações extensas.

## Assets e licenças

Modelos e texturas incorporados estão organizados em `public/src/assets/`; bibliotecas locais ficam em `public/vendor/`. Os veículos GLB adicionais ainda podem depender de CDN e conexão com a internet. Consulte `CREDITS.md`.

## Publicação

`vercel.json` publica a pasta `public/` como site estático. `public/index.html` importa `src/main.js` como ES Module.

## Validação

`npm run check`, `npm test` e `npm run build` verificam sintaxe, imports, contratos dos módulos e testes isolados. A inspeção visual de WebGL, colisões, animações e desempenho final continua dependendo de execução em navegador com aceleração gráfica.
