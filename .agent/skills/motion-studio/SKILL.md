---
name: motion-studio
description: Autonomous Motion Graphics studio using deterministic HTML/CSS/SVG, Playwright headless rendering, and FFmpeg compilation. Trigger whenever the user asks to create, plan, animate, or render a video or motion graphics piece.
---

# Motion Studio — Pipeline Obrigatório

Sempre que o usuário pedir para criar, editar, planejar ou renderizar um vídeo de motion graphics neste workspace, siga rigorosamente as etapas abaixo **na ordem**. Não pule etapas.

---

## 1. Leitura Obrigatória

Antes de propor ideias, criar pastas ou escrever qualquer código:
1. Leia `.agent/skills/motion-studio/references/lessons-learned.md` e aplique todas as regras permanentes já registradas.
2. Leia `.agent/skills/motion-studio/references/design-tokens.md` para garantir conformidade com resoluções, safe-zones, grid 8pt, curvas de animação e regras Anti-AI Slop.

---

## 2. Isolamento do Projeto

Crie ou reutilize a subpasta exclusiva em `projects/<nome-do-projeto>/` (use `kebab-case`, ex.: `projects/app-bank-motion/`).

Estrutura esperada dentro de cada projeto:
```text
projects/<nome-do-projeto>/
├── brand.md          # Identidade visual e personalidade de motion do projeto
├── index.html        # Cena determinística HTML/CSS/SVG com window.seekTo(timeMs)
├── audio-cue.json    # Mapa de timestamps de trilha e SFX (quando aplicável)
├── keyframes/        # 5 PNGs do checkpoint visual (gerados com --keyframes)
├── frames/           # Sequência completa frame_00001.png ... (60fps)
└── output.mp4        # Vídeo final compilado (H.264, yuv420p, 60fps)
```

---

## 3. BrandKit por Projeto (`brand.md`)

1. Verifique se `projects/<nome-do-projeto>/brand.md` já existe.
   - **Se existir:** Leia o arquivo inteiro e respeite rigorosamente cores, tipografia, logo e personalidade de motion para manter consistência entre vídeos da mesma marca.
   - **Se não existir:** Crie `projects/<nome-do-projeto>/brand.md` seguindo exatamente o modelo em `.agent/skills/motion-studio/references/brand-template.md`:
     - **Marca real (quando o usuário informar nome ou URL):** Use Playwright para abrir o site oficial e extrair paleta real (CSS computed styles / variáveis), fontes carregadas, logo (SVG ou referência visual) e capturas de tela de apoio **antes** de planejar a animação.
     - **Marca fictícia (quando o pedido for genérico, ex.: `app-bank-motion`, `app-delivery-motion`):** Crie uma marca fictícia original, coerente e memorável — com nome próprio, logo em SVG inline limpo, paleta (`Background`, `Surface`, `Text Primary`, `Text Muted`, `Accent`), par tipográfico (`Display` + `Body`) e personalidade de animação — respeitando contraste (WCAG AA+) e espaçamento de `design-tokens.md`.

---

## 4. Planejamento (Beat Grid)

**Antes de escrever `index.html`**, apresente ao usuário:
1. Um resumo enxuto do `brand.md` (marca, formato/resolução, paleta principal, fontes e curva padrão).
2. Uma tabela **Beat Grid** sincronizada a um BPM fixo (padrão: **120 BPM = 500ms por batida**; ou o BPM especificado pelo usuário):

| Cena | Início (ms) | Duração (ms) | Ação Visual | Transição | SFX |
| :--- | :---: | :---: | :--- | :--- | :--- |
| 01 | 0 | 1000 | ... | ... | ... |

3. **Aguarde a aprovação explícita do usuário** antes de escrever o código de animação ou iniciar qualquer render.

---

## 5. Código Determinístico (`index.html`)

