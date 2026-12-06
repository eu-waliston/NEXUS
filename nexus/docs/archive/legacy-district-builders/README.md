# Legacy district builders (arquivo histórico)

Estes seis arquivos são snapshots dos antigos scripts clássicos que foram extraídos para `public/src/world/districts/` na v6.3.0.

Eles **não são carregados pelo bootstrap**. Permanecem somente como referência de migração e comparação de comportamento.

Os builders ativos são módulos ES Modules com `build(context)` e `dispose()`:

- `central-city.js`
- `expanded-world.js`
- `districts-and-transit.js`
- `underworld.js`
- `plaza-and-crossings.js`
- `ambient-landscape.js`

Não editar os snapshots para implementar funcionalidades novas. Alterações devem ser feitas nos módulos ativos.
