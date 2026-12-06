# Arquitetura NEXUS v6.7.0 — Resource & Lifecycle

## Objetivo

A v6.7 padroniza ownership e ciclo de vida de objetos 3D, reduz alocações repetidas com pools, carrega detalhes de distritos sob demanda e descarrega NPCs/regiões distantes. A prioridade é impedir vazamentos, evitar descarte prematuro de recursos compartilhados e limitar o custo de construção/destruição durante a movimentação.

## 1. ResourceManager

`systems/lifecycle/resource-manager.js` mantém um registro por objeto de recurso e um conjunto de leases. Cada lease identifica um proprietário e retém referências a geometrias, materiais, texturas, render targets e skeleton resources.

### Contrato

- `retainResource(resource, owner)` retém um recurso e retorna uma função de release.
- `retainObjectTree(root, owner)` percorre uma hierarquia Three.js e retém todos os recursos detectados.
- `releaseOwner(owner)` libera leases associados a um proprietário.
- `getStats()` informa recursos rastreados, leases, proprietários, tipos, bytes estimados e total de descarte.
- `dispose()` libera todos os leases remanescentes.

O recurso só recebe `dispose()` quando a contagem de referências chega a zero. Isso protege recursos compartilhados entre clones/entidades. As estimativas de memória são aproximações: atributos/index de geometrias usam `byteLength`; texturas usam largura × altura × 4 quando a imagem expõe dimensões. O driver pode alocar mais memória do que essa estimativa.

## 2. ObjectPool e entidades

`systems/lifecycle/object-pool.js` é um pool genérico indexado por chave. Ele aceita `create`, `reset` e `destroy`, limita o número ocioso por chave e expõe métricas de criação, reuso, release e descarte.

### Robôs

`entities/robots/robot-rig-factory.js` mantém NPCs por variante (paleta/acessório). O bootstrap define `maxPooledNPCsPerVariant: 2`. NPC liberado para o pool fica invisível, sai da cena e para suas animações; seus leases permanecem retidos enquanto a instância estiver ociosa. Ao exceder o limite ou encerrar o factory, a instância e seus leases são destruídos.

### Veículos

`entities/vehicles/vehicle-registry.js` mantém registros por categoria em pools. `VehicleAssetLoader` ouve eventos de registro/desregistro, monta o GLB na raiz do veículo e desmonta o modelo quando o registro sai do mundo. Um contador de geração invalida respostas assíncronas atrasadas para impedir que um GLB termine de carregar em uma raiz já reciclada para outro veículo.

### NPCManager

`systems/npc/npc-manager.js` considera a posição do jogador e mantém NPCs estáticos e pedestres de rotas próximos. Configuração do bootstrap:

- raio de ativação: 165 m;
- raio de descarga: 225 m;
- intervalo de verificação: 0,75 s;
- limite: quatro novas ativações por atualização de streaming.

Ao descarregar uma entidade, o manager remove colisores e interações, remove a referência de `npcInstances` e chama o `dispose()` do rig, que devolve a instância ao pool.

## 3. AssetRegistry e ownership de assets

`assets/runtime/asset-registry.js` compartilha carregamentos GLTF embarcados/remotos e deduplica operações pendentes. O cache mantém um lease dos recursos da cena-fonte. Clones têm ownership adicional no consumidor. Assim, desmontar um clone não libera geometrias/texturas ainda referenciadas pelo asset cache ou por outras entidades.

O carregador de veículos trabalha com CORS para URLs HTTP(S). Falhas de rede são reportadas por eventos e o veículo é ocultado em vez de mostrar um fallback geométrico simplificado.

## 4. DistrictScope

`world/district-scope.js` marca o baseline da cena e das coleções de colisores/interações no momento em que um distrito começa a ser construído. Depois da construção, `capture()` retém os recursos dos novos objetos de cena.

No `dispose()`:

1. executa callbacks/disposers registrados em ordem inversa;
2. remove raízes de cena criadas pelo distrito;
3. remove entradas novas de colisão e interação;
4. remove nós DOM adicionados ao body depois do baseline;
5. libera os leases dos recursos rastreados;
6. emite `district:disposed`.

Cada builder deve registrar explicitamente timers, callbacks e entidades que precisem de encerramento além da remoção dos objetos de cena.

## 5. DistrictStreamer e WorldBuilder

`systems/lifecycle/district-streamer.js` decide quando carregar/descarregar regiões conforme a distância do jogador. Usa dois raios (load/unload) para evitar alternância rápida nos limites. `prime()` carrega todas as regiões próximas ao spawn antes do primeiro frame. O bootstrap processa no máximo uma transição de região por tick.

