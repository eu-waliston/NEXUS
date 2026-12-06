<!-- NEXUS README -->

<div align="center">
  <img width="100%" alt="NEXUS — A própria navegação é o jogo" src="https://github.com/user-attachments/assets/d0eb07fe-cb12-4e9d-975a-a086cb310514" />

  <h1>NEXUS</h1>
  <h3>A própria navegação é o jogo.</h3>

  <p>
    Uma experiência web tridimensional de exploração em terceira pessoa,<br />
    ambientada em uma megacidade cyberpunk original.
  </p>

  <p>
    <a href="https://nexus-three-liard-60.vercel.app/"><strong>▶ ENTRAR NA CIDADE</strong></a>
    &nbsp;·&nbsp;
    <a href="https://github.com/eu-waliston/NEXUS/tree/main/landing">Apresentação do projeto</a>
    &nbsp;·&nbsp;
    <a href="NEXUS_Plano_de_Projeto.pdf">Plano de projeto</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=000000" alt="JavaScript" />
    <img src="https://img.shields.io/badge/WebGL-990000?style=flat-square&logo=webgl&logoColor=white" alt="WebGL" />
    <img src="https://img.shields.io/badge/3D%20Web%20Experience-00E5FF?style=flat-square&logoColor=black" alt="3D Web Experience" />
    <img src="https://img.shields.io/badge/Status-Vertical%20Slice-FF00A8?style=flat-square" alt="Vertical Slice" />
  </p>
</div>

---

## Sobre o projeto

**NEXUS é um experimento de exploração interativa que transforma a navegação em uma experiência de jogo.**

Em vez de apresentar conteúdo por meio de páginas e menus convencionais, o projeto coloca o visitante dentro de um ambiente tridimensional. A exploração acontece em terceira pessoa: o jogador percorre ruas, observa a cidade, encontra personagens, descobre pontos de interesse e interage com objetos distribuídos pelo cenário.

A cidade combina arquitetura futurista, iluminação neon, chuva, tráfego suspenso, interfaces holográficas e uma atmosfera sonora própria.

O objetivo desta primeira entrega é validar o núcleo da experiência: **um mundo 3D navegável, com presença, exploração e interação diretamente no navegador.**

> NEXUS não é apenas um site com um cenário 3D ao fundo. O próprio cenário é a interface.

## A experiência

<div align="center">
  <a href="https://nexus-three-liard-60.vercel.app/">
    <img width="100%" alt="Acesse a experiência interativa NEXUS" src="https://github.com/user-attachments/assets/d0eb07fe-cb12-4e9d-975a-a086cb310514" />
  </a>
  <p><em>Entre na cidade e explore o primeiro quarteirão jogável.</em></p>
</div>

### O que já está implementado

| Sistema | Descrição |
| --- | --- |
| **Exploração em terceira pessoa** | Personagem animado, movimentação, corrida, interação e câmera suavizada com prevenção de clipping. |
| **Ambiente urbano** | Ruas, rotatória central, avenidas, calçadas, travessias, skyline e elementos urbanos. |
| **Atmosfera dinâmica** | Chuva, relâmpagos, vapor, letreiros neon com flicker e tráfego suspenso em movimento. |
| **Árvore de Dados** | Estrutura digital central de grande escala, acompanhada por outras árvores menores e interativas. |
| **NPCs** | Personagens conversáveis que reagem à presença do jogador e personagens que patrulham as ruas. |
| **Objetos interativos** | Terminais, cartões de dados, portas, núcleo NEXUS, máquina de ramen, hologramas, drones e elevador. |
| **Objetivo guiado** | Sequência exploratória que conecta o terminal NX-01, o cartão de dados, a porta corporativa e o núcleo. |
| **Áudio** | Ambiência e chuva geradas por código, trilha sintética, áudio espacial 3D e efeitos de interação. |
| **Configuração gráfica** | Presets de qualidade baixa, média e alta, detecção automática e redução de qualidade quando necessário. |
| **Acessibilidade de renderização** | Opção para reduzir movimentos de câmera e fallback quando WebGL não está disponível. |

### Um pequeno objetivo dentro da cidade

A exploração também possui uma sequência guiada para apresentar as mecânicas principais:

1. Encontrar e ativar o terminal **NX-01**.
2. Descobrir o cartão de dados.
3. Acessar a porta do Setor Corporativo.
4. Alcançar o núcleo **NEXUS**.

O percurso funciona como uma introdução natural ao mundo e às interações disponíveis.

## Controles

A experiência foi projetada prioritariamente para desktop, com teclado e mouse.

| Ação | Controle |
| --- | --- |
| Movimentar | `W` `A` `S` `D` |
| Correr | `Shift` |
| Pular | `Espaço` |
| Controlar a câmera | Mouse |
| Interagir | `E` |
| Descobertas | `Tab` |
| Mapa | `M` |
| Pausar / configurações | `Esc` |

**Dica:** clique na experiência para capturar o mouse e controlar a câmera. O arraste também pode ser utilizado.

## Tecnologias

A experiência utiliza tecnologias web para renderização tridimensional em tempo real, interação e reprodução de áudio.

