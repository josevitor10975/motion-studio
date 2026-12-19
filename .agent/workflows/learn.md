# Workflow `/learn` — Evolução Contínua do Estúdio

Execute este workflow sempre que o usuário digitar `/learn` após um vídeo, teste de render ou rodada de ajustes.

## Passo a Passo Obrigatório

1. **Revisar a Conversa Atual**
   - Analise todos os erros encontrados, alertas do checkpoint `--keyframes`, correções de layout/timing/áudio e feedbacks diretos do usuário na sessão atual.
   - Ignore comentários subjetivos pontuais de um único roteiro (ex.: "troque a cor do logo deste vídeo"); foque em aprendizados **reutilizáveis**.

2. **Extrair Regras Técnicas e Objetivas**
   - Transforme cada problema em uma regra curta, verificável e acionável (nunca vaga como "melhorar o contraste" ou "animar melhor").
   - Use obrigatoriamente o formato:
     ```markdown
     - `<Erro observado>` -> `<Regra permanente objetiva com valores/critério quando aplicável>`
     ```

3. **Classificar na Categoria Correta**
   - Atualize `.agent/skills/motion-studio/references/lessons-learned.md` inserindo cada regra na seção correspondente:
     1. `Layout & Proporções`
     2. `Animação & Curvas`
     3. `Áudio & Sincronia`
     4. `Render & Performance`

4. **Consolidar e Enxugar**
   - Se já existir uma regra parecida ou conflitante, **consolide ou substitua** em vez de duplicar.
   - Mantenha o arquivo objetivo e rápido de ler em sessões futuras.

5. **Automatizar Sempre que Possível**
   - Se um aprendizado puder ser detectado ou corrigido automaticamente por código (ex.: nova checagem DOM em `--keyframes`, ajuste de filtro FFmpeg, tratamento de erro ou encoding), atualize diretamente:
     - `.agent/skills/motion-studio/scripts/render-frames.js`
     - `.agent/skills/motion-studio/scripts/build-video.js`
   - Se alterar um script, valide a sintaxe (`node --check <script>`).

6. **Reportar de Forma Curta**
   - Mostre ao usuário um resumo direto contendo:
     - Regras adicionadas/atualizadas (e em qual categoria).
     - Eventuais regras antigas consolidadas/substituídas.
     - Quaisquer melhorias feitas em `render-frames.js` ou `build-video.js`.
