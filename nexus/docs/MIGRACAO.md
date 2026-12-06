# Plano de migração NEXUS v6.3.0

## Concluído nesta etapa

1. Os seis construtores de distrito foram extraídos para módulos ES com `build(context)` e `dispose()`.
2. `WorldContext` agora injeta dependências do core/story, assets, Event Bus, RoadNetwork e VehicleRegistry.
3. `RoadNetwork` passou a gerar e armazenar rotas suavizadas com tangentes e descarte individual.
4. `VehicleRegistry` centraliza as raízes dos veículos GLB por categoria e fornece funções de remoção para cada distrito.
5. `WorldBuilder` aceita builders nativos e adaptadores, executa estágios transacionais e faz rollback em caso de falha.
6. Os seis scripts de distrito antigos foram retirados da pasta de runtime e preservados em `docs/archive` apenas para comparação.
7. O bootstrap foi reduzido a sete adaptadores clássicos: core/story, sistemas básicos, frota/personagem e props Kenney.

## Próximas etapas recomendadas

1. **RoadGeometryBuilder:** extrair os meshes de pavimento, curvas, guias e marcações da malha lógica `RoadNetwork`.
2. **Player/Camera/Renderer:** mover o runtime restante de `00-engine-and-core.js` para módulos ES com serviços injetados.
3. **NPC population:** substituir callbacks globais de construção de distritos por perfis declarativos consumidos pelo `NPCManager`.
4. **UI/interaction:** extrair HUD, menu, mapa, terminal e interação do script de core.
5. **Audio/Weather:** modularizar áudio, clima, ciclo de noite, chuva, neblina e pós-processamento.
6. **Legacy removal:** remover `legacy-loader.js` somente quando core/story, frota e personagem não dependerem mais do escopo clássico.

## Regras

- Todo módulo novo deve ter export explícito e dependências injetadas.
- Sistemas com listeners, objetos de cena ou recursos devem fornecer `dispose()`.
- Dados estáticos permanecem separados da lógica.
- Não remover adapter legado até que regressão e execução do jogo estejam aprovadas.
- Não introduzir TypeScript ou bundler sem necessidade comprovada.
