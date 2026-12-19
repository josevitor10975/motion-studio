# Lessons Learned — Motion Studio

Registro vivo e cumulativo de aprendizados técnicos do estúdio.
**Formato obrigatório de cada entrada:** `Erro observado -> Regra permanente`

---

## 1. Layout & Proporções

- `Rodapé mascarado (.end-footer em bottom: 8px) invadiu a safe-zone 9:16 (B:1590 > 1580) durante translateY(115%)` -> Posicione textos com entrada por máscara vertical na base do palco seguro com folga mínima de `bottom >= 48px` para nunca cruzar a margem crítica nem mesmo em frames intermediários.

## 2. Animação & Curvas

- `Contador de saldo com cubic-bezier(0.16, 1, 0.3, 1) chegou a R$ 14.815,50 em 75% do tempo exibindo 100% antes do fim via Math.round` -> Em contadores numéricos/financeiros, use desaceleração mais gradual (ex.: `1 - (1 - t)^2.4`) e trave o percentual com `Math.min(99, Math.floor(eased * 100))`, exibindo `100%` somente quando `t >= 1`.

## 3. Áudio & Sincronia

<!-- Adicione novas entradas abaixo -->

## 4. Render & Performance

- `Superfície com backdrop-filter: blur(18px) derrubou o render headless no Chromium para ~1,1–1,3s/frame (373,9s para 360 frames), contra ~0,5s/frame sem o filtro` -> Evite `backdrop-filter: blur()` em cenas renderizadas via Playwright headless; prefira fundos semi-opacos com gradiente sutil, borda hairline (`1px`) e sombra leve para manter o acabamento com ~2x mais velocidade.
