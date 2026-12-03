<div align="center">
  <img width="1353" height="325" alt="image" src="https://github.com/user-attachments/assets/d0eb07fe-cb12-4e9d-975a-a086cb310514" />

  <p>
    Conheça NEXUS: https://eu-waliston.github.io/NEXUS/
  </p>
</div>

> A própria navegação é o jogo.

Experiência web 3D em terceira pessoa, ambientada em uma cidade cyberpunk original. Este repositório contém o **vertical slice** descrito no *Plano de Projeto v0.2*: um quarteirão explorável com personagem animado, NPCs, interações, chuva, neon, áudio e uma Árvore de Dados central.

## Como rodar

O jogo é um **único arquivo**: `nexus.html` (modelos e texturas já estão embutidos).

```bash
# opção 1: abrir direto no navegador (precisa de internet para carregar Three.js do CDN)
# opção 2: servir localmente
npx serve .
# depois abra http://localhost:3000/nexus.html
```

Requisitos: navegador com WebGL (Chrome, Edge, Firefox ou Safari recentes). Melhor em desktop. Não há versão para toque ainda.

## Controles

| Ação | Tecla |
|---|---|
| Mover | W A S D |
| Correr | Shift |
| Pular | Espaço |
| Câmera | Mouse (clique para capturar; arrastar também funciona) |
| Interagir | E |
| Descobertas | Tab |
| Mapa | M |
| Pausa e configurações | Esc |

## O que existe

- **Personagem** animado em terceira pessoa (parado, andar, correr, interação), câmera com suavização e prevenção de clipping.
- **Cidade**: ruas definidas (rotatória central, avenidas, calçadas, faixas, travessias), skyline distante, faixas de neon, letreiros com flicker, vapor, tráfego hover em órbita, chuva e relâmpagos.
- **Árvore de Dados** gigante no centro (interativa), mais 10 árvores digitais menores.
- **NPCs**: 3 parados (conversáveis, viram para o jogador) e 5 patrulhando as ruas, além da Kira no Neon Market.
- **Interativos**: terminal NX-01, caixa de dados (cartão), porta do Setor Corporativo, núcleo NEXUS, máquina de ramen, holograma, letreiro, drone, elevador para o Sky District, Árvore de Dados.
- **Objetivo guiado**: terminal → cartão → porta → núcleo.
- **Áudio**: chuva e ambiente gerados por código, trilha sintética, áudio espacial 3D, sons de interação. Controle separado de volume e música.
- **Desempenho**: qualidade baixa/média/alta, detecção automática, redução automática se o FPS cair, opção de reduzir movimento de câmera.
- **Fallback** quando não há WebGL.

## Estrutura do código (dentro de `nexus.html`)

1. Bootstrap: renderer, cena, luzes, chão.
2. Cidade base: prédios, porta/alcova, letreiros, props procedurais, jogador procedural.
3. Qualidade, áudio, interações e estado do jogo.
4. Entrada, câmera, loop principal.
5. Fases 04–07: NPC Kira, elevador/Sky District, música, relâmpagos, mapa, descobertas.
6. v1.1: ruas, Árvore de Dados, NPCs, skyline e efeitos.
7. Kenney Retro Urban Kit e Quaternius: carregamento de GLB/glTF embutidos (cada um com *fallback* se o carregador falhar).

## Limitações conhecidas

- Física é colisão simples por caixas (o plano prevê Rapier).
- Sem pós-processamento (bloom) nem reflexos reais no asfalto molhado.
- Sem controles de toque, remapeamento de teclas ou gamepad.
- Não foi testado em dispositivos reais nem em vários navegadores.
- Distritos Neon Market (completo), Corporate Sector (interiores), Industrial Zone e Underground ainda não existem.
- O Modular Sci-Fi MegaKit foi baixado, mas ainda não usado.

## Próximos passos

1. Migrar para Vite + TypeScript + React Three Fiber com a estrutura de módulos do plano (`engine/`, `world/`, `gameplay/`, `interface/`, `systems/`, `stores/`).
2. Usar o MegaKit para os interiores do Corporate Sector e o Underground.
3. Pós-processamento, reflexos e ciclo dia/noite.
4. Testes em hardware real e publicação (Vercel + CDN).

## Créditos e licenças

## Modelos 3D (CC0, domínio público)
- **Kenney** — *Retro Urban Kit* — https://kenney.nl / https://opengameart.org/content/retro-urban-kit
  Usados: postes de luz, semáforo, caçambas, barreiras, bancos, palete, tábuas e caminhões.
- **Quaternius** — *Cyberpunk Game Kit* — https://quaternius.com/packs/cyberpunkgamekit.html
  Usados: personagem animado, computador, caixa, drone, postes, placas e ar-condicionado.
- **Quaternius** — *Sci-Fi Essentials Kit* — https://quaternius.com/packs/scifiessentialskit.html
  Usados: barril e armário.
- **Quaternius** — *Modular Sci-Fi MegaKit* — baixado, ainda não utilizado.

Conforme o autor, atribuição não é obrigatória, mas é apreciada. Considere apoiar os autores no Patreon.

## Bibliotecas
- Three.js (MIT) — https://threejs.org (GLTFLoader e SkeletonUtils pelo CDN jsDelivr).

## Música, sons e texturas
Gerados por código (Web Audio e canvas). Nenhum arquivo de áudio de terceiros.

## 🔒 License & Copyright

**Copyright © 2026 Waliston. All Rights Reserved.**

This project and its source code are proprietary intellectual property of the author.

No permission is granted to any individual or organization to:

- Copy, reproduce, or redistribute this source code.
- Modify, adapt, or create derivative works based on this project.
- Use any portion of this code in commercial or non-commercial products.
- Republish, sublicense, or claim ownership of any part of this project.
- Use this project as a template, foundation, or source for another project.

**All rights are reserved.**

Any use, reproduction, distribution, or modification of this project requires prior written authorization from the copyright holder.

Unauthorized use may result in appropriate legal action under applicable copyright and intellectual property laws.

**This repository is publicly accessible for viewing and portfolio evaluation purposes only. It is not open-source software.**
