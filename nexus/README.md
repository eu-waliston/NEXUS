# NEXUS — Vertical Slice v1.3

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

| Ação | Teclado | Gamepad | Toque |
|---|---|---|---|
| Mover | W A S D | analógico esquerdo | joystick |
| Câmera | Mouse | analógico direito | arrastar |
| Correr | Shift | gatilho | CORRER |
| Pular | Espaço | A | PULAR |
| Interagir | E | X | E |
| Descobertas / Mapa | Tab / M | Y (mapa) | — |
| Pausa e configurações | Esc | Start | MENU |
| Desempenho | F3 | — | — |

Teclas de movimento, pulo, corrida e interação podem ser remapeadas na pausa.

## O que existe

- Personagem animado, câmera suave com anti-clipping, NPCs parados e patrulhando, falas e entrega de ramen ao guarda.
- Cidade com ruas definidas, rotatória, Árvore de Dados gigante e interativa, árvores digitais, skyline, neon, vapor, tráfego hover.
- **Neon Market** (barracas interativas) e **Underground** (estação de metrô com trem animado), acessível pela entrada "METRÔ" ao sul.
- Texturas reais (Poly Haven) no asfalto, calçadas, chão e ilha da árvore; 5 carros hover com desvio de obstáculos, troca de faixa, frenagem e buzina; os carros também bloqueiam o jogador.
- Bloom, reflexos no asfalto (cubemap estático), hora do dia (noite, entardecer, madrugada) e clima (chuva, tempestade, neblina, limpo).
- Salvamento automático no navegador (localStorage), minimapa, mapa, descobertas e missões extras.
- Áudio procedural, música sintética, áudio espacial 3D.
- Qualidade baixa/média/alta com ajuste automático; bloom desligado na qualidade baixa.

## Limitações conhecidas

- Física é colisão simples por caixas (o plano prevê Rapier).
- Reflexos do asfalto são estáticos (capturados uma vez).
- NPCs e carros hover não têm colisão com o jogador.
- Não foi testado em dispositivos reais; use `TESTING.md`.
- Industrial Zone e Corporate Sector (interiores) ainda não existem; o código ainda é um arquivo único (ver `docs/MIGRACAO.md`).

## Publicação

`vercel.json` já aponta para `public/`. Na Vercel, importe o repositório do GitHub (Framework: Other) e publique.

## Créditos e licenças

Veja [CREDITS.md](CREDITS.md). Código sob MIT (`LICENSE`); modelos CC0 de Kenney e Quaternius.
