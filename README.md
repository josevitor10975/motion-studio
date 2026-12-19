# Motion Studio

Estúdio autônomo e evolutivo de Motion Graphics gerados 100% via código (`HTML/CSS/SVG` + `Playwright` + `FFmpeg`), com renderização determinística quadro a quadro em 60fps.
Projetado para operar sob demanda com agentes de IA (Antigravity / Gemini, compatível com outros agentes baseados em skills e workflows locais).

---

## Showcase

> **Espaço reservado para mídia (`fintech-card-test`):** substitua o bloco abaixo arrastando o `projects/fintech-card-test/output.mp4` diretamente no editor do GitHub ou vinculando um GIF/preview.

```markdown
<!-- Cole aqui o link de vídeo/GIF do GitHub ou preview dos keyframes -->
<!-- Exemplo de projeto incluído: projects/fintech-card-test/output.mp4 (9:16, 1080x1920, 60fps, 6s) -->
```

Preview estático já disponível no repositório em [`projects/fintech-card-test/keyframes/`](projects/fintech-card-test/keyframes/) (`BrandKit` fictício **Velt**, 120 BPM, entrada 3D do cartão, contagem de saldo em `tabular-nums` e fechamento com monograma SVG).

---

## Como Funciona (Arquitetura)

O estúdio separa **regras globais**, **identidade por projeto**, **memória técnica cumulativa** e **scripts determinísticos** em camadas independentes:

```text
motion-studio/
├── .agent/
│   ├── skills/motion-studio/
│   │   ├── SKILL.md                       # Pipeline obrigatório seguido pelo agente
│   │   ├── references/
│   │   │   ├── design-tokens.md           # Regras globais (resoluções, safe-zones, grid 8pt, curvas)
│   │   │   ├── brand-template.md          # Modelo padrão para BrandKit de cada projeto
│   │   │   └── lessons-learned.md         # Base viva de erros observados -> regras permanentes
│   │   └── scripts/
│   │       ├── render-frames.js           # Captura determinística via Playwright (keyframes e 60fps)
│   │       └── build-video.js             # Compilação H.264 + mixagem de áudio via FFmpeg
│   └── workflows/
│       └── learn.md                       # Workflow /learn para consolidar aprendizados no estúdio
├── assets/
│   └── sfx/                               # Biblioteca local de SFX e trilhas (.wav / .mp3)
│       └── README.md                      # Convenção de nomenclatura e schema de audio-cue.json
├── projects/                              # Cada vídeo isolado em sua própria subpasta
│   └── fintech-card-test/
│       ├── brand.md                       # BrandKit específico do projeto
│       ├── index.html                     # Cena determinística com window.seekTo(timeMs)
│       ├── audio-cue.json                 # Timestamps de áudio sincronizados ao Beat Grid
│       ├── keyframes/                     # 5 PNGs do checkpoint visual
│       ├── frames/                        # Sequência temporária (ignorada no Git)
│       └── output.mp4                     # Vídeo final compilado (H.264, yuv420p, 60fps)
├── package.json
└── .gitignore
```

### Papel de cada camada
- **`design-tokens.md` (Global):** Define padrões imutáveis para todos os vídeos — resoluções (`1920x1080`, `1080x1920`, `1080x1080`), safe-zones em pixels (incluindo margens assimétricas de UI para Reels/TikTok/Shorts em `9:16`), escala de espaçamento em grid 8pt, curvas `cubic-bezier`, tipografia responsiva com `clamp()` e checklist Anti-AI Slop.
- **`brand.md` (Por Projeto):** Isola a identidade de cada vídeo dentro de `projects/<projeto>/brand.md` (nome, logo SVG inline, paleta, par tipográfico e personalidade de motion). Pode ser extraído de uma marca real via Playwright ou criado como marca fictícia coerente.
- **`lessons-learned.md` + `/learn` (Auto-aprendizagem Contínua):** Após cada produção ou rodada de correções, o workflow `/learn` extrai regras objetivas no formato `Erro observado -> Regra permanente`, organiza em 4 categorias (`Layout & Proporções`, `Animação & Curvas`, `Áudio & Sincronia`, `Render & Performance`) e automatiza novas verificações diretamente nos scripts (como a detecção `[PERF_BLUR]` de `backdrop-filter: blur()` no checkpoint).

---

## Pipeline de Produção

Todo vídeo solicitado ao agente segue estritamente estas 7 etapas (definidas em `.agent/skills/motion-studio/SKILL.md`):

