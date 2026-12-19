# BrandKit — Velt

> Origem: Fictícia — criada para o projeto `fintech-card-test`

## 1. Identidade
- **Nome da Marca:** Velt
- **Nicho / Segmento:** Banco digital minimalista (Fintech)
- **Tom de Voz:** Preciso, silencioso, direto e confiável — sem jargão bancário nem exageros promocionais
- **Slogan (3 palavras):** `Controle sem ruído.`
- **Formato Alvo:** `1080x1920 (9:16)` — 60fps — `6000ms`

## 2. Logo (SVG Inline)
```svg
<svg viewBox="0 0 184 48" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Velt">
  <!-- Monograma: duas lâminas anguladas formando um V arquitetônico + corte de precisão -->
  <path
    d="M8 10 L24 38 L32 24"
    fill="none"
    stroke="#F4F5F6"
    stroke-width="4.5"
    stroke-linecap="square"
    stroke-linejoin="miter"
  />
  <path
    d="M28 10 L40 10 L32 24"
    fill="none"
    stroke="#C9F27B"
    stroke-width="4.5"
    stroke-linecap="square"
    stroke-linejoin="miter"
  />
  <circle cx="40" cy="36" r="3" fill="#C9F27B" />
  <!-- Wordmark -->
  <text
    x="60"
    y="33"
    fill="#F4F5F6"
    font-family="'Space Grotesk', 'Segoe UI', system-ui, sans-serif"
    font-size="30"
    font-weight="600"
    letter-spacing="0.16em"
  >VELT</text>
</svg>
```

## 3. Paleta de Cores

| Token CSS | Papel | Hex / Valor | Uso |
| :--- | :--- | :---: | :--- |
| `--color-bg` | Background | `#090A0B` | Fundo principal fosco em preto grafite profundo |
| `--color-surface` | Surface | `#141618` | Corpo do cartão virtual e superfícies elevadas (borda `1px solid rgba(255,255,255,0.09)`) |
| `--color-surface-2` | Surface Elevada | `#1E2124` | Acabamento escovado e detalhes internos do cartão |
| `--color-text` | Text Primary | `#F4F5F6` | Títulos, saldo principal, wordmark e slogan (contraste > 17:1) |
| `--color-muted` | Text Muted | `#8C9299` | Micro-labels, dígitos mascarados do cartão e metadados (contraste ~6.1:1) |
| `--color-accent` | Accent | `#C9F27B` | Foco único de destaque: dot de status, filete de progresso, lâmina da logo e brilho sutil de borda |

## 4. Tipografia
- **Display (Títulos / Métricas / Wordmark):** `'Space Grotesk', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif` — pesos `500`, `600`, `700`, tracking negativo (`-0.03em`) nas métricas e `tabular-nums` obrigatório no saldo animado.
- **Body (Subtítulos / UI / Micro-labels):** `'Inter', 'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif` — pesos `400`, `500`, `600`, `uppercase` com `+0.08em` nos labels.

## 5. Personalidade de Motion
- **Curva Padrão (Entrada & Desaceleração do Saldo):** `cubic-bezier(0.16, 1, 0.3, 1)` — arranca com energia e assenta com freio longo e preciso.
- **Curva Secundária (Accent/Pop):** `cubic-bezier(0.34, 1.56, 0.64, 1)` — micro-overshoot sutil apenas no badge de status e no ponto final da logo.
- **Curva de Saída:** `cubic-bezier(0.7, 0, 0.84, 0)` — retirada rápida e limpa para abrir espaço ao fechamento.
- **Ritmo / BPM:** `120 BPM` (`500ms` por batida, `12 batidas` / `3 compassos 4/4` em `6000ms`).
- **Estilo de Transição:** Profundidade 3D contida no cartão (`perspective: 1200px`), mascaramento vertical (`overflow: hidden` + `translateY`) em todos os textos e traço SVG (`stroke-dashoffset`) na abertura da logo.
- **Restrições Específicas:** Zero gradiente roxo/azul/ciano; zero glow neon exagerado; respeitar rigorosamente a safe-zone `9:16` (`top: 200px`, `bottom: 340px`, `left: 72px`, `right: 140px`).
