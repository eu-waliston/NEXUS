# NEXUS v6.7.4 — Testes e validação

## Comandos

```bash
npm run check
npm test
npm run build
npm run start
```

`npm run build` executa a checagem estática do projeto. Não há compilação/bundling obrigatório: o navegador carrega ES Modules nativos.

## Verificação estática

`npm run check` verifica sintaxe dos arquivos JS, imports relativos, arquivos essenciais, builders nativos, versão `6.7.4`, ausência de adaptadores ativos e contratos de streaming/lifecycle.

## Suíte automatizada

A suíte `node --test` valida:

- AssetRegistry: cache, deduplicação, CORS, asset opcional ausente e liberação de recursos;
- Engine: Renderer, CameraController, PlayerController, InputManager, AudioManager e InteractionSystem;
- Core: LightingManager, EnvironmentBuilder, InitialEntitiesBuilder, NarrativeUI e composição do CoreRuntime;
- ResourceManager: contagem de referências, liberação por owner e estimativa de bytes;
- ObjectPool: criação, reset, reutilização, limite idle e destruição;
- VehicleRegistry: registro, pool por categoria e deduplicação;
- DistrictStreamer: histerese, `prime()` e rollback parcial quando um builder falha;
- PerformanceMonitor: FPS, p95, renderer, heap injetado, recursos e estado do streaming;
- Gameplay: storage, EventBus, perfis de qualidade e módulos data-only;
- Gameplay systems: QuestSystem, NPCManager (incluindo spawn/unload por distância), TrafficSystem, WorldBuilder e GameEngine;
- World: RoadNetwork, WorldContext sem Proxy/globals e DistrictScope;
- Robots: RobotRigFactory usando AssetRegistry e fallback embarcado;
- Hotfix 6.7.1: manifesto de texturas externas dos GLBs Kenney e regressão do minimapa usando `interactions` injetado.

A suíte atual contém 52 testes automatizados. A contagem exata é reportada pelo Node ao executar `npm test`.

## Checklist de navegador

Após iniciar o servidor, validar em uma sessão com WebGL habilitado:

1. Entrar no jogo e confirmar que Central City, Kenney Props e Plaza carregam antes da primeira apresentação do frame.
2. Circular pelo perímetro e confirmar que as ruas continuam visíveis durante a descarga de props/detalhes distantes.
3. Ir ao acesso do Submundo: confirmar que a fundação e o distrito aparecem juntos, sem um frame de terreno vazio.
4. Sair do Submundo e observar restauração de fog, intensidade de luz e chuva.
5. Afastar-se além do raio de descarga; confirmar remoção de estruturas, colisores e interações daquela região.
6. Reaproximar-se; confirmar reconstrução sem duplicação de objetos, NPCs ou interações.
7. Observar NPCs: spawn perto, unload longe e reuso de rigs sem animação ou posição residual.
8. Observar carros: GLBs montam quando carregam e desmontam quando registros são removidos/reciclados.
9. Abrir telemetria pelo evento `performance:sample`; conferir FPS, p95, contagens de renderer, memória estimada, pools e regiões.
10. Fazer várias viagens de ida/volta e verificar se as contagens de recursos ficam estáveis após cada ciclo de streaming.

## Limites de métricas

- Bytes do ResourceManager são estimativas de arrays de geometria e dimensões de imagem de textura; não equivalem à memória física usada pela GPU.
- `renderer.info.memory` e `renderer.info.render` são contadores do Three.js.
- `performance.memory` é uma API não padronizada; pode estar indisponível e então `heapBytes` será `null`.
- Testes unitários usam doubles/fakes de Three.js e não comprovam renderização visual ou estabilidade real do driver.

## Servidor

Por padrão, `npm run start` escuta na porta 3000. Se ocupada:

```bash
PORT=3001 npm run start
```

## Hotfix 6.7.1 — console reportado

- `GameplayRuntime` desenha os marcadores do minimapa a partir de `core.interactions` (a variável global/local `inter` não existia nesse módulo).
- As nove URIs de imagem externa encontradas nos GLBs do Kenney Retro Urban Kit possuem arquivos em `public/Textures/`: concrete, metal, metal_wall, planks, roof, signs, truck, truck_alien e wall.
- Os nove PNGs são mapas procedurais de substituição criados para este projeto; não são cópias dos bitmaps originais do pack.
- O projeto verifica as imagens referenciadas pelos GLBs embarcados e testa a existência dos arquivos correspondentes.


## v6.7.2 — Boot flow

- [ ] Botão permanece desabilitado enquanto `documentElement.dataset.nexusReady` não for `true`.
- [ ] Clique delegado em `#go` chama `CoreRuntime.startGame()` uma única vez.
- [ ] A tela de boot desaparece e o HUD aparece.
- [ ] Falha no áudio ou Pointer Lock não impede o início.
- [ ] Tentativa inicial de Pointer Lock recusada não pausa a partida.
- [ ] Perder Pointer Lock depois de uma captura válida pausa a partida.
- [ ] `BootController.dispose()` remove o listener delegado.


## v6.7.3 — Boot & Rendering Optimization

A suíte inclui testes para suspensão dos callbacks de gameplay antes do início e durante pausa, seleção automática conservadora de qualidade gráfica e cubemap de reflexos sem `CubeCamera`. Validação executada: `npm test` e `npm run build`.


## v6.7.4 — Cooperative Boot & Frame Pacing

- [ ] A engine começa a desenhar o boot antes da preparação opcional do personagem e dos distritos.
- [ ] O botão permanece desabilitado até os três builders persistentes e as regiões próximas ao spawn terminarem.
- [ ] A tela de boot continua atualizando durante cada etapa cooperativa de construção.
- [ ] Os NPCs não são instanciados no boot; aparecem em lotes após iniciar a partida.
- [ ] O menu e o jogo pausado ficam limitados a aproximadamente 30 FPS.
- [ ] O jogador consegue iniciar, pausar, retomar e circular entre Central City e Submundo sem perda de funcionalidades.
- [ ] Verificar FPS, p95, draw calls e memória do renderer na máquina com Intel HD/Mesa.
