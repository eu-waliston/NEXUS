# Changelog — NEXUS v6.7.0

## Resource & Lifecycle Architecture

### Gestão de recursos
- Introduzido ResourceManager com leases e contagem de referências por owner.
- Geometrias, materiais, texturas, render targets e recursos de skeleton são liberados após o último lease.
- AssetRegistry passou a manter lease do GLTF-fonte; consumidores podem manter leases independentes sobre clones.
- DistrictScope controla raízes de cena, recursos, colisores, interações, callbacks e nós DOM da região.

### Pools
- ObjectPool genérico com hooks de criação/reset/destruição e limite de ociosos por chave.
- RobotRigFactory reutiliza NPCs por variante visual, com limite de dois NPCs ociosos por variante no bootstrap.
- VehicleRegistry usa pools por categoria; VehicleAssetLoader desmonta assets e invalida carregamentos assíncronos de registros reciclados.

### Streaming
- DistrictStreamer usa raios distintos de carga/descarga, hysteresis, `prime()` antes do primeiro frame e rollback quando a construção falha.
- Central City, Kenney Props, Plaza & Crossings e Submundo carregam detalhes por região.
- Fundamento do Submundo extraído de `expanded-world.js` para `underworld-foundation.js`; fundação e overlay são streamados juntos.
- Estradas principais, backbone urbano e paisagem global permanecem persistentes para evitar desaparecimento da via durante a condução.
- NPCManager ativa perfis e pedestres próximos, removendo colisores/interações e devolvendo rigs ao pool ao afastar-se.

### Telemetria
- PerformanceMonitor publica FPS, média/p95 de frame, renderer.info, estimativas de recursos, pools, NPCs e regiões streamed.
- Heap JS é reportado apenas quando exposto pelo navegador.

### Correção complementar
- A detecção da área ambiental do Submundo usa limites X/Z da região, em vez de depender apenas de `x > 300`, para restaurar o clima ao sair pela lateral ou por teleporte.

### Validação
- `npm run check`, `npm test` e `npm run build`.
- 41 testes automatizados na suíte atual.
- A validação WebGL visual deve ser executada no navegador de destino.
