# Personagens NEXUS 4.3

## Correção aplicada

A integração de personagens externos da versão 4.2 foi removida. Ela estava executando dentro de `loop(now)`, o que iniciava uma nova rodada de downloads a cada frame. Além do tráfego de rede constante, os NPCs eram substituídos repetidamente.

## Solução

Todos os NPCs utilizam novamente o modelo robótico animado já embutido no Cyberpunk Game Kit do projeto. Cada instância usa `THREE.SkeletonUtils.clone`, seu próprio `AnimationMixer`, a mesma altura-alvo de 1,80 m e uma paleta de cores cyberpunk. As rotas, diálogos e interações permanecem nos mesmos pontos.

## Pesquisa de assets gratuitos

- Quaternius LowPoly Robot: CC0, 14 animações, mas a distribuição oficial consultada oferece FBX/OBJ/Blend, não GLB. Exigiria conversão e revisão do rig antes de uso em produção.
- Mint Low Poly Robot: GLB estático CC0, 1,9 m de altura como fornecido. Não tem esqueleto/animações e teria que receber animações procedurais para circular como NPC.

Foi escolhida a reutilização do robô original por ser a alternativa que preserva melhor o estilo visual, animações e consistência de escala do NEXUS.