- **Three.js** — cena 3D, câmera, materiais, iluminação e renderização WebGL.
- **JavaScript, HTML e CSS** — lógica da experiência, interface e apresentação.
- **GLTFLoader** — carregamento de modelos no formato glTF/GLB.
- **SkeletonUtils** — suporte à reutilização de modelos com esqueletos e animações.
- **Web Audio API** — geração e controle de áudio e efeitos sonoros.
- **Node.js** — servidor HTTP estático utilizado no desenvolvimento local.

Os arquivos necessários do Three.js e seus módulos auxiliares estão disponíveis localmente em `nexus/public/vendor/`, evitando depender de um CDN para carregar o motor gráfico durante a execução local.

## Executar localmente

### Requisitos

- Node.js 18 ou superior.
- Navegador moderno com suporte a WebGL.
- Teclado e mouse recomendados.

### Inicialização

Clone o repositório e entre no diretório do servidor da experiência:

```bash
git clone https://github.com/eu-waliston/NEXUS.git
cd NEXUS/nexus
npm start
```

Depois, acesse:

```text
http://localhost:3000
```

O servidor utiliza módulos nativos do Node.js. Não é necessário executar `npm install` para iniciar a experiência.

## Estrutura do repositório

```text
NEXUS/
├── index.html                    # Apresentação do projeto
├── NEXUS_Plano_de_Projeto.pdf    # Documento de concepção e roadmap
│
└── nexus/
    ├── package.json
    ├── server.js                  # Servidor HTTP estático
    ├── public/
    │   ├── index.html             # Experiência 3D
    │   └── vendor/
    │       ├── three.min.js
    │       ├── GLTFLoader.js
    │       └── SkeletonUtils.js
    │
    └── scripts/
        └── vendor.js              # Script de gerenciamento dos arquivos vendor
```

## Estado atual e próximos passos

NEXUS está em desenvolvimento incremental. Esta entrega representa um **vertical slice**: uma parte pequena, mas funcional, do universo planejado. O foco é consolidar a experiência central antes de expandir a cidade.

### Implementado

- [x] Fundação da cena e renderização 3D.
- [x] Ambiente urbano explorável.
- [x] Personagem animado e câmera em terceira pessoa.
- [x] Movimentação, corrida, pulo e colisões básicas.
- [x] NPCs, objetos interativos e diálogos simples.
- [x] Sequência guiada de exploração.
- [x] Chuva, neon, relâmpagos e ambientação sonora.
- [x] Mapa, descobertas e configurações gráficas.

### Em evolução

- [ ] Expansão dos distritos e criação de novos interiores.
- [ ] Setor Corporativo e região Underground.
- [ ] Transporte e novas mecânicas de exploração.
- [ ] Pós-processamento, bloom e reflexos mais avançados.
- [ ] Ciclo ambiental e refinamento da iluminação.
- [ ] Cenas cinematográficas e transições mais elaboradas.
- [ ] Controles touch, gamepad e remapeamento de teclas.
- [ ] Testes sistemáticos em diferentes navegadores e hardwares.

### Limitações conhecidas

- As colisões atuais utilizam volumes simples; uma solução de física mais completa está prevista.
- Bloom e reflexos realistas no asfalto ainda não foram implementados.
- Não há suporte completo a controles touch, gamepad ou remapeamento de teclas.
- A compatibilidade ainda precisa ser validada em uma variedade maior de dispositivos e navegadores.
- A cidade disponível corresponde ao primeiro quarteirão explorável; os demais distritos fazem parte da expansão planejada.

## Plano de projeto

O documento de concepção reúne a visão do produto, direção artística, arquitetura técnica, sistemas de gameplay, metas de desempenho e roadmap.

**[Consultar o Plano de Projeto NEXUS (PDF)](NEXUS_Plano_de_Projeto.pdf)**

## Créditos e licenças de terceiros

Parte dos modelos 3D utilizados na experiência vem de bibliotecas disponibilizadas sob licença CC0:

- **Kenney — Retro Urban Kit:** https://kenney.nl
- **Quaternius — Cyberpunk Game Kit:** https://quaternius.com/packs/cyberpunkgamekit.html
- **Quaternius — Sci-Fi Essentials Kit:** https://quaternius.com/packs/scifiessentialskit.html
- **Three.js:** https://threejs.org — licença MIT.

Agradecimento aos criadores e mantenedores dessas ferramentas e bibliotecas. Os créditos e licenças dos componentes de terceiros permanecem vinculados aos seus respectivos autores e termos.

## Licença e direitos autorais

**Copyright © 2026 Waliston. All Rights Reserved.**

NEXUS é um projeto proprietário, disponibilizado publicamente para demonstração, avaliação técnica e apresentação de portfólio. **A publicação deste repositório não significa que o projeto seja open source.**

Salvo autorização prévia e expressa por escrito do titular dos direitos, não é permitido copiar, reproduzir, redistribuir, modificar, criar obras derivadas ou utilizar o código-fonte original deste projeto em produtos ou serviços comerciais ou não comerciais.

Os componentes e assets de terceiros permanecem sujeitos às licenças próprias de seus respectivos autores. Esta declaração não altera nem substitui essas licenças.

---

<div align="center">
  <h3>THE CITY IS ONLINE.</h3>
  <p><strong>Explore. Discover. Interact.</strong></p>
  <p>
    <a href="https://nexus-three-liard-60.vercel.app/">Entrar em NEXUS</a>
    &nbsp;·&nbsp;
    <a href="https://github.com/eu-waliston">Waliston no GitHub</a>
  </p>
</div>
