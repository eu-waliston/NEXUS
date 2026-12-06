# Changelog — NEXUS v6.7.2

## Correção do início da partida

- Adicionado `BootController`, responsável pelo clique delegado no botão `ENTRAR NA CIDADE`.
- O botão permanece oculto e desabilitado enquanto os distritos, assets essenciais e GameEngine são preparados; o CoreRuntime não o revela prematuramente.
- `main.js` revela e habilita o botão somente após `GameEngine.start()` confirmar o loop de renderização.
- `InputManager` deixa de controlar a ação de boot; permanece responsável pelos controles durante a partida.
- `CoreRuntime.startGame()` esconde a tela de boot e mostra o HUD antes de inicializar áudio e Pointer Lock.
- Erros não críticos de áudio, notificação e Pointer Lock não impedem mais o início da partida.
- A perda de Pointer Lock só pausa o jogo quando houve uma captura anterior real; a primeira recusa do navegador é ignorada.
- Cobertura de regressão para cliques antes da prontidão, início bem-sucedido, falhas de início e Pointer Lock.

## Avisos GLTF

Os avisos de suporte parcial a `KHR_texture_transform` são emitidos pelo GLTFLoader e não são tratados como falha fatal. A v6.7.2 não os oculta: o mapeamento UV dos modelos poderá continuar parcialmente diferente, mas esses avisos não bloqueiam o BootController.

- O estado visual de carregamento foi reforçado com `aria-busy` e estilo de botão desabilitado; o contador de FPS identifica a versão `6.7.2`.
