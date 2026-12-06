# NEXUS v6.5.0 — Remoção dos adaptadores e dependências globais

## CoreRuntime
- Consolidado como factory ES Module com estado privado e APIs de core/story separadas.
- Capacidades de browser (window/document) passaram a ser dependências obrigatórias injetadas.
- Ciclo de atualização e tarefas continuam sob registro explícito; GameEngine permanece único proprietário do RAF.

## Rig robótico
- RobotRigFactory não instancia GLTFLoader diretamente.
- O modelo customizado `models/player-character.glb` é resolvido pela URL injetada e carregado via AssetRegistry.
- Modelo customizado só é aceito quando inclui animações mínimas idle e walk; caso contrário usa KB.Character.
- Jogador e NPCs compartilham template, mas mantêm mixers independentes e descarte controlado.

## Assets
- AssetRegistry recebe fetch explicitamente, deduplica cache e promises pendentes, oferece carregamento opcional e descarte de geometria/material/textura.
- Testes específicos cobrem cache, clone, CORS, 404 opcional e descarte.

## Callbacks e contexto
- WorldContext não expõe `window`, não usa Proxy e recebe ImageCtor como capacidade específica.
- Dependências implícitas de `globalThis` foram removidas dos módulos ativos.
- Listeners de debug/pagehide são nomeados e removidos por seus proprietários.
- Nenhum callback ou serviço customizado é publicado em propriedades globais.

## Legado
- Sete adaptadores ativos da v6.4 foram removidos do caminho de execução.
- Arquivos históricos continuam preservados em `docs/archive/`, fora da pasta pública e sem carregamento pelo jogo.
- NPCManager agora remove do array compartilhado também os walkers criados via cópia de dados.

## Validação
- 26 testes automatizados aprovados.
- `npm run check` e `npm run build` aprovados.
- 41 módulos JavaScript ativos verificados.
- Teste visual WebGL permanece necessário em navegador com aceleração gráfica.
