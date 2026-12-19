# Biblioteca de Áudio (`assets/sfx/`)

Adicione aqui seus efeitos sonoros (SFX) e trilhas de fundo em formato `.wav` ou `.mp3`.

## Convenção de Nomenclatura

Use **letras minúsculas**, sem espaços nem acentos, com prefixo de categoria + descrição curta (+ variação opcional):

| Prefixo | Uso | Exemplos |
| :--- | :--- | :--- |
| `whoosh_` | Transições, entradas rápidas, cortes | `whoosh_soft_01.wav`, `whoosh_fast_02.mp3` |
| `hit_` | Impacto, revelação de título, batida forte | `hit_sub_01.wav`, `hit_logo_01.mp3` |
| `pop_` | Aparição de badge, ícone, card | `pop_ui_01.wav`, `pop_soft_02.wav` |
| `click_` | Interação de UI, cursor, toggle | `click_crisp_01.wav`, `click_key_01.wav` |
| `riser_` | Tensão antes do clímax / virada de cena | `riser_short_1s.wav`, `riser_build_2s.mp3` |
| `music_` | Trilha sonora / cama musical (bed) | `music_minimal_120bpm.mp3`, `music_tech_120bpm.wav` |

### Dicas de Qualidade
- Prefira `.wav` (48 kHz, 16 ou 24 bit) para SFX curtos (evita padding de encoder MP3 que atrasa o pico em alguns ms).
- Para trilhas longas, `.mp3` (192–320 kbps) ou `.wav` 48 kHz funcionam bem.
- Normalizar arquivos entre `-6 dBFS` e `-1 dBFS` facilita o equilíbrio via `volume` no `audio-cue.json`.

---

## Como usar no `audio-cue.json` de cada projeto

Em `projects/<nome-do-projeto>/audio-cue.json`, liste os timestamps (em milissegundos) alinhados ao Beat Grid:

```json
{
  "cues": [
    { "file": "assets/sfx/music_minimal_120bpm.mp3", "startMs": 0, "volume": 0.35 },
    { "file": "assets/sfx/whoosh_soft_01.wav", "startMs": 500, "volume": 0.8 },
    { "file": "assets/sfx/pop_ui_01.wav", "startMs": 1250, "volume": 0.65 },
    { "file": "assets/sfx/hit_logo_01.wav", "startMs": 4000, "volume": 0.9 }
  ]
}
```

### Campos aceitos por cue
- `file` *(obrigatório)*: Caminho relativo à raiz do estúdio (ex.: `assets/sfx/whoosh_soft_01.wav`), apenas o nome do arquivo dentro de `assets/sfx/`, ou relativo à pasta do projeto.
- `startMs` *(obrigatório)*: Instante de entrada em milissegundos (aceita também `timeMs` ou `atMs`).
- `volume` *(opcional, padrão `1.0`)*: Ganho linear (`0.0` a `2.0`, ex.: `0.35` para trilha de fundo).
- `durationMs` *(opcional)*: Recorta o áudio após essa duração usando `atrim` (útil para trilhas mais longas que o vídeo).
- `fadeOutMs` *(opcional)*: Aplica fade-out suave ao final do recorte ou arquivo.

> Se um arquivo listado não existir no disco, o `build-video.js` avisa no terminal e ignora apenas aquele cue (ou compila só o vídeo caso nenhum cue seja válido).
