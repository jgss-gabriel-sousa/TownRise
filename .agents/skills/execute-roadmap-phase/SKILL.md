---
name: execute-roadmap-phase
description: >-
  Guia de execução incremental das fases e tarefas do roadmap de estabilização
  e evolução do TownRise (R0.1–R3.2). Use quando o usuário pedir para executar
  uma fase, tarefa ou item específico do roadmap.
---

# Executar Fase do Roadmap — TownRise

Consulte [roadmap.md](./references/roadmap.md) para dependências, prioridades, riscos e critérios de aceitação (`Definition of Done`) de cada item.

## Fluxo de execução

1. **Identifique o item/fase alvo** (ex.: `R0.1`, `Fase 0`) em `roadmap.md`.
2. **Verifique dependências e decisões em aberto:**
   - Confirme se as dependências diretas já estão concluídas.
   - Se o item exigir decisão de game design (ex.: origem de `gold` em `R1.1`, destino de `barracks`/`combat` em `R0.5`/`R3.2`), alinhe com o usuário antes de implementar.
3. **Implemente de forma incremental:**
   - Altere apenas os arquivos necessários ao escopo do item (evite reescritas amplas ou mistura de fases).
   - Siga as regras aplicáveis em `.agents/rules/`.
4. **Verifique contra o Definition of Done (DoD):**
   - Execute `node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs`.
   - Execute as verificações específicas listadas no DoD do item (e consulte a skill `simulation-verification` quando tocar regras de simulação ou save/load).
5. **Reporte status objetivo:**
   - Liste o que mudou (com links para os arquivos), cada critério do DoD marcado como cumprido ou pendente e eventuais desvios ou riscos residuais.
