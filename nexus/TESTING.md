# NEXUS v6.7.2 — checklist de regressão

## 1. Checagens automatizadas

```bash
npm run check
npm test
npm run build
```

- [ ] Todos os módulos JavaScript passam em `node --check`.
- [ ] Imports relativos de `public/src` resolvem.
- [ ] Não existem adaptadores ativos em `public/src`.
- [ ] Não existem callbacks customizados em `window` nem dependências implícitas de `globalThis`.
- [ ] WorldContext não usa Proxy nem expõe window.
- [ ] AssetRegistry deduplica loads, trata GLTF opcional e libera recursos.
- [ ] RobotRigFactory usa AssetRegistry para modelo customizado e fallback embarcado.
- [ ] NPCManager remove NPCs, colisores, interações e walkers do registry compartilhado.
- [ ] Os 43 testes automatizados passam.

## 2. Inicialização local

```bash
npm run start
# http://localhost:3000/
# Porta alternativa: PORT=3001 npm run start
```

- [ ] Tela inicial é exibida e o botão de entrada inicia o jogo.
- [ ] Console registra a arquitetura modular v6.7.2.
- [ ] Não há 404 em `src/main.js`, CSS ou módulos importados.
- [ ] Three.js, GLTFLoader e SkeletonUtils carregam normalmente.
- [ ] Ausência de `models/player-character.glb` usa o fallback `KB.Character` sem erro não tratado.
- [ ] O protagonista mantém animações idle, walk, run e interação quando disponíveis.

## 3. Core, controllers e ciclo de vida

- [ ] Há apenas um `requestAnimationFrame` ativo.
- [ ] Start, pause, resume e dispose funcionam.
- [ ] Renderer reage a resize e libera o contexto ao encerrar.
- [ ] CameraController mantém rotação, limites, obstrução e FOV.
- [ ] PlayerController mantém movimento, gravidade, salto e colisões.
- [ ] InputManager aceita teclado, mouse, gamepad e toque.
- [ ] Remapeamento rejeita teclas duplicadas e não deixa teclas presas.
- [ ] AudioManager inicializa após interação do usuário e libera timers/contexto.
- [ ] InteractionSystem atualiza foco, marcadores, prompt e ativações.
- [ ] Listeners de resize, pagehide, F3, input e pointer são removidos no dispose.

## 4. Rig e assets

- [ ] AssetRegistry reutiliza cache entre chamadas repetidas.
- [ ] Assets remotos usam CORS e base URL absoluta.
- [ ] Assets opcionais ausentes não interrompem a inicialização.
- [ ] Jogador e NPCs compartilham o template do rig, mas têm mixers próprios.
- [ ] Descartar NPC remove materiais específicos sem liberar geometrias compartilhadas prematuramente.
- [ ] Descartar AssetRegistry libera geometrias, materiais e texturas do cache.

## 5. Mundo e gameplay

- [ ] Os sete district builders executam em ordem e podem ser descartados.
- [ ] Um rollback de estágio remove somente recursos criados naquele estágio.
- [ ] RoadNetwork mantém rotas e tangentes válidas.
- [ ] VehicleRegistry evita duplicação e respeita descarte do distrito.
- [ ] QuestSystem mantém progresso, recompensas e marcadores.
- [ ] NPCManager cria NPCs uma única vez, move walkers e remove suas instâncias compartilhadas.
- [ ] TrafficSystem continua atualizando carros de rota, viaturas e veículos aéreos.
- [ ] Metrô, mercado, lojas, diálogos e transições continuam funcionais.

## 6. Persistência e Novo Jogo

1. Altere qualidade, sensibilidade, áudio e remapeamento de teclas.
2. Avance missão, colete item e mova o personagem.
3. Use Novo Jogo.
4. Confirme que campanha, inventário, missões e flags reiniciaram.
5. Confirme que as preferências gerais foram mantidas.
6. Recarregue e confirme que a campanha não foi restaurada pelo autosave anterior.

## 7. HTTP e assets

```bash
PORT=3001 npm run start
# em outro terminal:
curl -I http://localhost:3001/
curl -I http://localhost:3001/src/main.js
curl -I http://localhost:3001/src/core/core-runtime.js
curl -I http://localhost:3001/src/entities/robots/robot-rig-factory.js
curl -I http://localhost:3001/src/assets/runtime/asset-registry.js
curl -I http://localhost:3001/src/world/districts/districts-and-transit.js
curl -I http://localhost:3001/vendor/three.min.js
```

A automação valida sintaxe, contratos, imports e entrega HTTP. Inspeção visual WebGL, colisões e performance devem ser confirmadas no navegador com aceleração gráfica.

## 8. Componentes extraídos do CoreRuntime (v6.6.0)

- [ ] `LightingManager` cria/remova luzes e cancela timers de tempestade.
- [ ] `EnvironmentBuilder` cria terreno, grid, chuva, texturas e helpers geométricos.
- [ ] `EnvironmentBuilder.dispose()` remove objetos, colisores, occluders e texturas próprias.
- [ ] `InitialEntitiesBuilder` constrói o quarteirão inicial, player placeholder, drone, Kira e elevador.
- [ ] `InitialEntitiesBuilder.update()` anima núcleo, holograma, drone, tráfego aéreo e elevador.
- [ ] `NarrativeUI` controla toast, objetivo, terminal, descobertas e mapa sem variáveis globais.
- [ ] CoreRuntime não instancia mais geometria do cenário nem luzes; delega esses serviços aos componentes.
- [ ] Interações iniciais aguardam a injeção do `InteractionSystem` antes de criar marcadores.
- [ ] `npm test` deve aprovar os 32 testes automatizados.

## 9. Hotfix v6.7.2 — minimapa e texturas

- [ ] Abrir minimapa e confirmar que interações ativas são desenhadas sem `ReferenceError`.
- [ ] Confirmar que todas as texturas em `public/Textures/` carregam sem HTTP 404.
- [ ] Inspecionar props Kenney (bancos, lixeiras, barreiras e caminhões) e ajustar visualmente os UVs se necessário.
- [ ] Confirmar que os materiais mantêm textura ao entrar/sair de um distrito streamado.
- [ ] `npm run check` verifica referências externas dos GLBs contra os arquivos publicados.


## 10. Hotfix v6.7.2 — Boot flow

- [ ] Botão de boot permanece oculto/desabilitado durante a preparação da cidade.
- [ ] Botão aparece e habilita somente após `GameEngine.start()` confirmar o ciclo de renderização.
- [ ] Um clique inicia a partida, oculta `boot-ov` e revela `hud`.
- [ ] Recusa inicial do Pointer Lock não pausa a partida.
- [ ] Falha de `start()` reabilita o botão e apresenta a mensagem de erro.
