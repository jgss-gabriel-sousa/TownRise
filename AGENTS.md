# TownRise — Guia para Agentes

TownRise (`v0.19`) é um city-builder medieval 100% client-side em Vanilla HTML/CSS/ES Modules (`type="module"`), hospedado estaticamente no GitHub Pages, com UI em `pt-BR` e arquitetura orientada a dados (`data/*.js`).

## Regras de Ouro

1. **Preserve a stack estática:** Não introduza frameworks SPA (React/Vue/etc.) nem build obrigatório de runtime sem aprovação explícita. Prefira refatorações incrementais em Vanilla JS e ferramentas leves de dev (Node test runner, scripts de verificação).
2. **Separe simulação de DOM:** Evolua `scripts/*.js`, `scripts/buildings/*.js` e `scripts/time/*.js` como lógica pura (sem `document`/`Swal`); mantenha renderização, tooltips (Tippy) e modais (SweetAlert2) exclusivamente em `scripts/ui/*.js`.
3. **Proteja as invariantes da simulação:** Garanta `population >= 0`, `idle + sum(profissões) === population`, conservação do consumo alimentar, cadeias produtivas fechadas (sem recursos órfãos) e consistência entre descrições e multiplicadores de eventos/modificadores.
4. **Zero XSS e persistência íntegra:** Nunca injete `villageName`, dados de `localStorage` ou entradas de usuário via `innerHTML` ou `allowHTML: true` sem escape. Separe estado persistível (`schemaVersion`) de handles/caches de runtime.
5. **Valide antes de concluir:** Ao alterar `data/*.js`, `index.html`, `styles/`, `img/` ou `songs/`, execute `node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs`.

## Estrutura `.agents/`

### Regras (`.agents/rules/`)
- `01-architecture-and-stack.md` — Stack, fronteiras de módulos, convenções e higiene (`always_on`).
- `02-simulation-invariants.md` — Invariantes demográficas, econômicas, inverno, eventos e zero `NaN`/`Infinity` (`model_decision`).
- `03-security-and-persistence.md` — Anti-XSS, Save/Load versionado, backup seguro e dependências externas (`model_decision`).
- `04-assets-ui-and-performance.md` — HTML sem IDs duplicados, performance de Tippy/DOM, áudio, assets e CSS (`model_decision`).

### Skills (`.agents/skills/`)
- `audit-assets-and-data/SKILL.md` — Audita integridade cruzada entre `data/*.js`, `buildingsUI.js`, `index.html`, CSS e assets (`scripts/check-integrity.mjs`).
- `add-game-content/SKILL.md` — Procedimento e contratos para adicionar edifícios, recursos, profissões, eventos ou modificadores.
- `simulation-verification/SKILL.md` — Verificação de invariantes da simulação e catálogo de armadilhas conhecidas da `v0.19`.
- `execute-roadmap-phase/SKILL.md` — Execução disciplinada das fases `R0.1`–`R3.2` do roadmap com Definition of Done verificável.
- `atomic-commits/SKILL.md` — Organiza e realiza commits Git em pequenos incrementos atômicos com Conventional Commits.
