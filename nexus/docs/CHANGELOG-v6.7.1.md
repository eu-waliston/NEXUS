# Changelog — NEXUS v6.7.1

## Hotfix: minimapa e texturas do Kenney Retro Urban Kit

- Corrigido `ReferenceError: inter is not defined` em `GameplayRuntime`; o minimapa usa agora a coleção `interactions` injetada pelo CoreRuntime e valida a função `active` antes de chamar.
- Adicionadas nove texturas locais em `public/Textures/` para satisfazer os URIs externos declarados nos GLBs embarcados do Kenney Retro Urban Kit: `concrete`, `metal`, `metal_wall`, `planks`, `roof`, `signs`, `truck`, `truck_alien` e `wall`.
- As nove imagens são mapas procedurais criados para este projeto, em estilo industrial/cyberpunk. Não são cópias das texturas originais do pacote Kenney; substituem os arquivos ausentes e mantêm os materiais dos modelos carregáveis sem requisições 404.
- `scripts/check-project.js` agora verifica se todas as texturas citadas pelo pacote GLB existem e impede o retorno do identificador não declarado `inter`.
- Adicionados testes de regressão para o minimapa e para o manifesto de texturas GLB.
- Atualizada a versão do projeto para `6.7.1`.

## Limites

A checagem e os testes automatizados validam existência, integridade básica e caminhos locais das texturas, além da lógica de interação. A aparência final dos mapas UV e dos materiais deve ser conferida em navegador com WebGL.
