# Roadmap Priorizado — TownRise (`v0.19` -> `v0.21` Beta Estável)

## Versionamento por Fase

Ao concluir uma fase completa, atualize `<span id="game-version">X.Y.Z</span>` em `index.html` e crie a tag Git anotada correspondente:

| Fase | Versão | Tag | Marco |
|---|---|---|---|
| Fase 0 | `0.19.1` | `v0.19.1` | Estabilização, segurança e correção de bugs críticos |
| Fase 1 | `0.20.0` | `v0.20.0` | Completude do core, testes e limpeza |
| Fase 2 | `0.21.0` | `v0.21.0` | Arquitetura, performance, CSP e UX core (Beta Estável) |
| Fase 3 | `0.22.0` | `v0.22.0` | Evolução de produto (Conhecimento e Combate) |

## Fase 0: Estabilização, Segurança & Correção de Bugs Críticos (`v0.19.1`)

| ID | Tarefa | Prioridade | Esforço | Dep. | Definition of Done (Verificável) |
|---|---|---|---|---|---|
| **R0.1** | Corrigir XSS e Save/Load (`load-save.js`, `load-saveUI.js`, `handleInput.js`) | Crítica | P | — | `<img src=x onerror=alert(1)>` no nome renderiza como texto literal; cancelar modal não altera `localStorage`; carregar vila `easy` preserva prédios/estoque/estação/clima; `schemaVersion` gravado. |
| **R0.2** | Corrigir invariantes demográficas e sliders (`population.js`, `game.js`, `ui.js`) | Crítica | P | — | `population >= 0` sempre; Game Over em `population <= 0`; `homelessDeaths` retorna `0` se `population <= popLimit`; `idle + sum(profissões) === population`. |
| **R0.3** | Corrigir comida, demolição e inverno (`pops.js`, `buildings.js`, `homes.js`) | Crítica | M | — | Consumo diário converge para `sum(pop * food_consumption * diff)`; demolição bloqueia `game[id] < qty` e reembolsa `qty * 0.5`; falta de madeira no inverno reduz `popLimit`. |
| **R0.4** | Corrigir Eventos e Modificadores (`eventsData.js`, `modifiersData.js`, `events.js`, `month.js`) | Crítica | P | — | `plague *= 3`, `drought *= 0.4`; `rareness`/`duration` avaliados em runtime (funções); `Object.keys(eventsData)` embaralhado; `spring_festival` balanceado. |
| **R0.5** | Corrigir áudio, IDs duplicados e assets 404 (`sound.js`, `options.js`, `index.html`, `style.css`, `buildingsUI.js`) | Alta | P | — | Música troca ao fim de cada faixa; zero `NotAllowedError` no load; volume consistente; zero IDs duplicados no HTML; zero 404s em runtime. |

## Fase 1: Completude do Core & Qualidade Verificável

| ID | Tarefa | Prioridade | Esforço | Dep. | Definition of Done (Verificável) |
|---|---|---|---|---|---|
| **R1.1** | Fechar ciclo de `gold` e decidir `wine`/`barracks` | Alta | M | R0.3 | Todo recurso em `maintenance` de prédio construível possui ≥1 fonte sustentável de produção ou tem exigência removida; zero cadeias travadas em `.lack` por design. |
| **R1.2** | Implementar `lifeQuality` real e desbloquear `plague` | Alta | P | R0.4 | `lifeQuality` varia dinamicamente em `[0, 1]`, está visível na UI e permite disparo legítimo de `plague` quando `< 0.95`. |
| **R1.3** | Desacoplar simulação do DOM + testes unitários + CI | Alta | M | R0.1–R0.4 | Tick de simulação roda em Node sem DOM; ≥15 testes de invariantes + `check-integrity.mjs` rodando em GitHub Actions. |
| **R1.4** | Limpeza de código morto, `funcs.js`, assets não usados e reset legado de highscore | Média | P | R0.5 | Remoção de `popUI.js` (`setInterval` 100ms), `log.js` morto, `deprecated.css`, `combat.css` do `index.html`, `.pdn`, `popper.min.js.map`, `unused/`, `songs/battle/*`; remoção do wipe automático de `mv-highscore` ao mudar `#game-version` em `gameBootstrap()` e comparação numérica segura em `checkHighScore()`; peso do site ≤11 MB. |

## Fase 2: Arquitetura, Performance, Segurança & Observabilidade

| ID | Tarefa | Prioridade | Esforço | Dep. | Definition of Done (Verificável) |
|---|---|---|---|---|---|
| **R2.1** | Otimizar renderização/Tippy e eliminar mutações na UI | Média | M | R1.3 | Tooltips atualizados sob demanda (`onShow`/ativo); zero `innerHTML +=` em containers ativos; `toolsAccessCalc`/`aleAccessCalc` puras; timer só roda após `gameStarted`. |
| **R2.2** | Remover SPOF FontAwesome + CSP + Créditos | Média | P | — | `893953f084.js` removido; 3 ícones de clima em SVG inline funcionando offline; modal de Créditos lendo `data/credits.json`; `<meta CSP>` sem violações. |
| **R2.3** | UX core: Highscore, Export/Import save, auto-save, responsividade | Média | M | R0.1, R1.3 | Highscore visível em formato estruturado/versionado (`{ score, version, difficulty }`) migrando `mv-highscore` legado sem wipe em bumps de versão (reset apenas manual); Export/Import `.json` validado pelo `deserializeState()`; auto-save opcional; layout sem cortes em `> 768px` e `< 960px`. |

## Fase 3: Evolução de Produto (Pós-Estabilização)

| ID | Tarefa | Prioridade | Esforço | Dep. | Definition of Done (Verificável) |
|---|---|---|---|---|---|
| **R3.1** | Sistema de Conhecimento (`knowledge`) / Tecnologias | Baixa | G | R1.1–R1.3 | Prédio gerador + ≥3 tecnologias desbloqueáveis com testes. |
| **R3.2** | Sistema Militar / Combate e Outras Cidades | Baixa | G | R1.1, R1.3, R2.1 | Recrutamento, manutenção, combate sem leak de `setInterval`, persistência e testes. |

## Release Criteria (`v0.21` — Pronto para Beta Público)
- Zero vetores de XSS e CSP básica ativa.
- Invariantes matemáticas cobertas por testes automatizados.
- Save/Load versionado, rollback íntegro e sem perda em `easy`.
- Zero erros no console, zero 404s, áudio contínuo e estável em `10x` por ≥10 anos simulados.
- CI rodando testes + `check-integrity.mjs` e créditos visíveis na UI.
