# Changelog — NEXUS v6.7.4

## Cooperative Boot & Frame Pacing

- Inicia `GameEngine` assim que CoreRuntime, PlayerController, CameraController e InputManager estão configurados; o botão continua desabilitado até o mundo inicial estar pronto.
- `WorldBuilder.buildStage()` aceita `yieldControl` e `onProgress`, liberando um frame do navegador entre builders persistentes.
- `DistrictStreamer.primeAsync()` prepara as regiões próximas ao spawn em etapas, sem executar todas as construções numa única tarefa longa.
- `RobotRigFactory` pode ceder o controle entre grupos de assets opcionais durante a montagem de props.
- `NPCManager` oferece `deferInitialSpawn`; o bootstrap usa essa opção e cria NPCs em pequenos lotes depois que a partida é iniciada.
- O menu e o estado pausado limitam o runtime a 30 FPS e evitam repetir Raycaster da câmera enquanto ela permanece estática.
- Renderer inicia sem multisampling, com preferência de baixo consumo e sem preservar o drawing buffer.
- Perfil alto reduz o limite de DPR para 1.25 e o máximo de partículas de chuva para 2.800.

## Validação automatizada

- `npm test`: 52 testes aprovados.
- `npm run build`: verificação estática executada após a atualização do validador para 6.7.4.
- A execução em navegador com Intel HD/Mesa ainda precisa ser confirmada no computador de destino; testes automatizados não medem FPS real nem validam o driver WebGL.