1. **Leitura de Regras:** Consulta obrigatória a `lessons-learned.md` e `design-tokens.md` antes de qualquer proposta.
2. **BrandKit (`brand.md`):** Reutiliza o `brand.md` do projeto ou cria um novo seguindo `brand-template.md` (extraindo de URL real via Playwright ou criando marca fictícia).
3. **Planejamento (Beat Grid):** Apresenta o resumo da marca e a tabela de cenas sincronizada a um BPM fixo (padrão `120 BPM = 500ms/batida`) e aguarda aprovação explícita.
4. **Código Determinístico (`index.html`):** Implementa a animação sem depender de `requestAnimationFrame` solto ou relógio real — expondo `window.seekTo(timeMs)` para posicionar 100% da cena no milissegundo exato.
5. **Checkpoint Visual (`--keyframes`):** Gera 5 PNGs estratégicos (`0%`, `25%`, `50%`, `75%`, final) e roda auditoria automática de overflow (`scrollWidth`/`scrollHeight`), viewport clip, safe-zones e performance (`[PERF_BLUR]`), seguido de inspeção visual.
6. **Render Completo (60fps):** Itera quadro a quadro via Playwright headless (`deviceScaleFactor: 1`), salvando `frame_00001.png` ... em `projects/<projeto>/frames/`.
7. **Compilação Final (`FFmpeg`):** Gera `output.mp4` (`libx264`, `yuv420p`, `-crf 18`, `+faststart`, 60fps), mixando `audio-cue.json` com `adelay`, `amix` e `alimiter` quando há arquivos válidos em `assets/sfx/`. A pasta `frames/` só é removida após confirmação do vídeo final.

---

## Pré-requisitos e Instalação

### 1. Node.js (v18+ recomendada)
Verifique se `node` e `npm` estão no `PATH`:
```bash
node -v
npm -v
```
Caso não tenha instalado, baixe em [nodejs.org](https://nodejs.org/) ou use o gerenciador de pacotes do seu sistema.

### 2. Dependências do Projeto e Playwright (Chromium)
Na raiz do repositório:
```bash
npm install
npx playwright install chromium
```

### 3. FFmpeg
Instale conforme seu sistema operacional e confirme com `ffmpeg -version`:

**Windows (`winget`):**
```powershell
winget install Gyan.FFmpeg
```

**macOS (`Homebrew`):**
```bash
brew install ffmpeg
```

**Linux (Ubuntu / Debian via `apt`):**
```bash
sudo apt update && sudo apt install -y ffmpeg
```

---

## Como Usar

### 1. Criando um vídeo via Agente de IA
Abra o workspace no Antigravity (ou agente compatível) e dispare um prompt usando a skill `/motion-studio`:

```text
Usando a skill /motion-studio, crie um projeto chamado saas-launch-demo com 8 segundos,
formato 16:9 e 120 BPM. Gere um BrandKit fictício de ferramenta de analytics em dark mode.
Mostre um dashboard minimalista surgindo em camadas, um gráfico de receita crescendo
suavemente e finalize com a logo SVG e um slogan de 4 palavras.
```

O agente criará o `brand.md`, apresentará o **Beat Grid** para aprovação, rodará o checkpoint `--keyframes` para validação visual e só então fará o render completo em 60fps.

### 2. Comandos CLI dos Scripts

**Checkpoint visual (5 keyframes + auditoria automática de layout/safe-zone/blur):**
```bash
node .agent/skills/motion-studio/scripts/render-frames.js \
  --project fintech-card-test \
  --width 1080 \
  --height 1920 \
  --duration 6000 \
  --fps 60 \
  --keyframes
```

**Render completo em 60fps (gera `projects/<projeto>/frames/frame_%05d.png`):**
```bash
node .agent/skills/motion-studio/scripts/render-frames.js \
  --project fintech-card-test \
  --width 1080 \
  --height 1920 \
  --duration 6000 \
  --fps 60
```

**Compilação final com FFmpeg (gera `projects/<projeto>/output.mp4`):**
```bash
node .agent/skills/motion-studio/scripts/build-video.js \
  --project fintech-card-test \
  --fps 60
```

Opções adicionais de `build-video.js`:
- `--audio-cue <arquivo>`: define um JSON de cues customizado (padrão: `projects/<projeto>/audio-cue.json`).
- `--output <arquivo>`: define um caminho customizado para o `.mp4` final.

*(Consulte [`assets/sfx/README.md`](assets/sfx/README.md) para nomenclatura de arquivos `.wav`/`.mp3` e estrutura do `audio-cue.json`.)*

### 3. Evoluindo o Estúdio com `/learn`
Depois de finalizar um vídeo ou corrigir problemas de layout, curvas, áudio ou performance, digite:

```text
/learn
```

O agente executará `.agent/workflows/learn.md`, revisando a sessão atual para:
1. Extrair aprendizados técnicos reutilizáveis (`Erro observado -> Regra permanente`).
2. Registrar ou consolidar regras em `.agent/skills/motion-studio/references/lessons-learned.md`.
3. Atualizar `render-frames.js` ou `build-video.js` quando a regra puder ser verificada automaticamente.

---

## Licença

Consulte `package.json` (`ISC`).