O `WorldBuilder` mantém o registro de builders ES Modules e suas funções de descarte. Se um conjunto de builders de uma região falhar no meio do carregamento, o streamer descarta em ordem inversa os builders que acabou de construir (rollback).

### Regiões configuradas

| Região | Centro X/Z | Builders | Load | Unload |
|---|---:|---|---:|---:|
| Central City | 0 / 0 | `central-city` | 165 m | 225 m |
| Kenney Props | 0 / 0 | `kenney-props` | 145 m | 205 m |
| Plaza & Crossings | 0 / 0 | `plaza-and-crossings` | 170 m | 230 m |
| Submundo | 400 / 0 | `underworld-foundation`, `underworld` | 210 m | 270 m |

### Camada persistente

`expanded-world`, `districts-and-transit` e `ambient-landscape` são construídos antes de iniciar o streamer e permanecem carregados. Eles formam a espinha dorsal de estradas, conectividade e cenário de escala urbana. A malha viária é intencionalmente persistente: descarregá-la durante uma viagem poderia fazer a superfície da rua desaparecer sob o carro.

Os detalhes localizados (props, estruturas de distritos, passagens e cruzamentos) são streamed separadamente. O Submundo foi extraído da antiga `expanded-world.js` para `districts/underworld-foundation.js`; sua fundação e seu overlay (`underworld.js`) são construídos/destruídos como uma única região.

O módulo da fundação considera o Submundo como o volume `300 < x < 500` e `|z| < 100` ao aplicar/restaurar ambiente subterrâneo. Ao sair dessa área, o ambiente da superfície é restaurado; o disposer também trata o caso de descarte durante uma transição.

## 6. PerformanceMonitor

`systems/performance/performance-monitor.js` coleta amostras e emite `performance:sample` com:

- FPS estimado e tempo médio/p95 de frame;
- geometrias/texturas reportadas por `renderer.info.memory`;
- draw calls e triângulos reportados por `renderer.info.render`;
- leases e bytes estimados do ResourceManager;
- contagem de assets cacheados/pendentes;
- categorias/pools de veículos;
- NPCs ativos/pendentes e totais de spawn/unload;
- status de regiões streamed;
- heap JS quando `performance.memory.usedJSHeapSize` é exposto pelo navegador.

A API `performance.memory` não é padronizada e pode retornar `null`. `renderer.info` reporta contagens do Three.js, não o total exato da memória no driver.

## 7. Ordem de inicialização e descarte

O bootstrap `main.js` cria managers (EventBus, ResourceManager, AssetRegistry, registries e factories), instancia Core/Gameplay, constrói o backbone persistente, instala NPC/tráfego, executa `DistrictStreamer.prime()`, instala o monitor de performance e só então inicia o GameEngine.

No encerramento, o engine para primeiro; managers e builders são descartados; carregadores soltam leases e pools; AssetRegistry libera o cache-fonte; Renderer e ResourceManager encerram por último. O descarte é idempotente nos serviços principais.

## 8. Testes e critérios

- referências compartilhadas sobrevivem ao release de um proprietário e são descartadas no último release;
- owners podem liberar leases em lote;
- pools reutilizam, resetam, limitam ociosos e destroem o excesso;
- registros de veículos voltam ao pool sem deixar GLB montado;
- DistrictStreamer usa histerese, prime e rollback;
- NPCManager remove colisores/interações quando descarrega pedestres;
- PerformanceMonitor reporta frame, renderer, memória estimada e streaming;
- todos os imports relativos resolvem e builders de distrito exportam `build(context)`.

Comandos: `npm run check`, `npm test`, `npm run build`. Os testes são executados sem um contexto WebGL real. A inspeção visual no navegador continua necessária para validar aparência, transições e comportamento sob tráfego.

## Hotfix 6.7.1 — Assets e minimapa

Os GLBs da família Kenney Urban Kit referenciam imagens externas relativas em `Textures/`. Esses arquivos agora são publicados em `public/Textures/`, com mapas procedurais locais. `GameplayRuntime` consome o array `interactions` exposto pelo CoreRuntime para renderizar marcadores no minimapa.


## Hotfix 6.7.2 — BootController

O fluxo de entrada não pertence ao `InputManager`: `BootController` recebe o documento, estado de prontidão, função de start e callback de erro por injeção. O botão só é habilitado depois de a GameEngine iniciar. A rotina `CoreRuntime.startGame()` faz a transição de interface antes de inicializar capacidades opcionais. O `InputManager` só pausa na transição de Pointer Lock ativo para inativo, não na primeira tentativa recusada.