Ao escrever `projects/<nome-do-projeto>/index.html`:
- **Proibido** depender de `requestAnimationFrame` solto, `setTimeout`, `setInterval`, `Date.now()` ou do relógio real do navegador para controlar a timeline.
- **Obrigatório** expor globalmente `window.seekTo(timeMs)` (pode ser síncrona ou `async` retornando Promise). A função deve posicionar **todo** o estado visual (transforms, opacidades, clip-paths, strokes SVG, contadores numéricos, filtros) no milissegundo exato solicitado pelo Playwright.
- **Determinismo total:** Chamar `window.seekTo(2500)` diretamente após `window.seekTo(0)` deve produzir exatamente o mesmo frame que percorrer de `0` até `2500`.
- **Tokens do Projeto:** Declare as cores, fontes e curvas do `brand.md` em `:root` CSS custom properties e sincronize as mesmas funções de easing em JS para o cálculo de interpolação.
- **Regras Anti-AI Slop (de `design-tokens.md`):**
  - Proibido título genérico centralizado sobre fundo com gradiente roxo/azul padrão.
  - Proibido usar `fade-in` simples em todos os elementos — combine máscara/`clip-path`, deslocamento direcional, escala com overshoot controlado, stagger rítmico e micro-animações secundárias.
  - Respeite rigorosamente as **safe-zones** em pixels (atenção redobrada em `9:16` por causa da UI de Reels/TikTok/Shorts).
  - Estabeleça hierarquia tipográfica real (contraste de peso, tamanho, tracking e cor entre Display, Supporting e Micro-labels).
  - Use curvas `cubic-bezier` expressivas e coerentes com a personalidade da marca.
- **Fontes e assets:** Garanta carregamento confiável (fallback limpo local ou wait em `document.fonts.ready` antes do primeiro frame). Evite dependências externas frágeis que possam falhar offline.

---

## 6. Checkpoint Visual (Obrigatório antes do render completo)

Nunca execute o render em 60fps às cegas. Execute primeiro:
```bash
node .agent/skills/motion-studio/scripts/render-frames.js --project <nome-do-projeto> --width <px> --height <px> --duration <ms> --fps 60 --keyframes
```

Esse comando:
1. Gera **5 PNGs estratégicos** (início, transições, clímax e tela final) em `projects/<nome-do-projeto>/keyframes/`.
2. Executa validação automática via `page.evaluate()` verificando overflow de texto (`scrollWidth > clientWidth`, `scrollHeight > clientHeight`), vazamento fora da viewport e invasão de safe-zone.

Depois de rodar o comando:
1. Leia o relatório automático do terminal e corrija **todos** os alertas de overflow/safe-zone.
2. Inspecione visualmente os 5 PNGs gerados (usando ferramenta de leitura de imagem).
3. Ajuste alinhamento, contraste, espaçamento, cortes e ritmo visual até que os 5 frames estejam impecáveis.
4. Reexecute `--keyframes` se fizer alterações relevantes, e só então avance para o render completo.

---

## 7. Render e Compilação Final

1. **Render de Frames (60fps):**
   ```bash
   node .agent/skills/motion-studio/scripts/render-frames.js --project <nome-do-projeto> --width <px> --height <px> --duration <ms> --fps 60
   ```
   Salva a sequência numerada (`frame_00001.png`, etc.) em `projects/<nome-do-projeto>/frames/`.

2. **Áudio (`audio-cue.json`):**
   - Verifique os arquivos disponíveis em `assets/sfx/` antes de referenciá-los.
   - Gere `projects/<nome-do-projeto>/audio-cue.json` com os timestamps exatos alinhados ao Beat Grid aprovado (seguindo o formato documentado em `assets/sfx/README.md`).
   - Se não houver arquivos compatíveis em `assets/sfx/`, informe claramente ao usuário e compile o vídeo sem áudio (ou mantenha `cues: []`).

3. **Compilação Final (`output.mp4`):**
   ```bash
   node .agent/skills/motion-studio/scripts/build-video.js --project <nome-do-projeto> --fps 60
   ```
   Gera `projects/<nome-do-projeto>/output.mp4` em H.264, `yuv420p`, `-crf 18`, 60fps, com mixagem via `adelay` + `amix` se houver cues de áudio válidos.

4. **Limpeza Condicional:**
   - **NÃO** apague `projects/<nome-do-projeto>/frames/` automaticamente.
   - Pergunte ao usuário se o vídeo final ficou bom e só remova os frames temporários após confirmação explícita.
