---
description: Diretrizes de segurança (anti-XSS, CSP), persistência íntegra em localStorage e gestão de dependências externas. Aplicar ao editar load-save, modais SweetAlert2, tooltips Tippy ou libs externas.
trigger: model_decision
---

# Segurança e Persistência

## Prevenção de XSS
- Nunca interpolar `villageName`, conteúdo vindo de `localStorage`, parâmetros de URL ou texto do usuário em `innerHTML`, `insertAdjacentHTML`, `Swal.fire({ html })` ou `tippy({ allowHTML: true })` sem escape HTML explícito.
- Para `<option>` e listas dinâmicas (como `scripts/ui/load-saveUI.js`), criar nós via `document.createElement("option")` e definir `.value` e `.textContent` — isso também evita bugs de inicialização como `let html;` virando `"undefined"`.
- Sempre que `allowHTML: true` for necessário para marcação estática do próprio código, escapar quaisquer valores dinâmicos por helper único `escapeHTML()`.

## Save / Load íntegro e versionado
- Separar `serializeState()` e `deserializeState()` em `scripts/load-save.js`:
  - Persistir **apenas** estado de domínio + `schemaVersion` (inteiro incremental).
  - **Não** persistir `gameTick` (handle de `setTimeout`), caches derivados (`*_production`, `*_consumption`, `*_totalProduction`, `*_totalConsumption`, `*_balance`, `*_lack`), flags efêmeras de UI (`destroyBuildingCheck`) ou funções.
- Ao atualizar a lista de vilas salvas, fazer cópia profunda (`structuredClone` ou `JSON.parse(JSON.stringify(...))`) antes de usar `splice`/`push`.
- Cancelar o modal de nome da vila é um fluxo normal (abortar sem alterar `localStorage`, nunca cair em `catch` e gravar `"null"`).
- **Nunca** executar `gameStartItems()` no fluxo `"load-game"` (isso sobrescreve prédios e comida de saves `easy`).
- Ao carregar uma vila (`loadGame`), restaurar o estado completo da UI: classe sazonal do `#map`, ícone de clima, sliders de profissão, lista de saves e estado de pausa.
- Ao evoluir `data/gameData.js`, fornecer valores padrão seguros no `deserializeState()` para saves de versões anteriores (evitando campos `undefined`).

## Dependências externas e SPOFs
- Não adicionar CDNs, kits ou scripts externos sem justificativa e SRI (`integrity` + `crossorigin`).
- Planejar remoção do FontAwesome Kit (`scripts/libs/893953f084.js`, token fixo em conta gratuita) substituindo `fa-sun`, `fa-cloud-rain` e `fa-snowflake` por SVGs inline.
- Ao endurecer a segurança (`R2.2`), configurar `<meta http-equiv="Content-Security-Policy">` compatível com o GitHub Pages sem violações no console.
- Manter versões e licenças das libs em `scripts/libs/` documentadas.
