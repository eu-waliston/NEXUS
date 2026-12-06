# NEXUS v6.6.0 — CoreRuntime Component Extraction

## Novidades

- Extraído LightingManager para iluminação global e eventos de tempestade.
- Extraído EnvironmentBuilder para terreno, grid, chuva, texturas e helpers de geometria.
- Extraído InitialEntitiesBuilder para o quarteirão inicial, props, player placeholder, drone, Kira placeholder e elevador.
- Extraído NarrativeUI para toast, objetivo, terminal, mapa e descobertas.
- CoreRuntime agora atua como orquestrador e mantém a API compatível com os sistemas existentes.
- Registros iniciais de interação aguardam a injeção do InteractionSystem, removendo criação de geometria dentro do CoreRuntime.
- Descarte explícito de objetos, colisores, texturas, timers e listeners pertencentes aos quatro componentes.

## Compatibilidade

- Mantida a ordem de boot e os builders de distrito atuais.
- Mantidas as APIs de gameplay, StoryRuntime, persistência, áudio e interação.
- Versão do pacote: 6.6.0.

## Verificação

- Sintaxe e imports validados com `npm run check`.
- Testes de LightingManager, EnvironmentBuilder, InitialEntitiesBuilder, NarrativeUI e composição integrada do CoreRuntime incluídos (32/32 aprovados).
- Build estático validado com `npm run build`.
- Teste de navegador WebGL real permanece necessário.
