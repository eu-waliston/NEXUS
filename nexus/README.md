# NEXUS — Night City v6.7.4

Mundo aberto cyberpunk em terceira pessoa, construído com Three.js e JavaScript ES Modules nativos.

A v6.7 introduz a arquitetura **Resource & Lifecycle**: gerenciamento compartilhado de recursos GPU, pools reutilizáveis para entidades, streaming de distritos e NPCs por distância e telemetria de desempenho.

## Executar

Requisito: Node.js 18 ou superior. Não há dependências npm obrigatórias.

```bash
npm run check
npm test
npm run build
npm run start
```

Abra `http://localhost:3000/`. Para usar outra porta:

```bash
PORT=3001 npm run start
```

## Arquitetura v6.7

### Resource lifecycle

- `src/systems/lifecycle/resource-manager.js`: leases com contagem de referências e proprietários. Geometrias, materiais, texturas, render targets e skeleton resources só são liberados quando o último lease termina.
- `src/systems/lifecycle/object-pool.js`: pool genérico com `create`, `reset`, `destroy` e limite de objetos ociosos por chave.
- `src/world/district-scope.js`: cada distrito registra objetos de cena, leases, colisores, interações, callbacks de update, timers e nós DOM que pertencem à região.
- `src/assets/runtime/asset-registry.js`: cache de GLTF, deduplicação de requisições pendentes, clones e ownership do asset fonte.

### Entidades reutilizáveis

- `src/entities/robots/robot-rig-factory.js`: reutiliza NPCs por variante visual; o limite do bootstrap é de dois NPCs ociosos por variante. A instância retém seus recursos enquanto estiver ativa ou no pool.
- `src/entities/vehicles/vehicle-registry.js`: registra veículos por categoria e usa `ObjectPool` para registros removidos e posteriormente reutilizados.
- `src/entities/vehicles/vehicle-asset-loader.js`: invalida montagens GLB assíncronas quando um registro é removido/reciclado, desmonta o modelo e libera seu lease.
- `src/systems/npc/npc-manager.js`: ativa personagens e rotas próximas, remove interações/colisores ao afastar-se e devolve os rigs ao pool.

### Streaming de distritos

`src/systems/lifecycle/district-streamer.js` aplica raio de carga/descarga com histerese. `primeAsync()` carrega as regiões próximas ao spawn cedendo o controle ao navegador entre regiões; durante o jogo, no máximo uma transição de região é processada por tick no bootstrap.

| Região | Builders streamed | Carga | Descarga |
|---|---|---:|---:|
| Central City | `central-city` | 165 m | 225 m |
| Kenney Props | `kenney-props` | 145 m | 205 m |
| Plaza & Crossings | `plaza-and-crossings` | 170 m | 230 m |
| Submundo | `underworld-foundation`, `underworld` | 210 m | 270 m |

O Submundo agora é construído em `underworld-foundation.js` e `underworld.js`, carregados como uma única região. A geometria da sua fundação não fica mais embutida em `expanded-world.js`.

**Parte do mundo permanece persistente de propósito:** `expanded-world`, `districts-and-transit` e `ambient-landscape` formam a espinha dorsal visual/viária. Manter as vias principais carregadas impede que o asfalto desapareça sob os veículos enquanto as construções e props locais são carregados/descarregados.

### Streaming de NPCs

O `NPCManager` usa raio ativo de 165 m e raio de descarga de 225 m. A cada 0,75 s verifica perfis e rotas; no máximo quatro novos registros são ativados por atualização de streaming. Ao descarregar, remove colisores, interações e referências do mundo antes de devolver o robô ao pool.

### Telemetria

`src/systems/performance/performance-monitor.js` publica amostras pelo EventBus (`performance:sample`) com FPS, tempo médio e p95 de frame, contagens do renderer, estimativa dos recursos gerenciados, cache de assets, pools, NPCs e regiões streamed. `performance.memory.usedJSHeapSize` é opcional e só aparece quando o navegador disponibiliza essa API.

