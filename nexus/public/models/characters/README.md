# Elenco de personagens (NPCs)

Coloque aqui os modelos `.glb` e crie `manifest.json` (copie `manifest.example.json`). Sem `manifest.json`, o jogo usa o robô
Quaternius embutido, então nada quebra enquanto você escolhe os modelos.

- Cada NPC usa `models[i % models.length]`: com 6 modelos, os 103 NPCs se distribuem entre os 6.
- A altura é normalizada para `height` (padrão 1,80 m); pés na origem, frente em +Z, esqueleto humanoide.
- Animações são reconhecidas por nome, de forma tolerante: `Idle_Loop`, `Standing Idle`, `Walk_Loop`, `Walking`, `Jog_Fwd_Loop`,
  `Sprint_Loop`, `Hello`, `Wave`... Variações de costas/agachado/sentado são evitadas.
- Se o pack entrega as animações num GLB separado (ex.: Universal Animation Library), aponte `"animations"` para ele. Funciona
  quando os dois usam o mesmo esqueleto (os packs da Quaternius foram feitos para isso).
- O personagem do jogador continua em `models/player-character.glb` e usa o mesmo reconhecimento de animações.
- Os modelos do elenco mantêm as próprias texturas (sem tinta e sem acessórios do robô).

## Onde buscar (verifique a licença de cada download)
- Quaternius **Universal Base Characters** (CC0, glTF, rig humanoide, ~13k triângulos) + **Universal Animation Library** (CC0).
- Quaternius **Modular Character Outfits** (CC0; tema fantasia, para variar roupas).
- Kenney **Blocky Characters** (CC0, 18 skins, 27 animações, glTF): estilo mais simples.
- Packs pagos de CGTrader/Sketchfab: confira se a licença permite distribuir o arquivo dentro de um jogo web, pois o GLB
  fica baixável no navegador do jogador.
