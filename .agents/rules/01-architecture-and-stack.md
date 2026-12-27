---
description: Convenções de arquitetura, stack estática, fronteiras de módulos e higiene de código do TownRise.
trigger: always_on
---

# Arquitetura e Stack — TownRise

## Stack vigente
- **Runtime:** HTML5, CSS3 e Vanilla JavaScript com ES Modules nativos (`<script type="module">`), hospedado estaticamente no GitHub Pages.
- **Bibliotecas em `scripts/libs/`:** `sweetalert2@11.6.9`, `@popperjs/core@2.11.6`, `tippy-bundle.umd.min.js` e `893953f084.js` (FontAwesome Kit — SPOF externo a substituir por SVG inline).
- **Decisão arquitetural:** Preservar arquitetura *data-driven* e zero-backend. Não migrar para frameworks SPA nem exigir bundler em runtime sem aprovação explícita.

## Fronteiras de módulos
1. **`data/*.js`:** Catálogos declarativos (`buildingsData.js`, `resourcesData.js`, `popsData.js`, `eventsData.js`, `modifiersData.js`, `armyData.js`) e estado inicial (`gameData.js`).
   - Proibido executar efeitos colaterais de DOM ou sortear valores aleatórios no momento do `import`.
2. **`scripts/*.js`, `scripts/buildings/*.js`, `scripts/time/*.js`:** Motor de simulação.
   - Ao editar ou extrair funções, desacoplar lógica de domínio de `document`, `window` e `Swal.fire` para permitir testes em Node.
3. **`scripts/ui/*.js`:** Camada de apresentação (DOM, Tippy, SweetAlert2).
   - Nunca mutar estado de simulação (`game.*_lack`, recursos, população) dentro de funções de renderização ou callbacks de tooltip.
4. **Ordem de inicialização:** Não depender de listeners no top-level de um módulo esperando que outro módulo já tenha criado nós no DOM (como `.professions-slider` em `scripts/handleInput.js`).

## Convenções e higiene
- **Idioma:** Textos visíveis ao jogador em `pt-BR`; identificadores de código e chaves de dados em inglês (`camelCase` para edifícios/profissões/campos, `snake_case` quando já adotado em eventos/modificadores).
- **Flags de estado:** Usar `gameStarted` e `gamePaused` (remover duplicatas mortas `isStarted` e `isPaused` de `data/gameData.js` quando refatorar o módulo).
- **Código morto e assets de rascunho:** Não reintroduzir funções desativadas (`scripts/ui/popUI.js`, `scripts/ui/log.js` com `return;` imediato, `pauseError()`), código comentado extenso, `*.pdn`, `unused/` ou `styles/deprecated.css` no fluxo de produção.
- **Utilidades numéricas:** Reutilizar ou consolidar formatação em `scripts/funcs.js` (`Intl.NumberFormat('pt-BR')`), evitando branches inatingíveis (`else if (n < 1)` após `if (n < 10)`) e variáveis implícitas globais em ES Module (`for (const i in ...)`).
