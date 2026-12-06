# NEXUS v5.0.1 — Hotfix de inicialização

## Correções

- Declaradas explicitamente as cores usadas pelo bloco isolado de paisagismo (`CY`, `MG`, `YE` e `RED`), eliminando `ReferenceError: MG is not defined`.
- O carregamento de `public/models/player-character.glb` agora é precedido por uma requisição `HEAD`. Quando o arquivo opcional não existe, o projeto carrega diretamente o robô Quaternius incorporado, sem produzir um `GET 404`.
- Mantido o fallback também para GLB inválido, incompatível ou com falha de rede.

## Compatibilidade

- Preserva a campanha, tráfego, missões, NPCs, metrô e os assets existentes da v5.0.
- Nenhum modelo de personagem externo é obrigatório.
