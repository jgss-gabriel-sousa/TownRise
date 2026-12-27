# Estrutura `.agents/` — TownRise

Esta pasta concentra as customizações específicas do repositório **TownRise (`v0.19`)** para agentes de IA, organizadas com *progressive disclosure* para manter o contexto enxuto.

## Organização

```text
.agents/
├── README.md
├── rules/
│   ├── 01-architecture-and-stack.md     # always_on: stack, fronteiras e convenções
│   ├── 02-simulation-invariants.md      # model_decision: matemática, economia, eventos
│   ├── 03-security-and-persistence.md   # model_decision: XSS, save/load, dependências
│   └── 04-assets-ui-and-performance.md  # model_decision: DOM, Tippy, áudio, assets, CSS
└── skills/
    ├── audit-assets-and-data/           # script executável de integridade de dados e assets
    ├── add-game-content/                # checklist + contratos de data/*.js
    ├── simulation-verification/         # validação de invariantes + armadilhas da v0.19
    ├── execute-roadmap-phase/           # execução das fases R0.1–R3.2 com DoD
    └── atomic-commits/                  # commits Git atômicos com Conventional Commits
```

## Como usar

- **Regras:** Carregadas automaticamente conforme o `trigger` (`always_on` ou `model_decision`). O arquivo `AGENTS.md` na raiz resume as diretrizes essenciais.
- **Skills:** Ativadas sob demanda quando a tarefa envolve o domínio correspondente. Documentos extensos ficam em `references/` para não poluir o contexto.
- **Auditoria rápida de integridade (manual ou em CI):**
  ```powershell
  # Sai com código 1 se houver erros críticos (ideal para CI)
  node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs

  # Apenas relatório (exit code 0)
  node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs --report-only
  ```

## Sobre `hooks.json`

Este repositório ainda **não** possui `.agents/hooks.json` intencionalmente: no estágio atual (`v0.19`), não há `package.json`, linter nem suíte de testes automatizados (previstos na tarefa `R1.3` do roadmap). Como hooks são síncronos e rodam no loop crítico do agente, adicioná-los agora traria overhead sem um conjunto estável de checks rápidos.

**Quando ativar `hooks.json`:** após concluir `R0.5` e `R1.3`, criar um hook `PostToolUse` leve em `write_file|edit_file` (ou `Stop`) executando `check-integrity.mjs` e `node --test` com timeout curto (`10s`).
