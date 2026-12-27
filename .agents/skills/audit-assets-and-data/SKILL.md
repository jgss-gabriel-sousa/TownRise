---
name: audit-assets-and-data
description: >-
  Audita a integridade cruzada entre data/*.js, scripts/ui/buildingsUI.js,
  index.html, stylesheets ativos e assets (img/, songs/, scripts/libs/) no
  TownRise. Use sempre após modificar catálogos de dados, HTML, CSS, imagens,
  áudios ou antes de concluir uma tarefa ou PR.
---

# Auditoria de Assets e Dados — TownRise

Este procedimento executa o validador estático zero-dependência para capturar
referências quebradas, IDs duplicados, inconsistências entre dados e UI, e
excesso de assets no repositório.

## Como executar

A partir da raiz do repositório:

```powershell
# Modo padrão / CI: retorna exit code 1 se houver erros críticos
node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs

# Modo informativo: imprime o relatório completo com exit code 0
node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs --report-only
```

## O que é verificado

1. **`buildingsData.js`:** existência de `img/buildings/<id>.png`, presença no menu em `scripts/ui/buildingsUI.js`, existência dos recursos de `build`/`maintenance`/`winter_needs`/`production` em `resourcesData.js` e das profissões de `jobs` em `popsData.js`.
2. **`resourcesData.js`:** existência de `img/icons/<id>.png`, validade do campo `type` perante `resourcesUI()` em `scripts/ui/ui.js` e recursos exigidos em `maintenance` sem nenhum produtor em `buildingsData.js`.
3. **`popsData.js`:** existência de `img/icons/<id>.png` e validade dos itens de `consumption` em `resourcesData.js`.
4. **`eventsData.js` e `modifiersData.js`:** existência de `img/events/<id>.webp` (quando `image: true`), correspondência `event.modifier` -> `modifiersData` e ícone `img/icons/modifiers/<id>.png`.
5. **`index.html`:** detecção de atributos `id` duplicados (ignorando comentários HTML) e verificação de caminhos locais `src`/`href`.
6. **CSS ativo:** segue `<link rel="stylesheet">` e `@import` locais (a partir de `index.html`) e valida todos os `url(...)` locais.
7. **Higiene e peso (avisos):** `unused/`, `*.pdn`, `songs/battle/`, `styles/deprecated.css`, `scripts/libs/*.map`, `sourceMappingURL` ausentes e ícones em `img/icons/*.png` maiores que 20 KB.

## Interpretação da saída

- **`ERROR` (bloqueador):** Deve ser corrigido antes de considerar a tarefa pronta (assets 404, IDs duplicados no HTML, recursos/profissões inexistentes, edifício fora do menu ou sem sprite).
- **`WARNING` (aviso):** Débito conhecido ou oportunidade de otimização (ex.: `gold` em `maintenance` sem produtor, `soldier.png` pesado, assets `unused/` ou `songs/battle/`). Trate conforme o escopo da tarefa/roadmap.

## Script

- [check-integrity.mjs](./scripts/check-integrity.mjs)