As estimativas em bytes do ResourceManager são aproximadas: buffer attributes são contados pelo tamanho dos arrays e texturas por largura × altura × 4. Não representam a memória física total do driver/GPU.

## Estrutura principal

```text
nexus/
├── public/
│   ├── index.html
│   ├── vendor/
│   └── src/
│       ├── assets/runtime/
│       ├── core/ engine/ entities/
│       ├── systems/
│       │   ├── lifecycle/
│       │   ├── npc/ quests/ traffic/
│       │   └── performance/ persistence/ audio/ interaction/
│       ├── ui/ data/ config/ styles/
│       └── world/
│           ├── districts/
│           ├── builders/
│           └── district-scope.js
├── docs/
├── scripts/
├── tests/
├── package.json
└── server.js
```

## Eventos úteis

- `resources:disposed`
- `pool:acquired`, `pool:released`, `pool:reused`, `pool:created`
- `stream:primed`, `stream:district-loaded`, `stream:district-unloaded`, `stream:district-error`
- `npcs:stream-updated`, `npc:spawned`, `npc:unloaded`
- `performance:sample`

## Validação e limites conhecidos

`npm run check` valida sintaxe, imports locais, builders registrados e contratos da arquitetura. `npm test` executa os testes unitários/integrados dos sistemas sem depender de WebGL real.

A automação deste pacote não substitui uma sessão visual de navegador com WebGL. Recomenda-se conferir a entrada/saída do Submundo, transições de distrito, tráfego nas bordas e a telemetria em uma máquina de destino. Os GLBs de veículos dependem das URLs externas configuradas no `VehicleAssetLoader`; mantenha conexão ativa para carregá-los.

## Hotfix 6.7.1

A versão 6.7.1 corrige o identificador `inter` não declarado no minimapa e inclui mapas procedurais locais para todas as texturas externas referenciadas pelos GLBs do Kenney Retro Urban Kit. As imagens ficam em `public/Textures/` e evitam as respostas 404 observadas na v6.7.0. Consulte `docs/CHANGELOG-v6.7.2.md`.


## Hotfix 6.7.2 — Boot flow

A v6.7.2 separa a ação do botão Entrar na Cidade do InputManager, usando `BootController` com delegação de clique; o botão permanece oculto e desabilitado até `GameEngine.start()` confirmar a prontidão, com tratamento explícito de falha. `CoreRuntime.startGame()` agora prioriza a transição visual e isola falhas não críticas de áudio/Pointer Lock. O InputManager só pausa quando perde uma captura de Pointer Lock previamente ativa.


## Hotfix 6.7.3 — Boot & Rendering Optimization

A v6.7.3 mantém a cena inicial animada, mas adia a simulação de gameplay até a partida começar. A chuva só atualiza partículas durante a partida ativa, os callbacks de tráfego/NPCs/distritos ficam suspensos no boot e enquanto o jogo está pausado, e os reflexos do asfalto usam um cubemap neon estático em vez de seis renderizações adicionais da cidade. A seleção automática de qualidade agora considera GPU e memória disponíveis, usa qualidade conservadora em Intel HD/Mesa e limita o DPR máximo automático.

## Hotfix 6.7.4 — Cooperative Boot & Frame Pacing

A v6.7.4 inicia o loop de renderização assim que o CoreRuntime e os controles essenciais estão prontos, mantendo o botão de entrada bloqueado até a cidade terminar de carregar. Os builders persistentes, os props do personagem e as regiões próximas ao spawn agora cedem o controle ao navegador entre etapas, permitindo que a tela de boot continue sendo atualizada. O spawn inicial de NPCs é adiado e distribuído em lotes depois do início da partida. No menu e durante pausa, o runtime limita a atualização/renderização a 30 FPS e evita Raycaster repetido da câmera estática. O renderer usa contexto sem multisampling e preferência de baixo consumo; o perfil alto também limita DPR e chuva.
