# Design Tokens Globais — Motion Studio

Regras técnicas globais aplicadas a todos os projetos. Tokens específicos de marca (cores, fontes, logo e personalidade) ficam em `projects/<nome-do-projeto>/brand.md`.

---

## 1. Resoluções Padrão

| Formato | Resolução | Aspect Ratio | FPS Padrão | Uso Típico |
| :--- | :---: | :---: | :---: | :--- |
| Landscape (Horizontal) | `1920x1080` | `16:9` | `60` | YouTube, demos SaaS, landing pages, keynotes |
| Portrait (Vertical) | `1080x1920` | `9:16` | `60` | Reels, TikTok, Shorts, Stories |
| Square (opcional) | `1080x1080` | `1:1` | `60` | Feed, carrossel em vídeo |

Renderize sempre com `deviceScaleFactor: 1` para garantir correspondência 1:1 em pixels.

---

## 2. Safe-Zones (em pixels)

Elementos críticos (títulos, logos, CTAs, métricas, legendas) devem permanecer **integralmente** dentro da área segura. Elementos decorativos/backgrounds podem sangrar até a borda total.

### Horizontal `1920x1080` (16:9)
- **Top:** `80px`
- **Bottom:** `80px`
- **Left:** `120px`
- **Right:** `120px`
- **Área segura útil:** `1680x920px` (de `x=120..1800`, `y=80..1000`)

### Vertical `1080x1920` (9:16)
Margens assimétricas pensadas para a interface nativa de Reels, TikTok e Shorts:
- **Top:** `200px` (barra de status, nome do app, busca)
- **Bottom:** `340px` (legenda, perfil, áudio, barra de progresso)
- **Left:** `72px`
- **Right:** `140px` (coluna lateral de ícones: like, comentário, compartilhar)
- **Área segura útil:** `868x1380px` (de `x=72..940`, `y=200..1580`)

> Dica: Se o vídeo 9:16 não tiver UI lateral direita (ex.: anúncio clean ou export editorial), ainda assim mantenha no mínimo `96px` nas laterais e `180px` no topo / `260px` na base.

---

## 3. Escala de Espaçamento (Grid 8pt)

Use exclusivamente múltiplos de `8px` (com `4px` permitido apenas para micro-ajustes óticos de ícones/badges):

| Token | Valor | Uso Recomendado |
| :--- | :---: | :--- |
| `--space-1` | `8px` | Gaps mínimos entre ícone e rótulo, padding de badge |
| `--space-2` | `16px` | Espaçamento interno compacto, gap entre meta-infos |
| `--space-3` | `24px` | Gap padrão entre título e subtítulo, padding de chip |
| `--space-4` | `32px` | Padding interno de cards menores, gap de grade |
| `--space-5` | `40px` | Separação entre blocos relacionados |
| `--space-6` | `48px` | Padding de cards hero e seções |
| `--space-8` | `64px` | Separação entre grupos principais |
| `--space-10` | `80px` | Respiro de composição em cenas amplas |
| `--space-12` | `96px` | Margens macro e respiro de encerramento |

---

## 4. Curvas de Animação (`cubic-bezier`)

Use curvas com intenção física clara — **evite `linear` e `ease` genérico** (exceto em loops contínuos como barras de progresso ou rotação ambiental).

| Nome | CSS `cubic-bezier(...)` | Perfil / Uso Ideal |
| :--- | :--- | :--- |
| **Entrada Rápida (Punch / Snap Out)** | `cubic-bezier(0.16, 1, 0.3, 1)` | Headlines, cards entrando, revelação por máscara (arranca forte e assenta com precisão) |
| **Saída Suave (Accel / Exit In)** | `cubic-bezier(0.7, 0, 0.84, 0)` | Elementos saindo de cena, trocas rápidas sem arrastar |
| **Padrão Editorial (Smooth In-Out)** | `cubic-bezier(0.65, 0, 0.35, 1)` | Movimentos de câmera, transições de layout, morphs e reposicionamentos |
| **Spring / Overshoot Controlado** | `cubic-bezier(0.34, 1.56, 0.64, 1)` | Badges, botões, ícones de confirmação, micro-pops e métricas de impacto |
| **Whip / Corte Seco** | `cubic-bezier(0.87, 0, 0.13, 1)` | Transições energéticas sincronizadas a batidas (`whoosh` / `hit`) |

