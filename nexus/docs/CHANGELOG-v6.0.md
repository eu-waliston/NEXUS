# NEXUS v6.0 — Modular Architecture

- Extraído CSS para `public/src/styles/main.css`.
- Extraídos os quatro registries de assets incorporados para módulos separados em `public/src/assets/`.
- Dividido o runtime de gameplay em 14 arquivos por domínio: core, mundo, sistemas e entidades.
- Criado bootstrap ES Module em `public/src/main.js` e carregador ordenado de compatibilidade.
- Extraídos dados de missões secundárias, diálogos/paletas de NPCs e posicionamento de props para módulos data-only.
- Extraída a persistência para `systems/persistence/storage.js`, preservando leitura de saves v5.0.1 e separação entre campanha e configurações.
- Adicionado event bus para comunicação desacoplada em sistemas novos.
- Adicionados `npm run check`, `npm test` e testes unitários dos módulos puros.
- Mantidos Three.js, GLTFLoader, assets, controles, mapa, missões, tráfego e publicação estática.
- Compatibilidade explícita: os módulos de runtime antigos ainda são scripts clássicos ordenados para preservar o escopo compartilhado; novas funcionalidades devem ser ES Modules nativos.
