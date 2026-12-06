# NEXUS v6.3.0 — World modularization

## Added
- WorldContext como fronteira explícita entre builders nativos e runtime compatível.
- Seis district builders nativos com `build(context)` e descarte próprio.
- RoadNetwork para criação e ciclo de vida de rotas suavizadas.
- VehicleRegistry para catálogo, deduplicação e descarte de veículos GLB.
- WorldBuilder com suporte a módulos ES e rollback de estágio.
- Snapshots dos antigos builders clássicos preservados em `docs/archive`.

## Changed
- Bootstrap reduzido para sete adaptadores de compatibilidade ativos.
- Frota GLB agora obtém as raízes por VehicleRegistry.
- Registro de rotas e veículos passa a pertencer ao lifecycle do distrito responsável.
- API de runtime foi ampliada com getters/setters explícitos usados por builders.

## Validation
- `npm run check`
- `npm test`
- `npm run build`
- HTTP smoke test dos arquivos de entrada e módulos principais.

A inspeção visual WebGL deve ser feita no navegador local com aceleração gráfica.

## Lifecycle hardening
- Cada builder de distrito usa `DistrictScope` para rastrear objetos de cena, colisores, occluders, interações, callbacks e globals explicitamente declaradas.
- `DistrictScope.captureGlobals()` marca a propriedade dos hooks/globals ao final da construção e só restaura valores que continuam pertencendo ao distrito; evita sobrescrever integrações posteriores.
- Teste de regressão cobre descarte de objetos e callbacks com troca de propriedade por outro sistema.
- Suíte ampliada para 16 testes automatizados.
