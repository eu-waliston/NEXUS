# Changelog — NEXUS v6.7.3

## Boot & Rendering Optimization

- Mantém a cena inicial e suas animações ambientais, mas executa callbacks de gameplay somente quando a partida está ativa.
- Suspende a atualização das partículas de chuva antes do início e durante pausa/terminal, reduzindo trabalho por frame.
- Suspende tráfego, atualização de NPCs, streaming dinâmico e demais callbacks registrados enquanto a partida não está ativa.
- Substitui o `CubeCamera.update()` síncrono por um cubemap neon estático de 32×32, evitando seis renderizações adicionais de toda a cena.
- Restaura reflexos sutis nos materiais de asfalto molhado e descarta o cubemap no ciclo de vida do GameplayRuntime.
- Seleciona qualidade automática com base em GPU, memória, número de núcleos e tipo de dispositivo; Intel HD/Mesa e renderizadores por software recebem perfil baixo.
- Reduz a carga dos perfis gráficos e limita o DPR automático máximo a 1.5.

## Validação

- `npm test`
- `npm run build`
- Verificação estática para impedir regressão de `CubeCamera` no GameplayRuntime.

A renderização e o desempenho visual em hardware real ainda precisam ser confirmados no equipamento-alvo.