Para código determinístico em JS (`window.seekTo(timeMs)`), implemente um solver exato de cubic-bezier (`cubicBezier(x1, y1, x2, y2)(t)`) ou funções de easing equivalentes (`easeOutExpo`, `easeInOutQuart`, `easeOutBack`) com `clamp(t, 0, 1)`.

---

## 5. Ritmo & Beat Grid

- **BPM padrão:** `120 BPM` (`1 batida = 500ms`, `1/2 batida = 250ms`, `1 compasso 4/4 = 2000ms`).
- **Stagger padrão entre itens:** `60ms` a `120ms` (nunca excessivo a ponto de atrasar a leitura).
- **Duração típica de entrada:** `300ms` a `550ms`.
- **Duração típica de saída:** `200ms` a `350ms` (sempre um pouco mais rápida que a entrada).
- **Tempo mínimo de leitura em tela:** ~`250ms` por palavra curta ou no mínimo `1000ms`–`1500ms` para headlines de 3–6 palavras.

---

## 6. Tipografia Responsiva (`clamp()`)

Use `clamp(min, preferred, max)` para manter legibilidade consistente entre `1920x1080` e `1080x1920`, sempre ancorando `line-height` e `letter-spacing` por nível hierárquico:

| Papel | Tamanho (`16:9` / `9:16` com `clamp`) | Peso | `line-height` | `letter-spacing` |
| :--- | :--- | :---: | :---: | :---: |
| **Hero / Display** | `clamp(56px, 6.2vw, 128px)` | `700`–`800` | `0.98`–`1.06` | `-0.03em` a `-0.04em` |
| **Título de Cena (H1)** | `clamp(40px, 4.4vw, 88px)` | `600`–`700` | `1.05`–`1.12` | `-0.025em` |
| **Subtítulo (H2)** | `clamp(24px, 2.4vw, 44px)` | `500`–`600` | `1.2`–`1.3` | `-0.015em` |
| **Corpo / UI Copy** | `clamp(18px, 1.5vw, 28px)` | `400`–`500` | `1.4`–`1.5` | `0` |
| **Micro-label / Tag** | `clamp(12px, 1vw, 18px)` | `600` | `1.2` | `+0.08em` (`uppercase`) |
| **Números / Métricas** | `clamp(48px, 5.5vw, 112px)` | `700` | `1.0` | `-0.03em` + `font-variant-numeric: tabular-nums` |

Regras extras:
- Sempre ative `font-variant-numeric: tabular-nums` em contadores, timers e valores financeiros para evitar tremor horizontal.
- Nunca use mais de **2 famílias tipográficas** no mesmo projeto (1 Display + 1 Body/Mono).
- Prefira máscaras (`overflow: hidden` + `translateY(110%) -> translateY(0%)`) para entrada de títulos em vez de opacidade simples.

---

## 7. Checklist Anti-AI Slop & Contraste

- [ ] **Sem clichê visual:** Proibido título genérico centralizado sobre fundo gradiente roxo/azul/ciano padrão.
- [ ] **Sem fade preguiçoso:** Proibido animar tudo apenas com `opacity: 0 -> 1`. Combine máscara, eixo X/Y, escala, traço SVG (`stroke-dashoffset`) e profundidade.
- [ ] **Contraste real:** Mínimo `4.5:1` para textos normais e `3:1` para display grande/bold (WCAG AA).
- [ ] **Foco único por cena:** Cada batida deve ter 1 protagonista visual claro — nunca 5 elementos competindo por atenção ao mesmo tempo.
- [ ] **Composição intencional:** Use alinhamento de grade, assimetria controlada, espaço negativo e profundidade (camadas de fundo, plano médio e foreground).
