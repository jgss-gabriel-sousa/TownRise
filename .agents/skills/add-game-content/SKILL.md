---
name: add-game-content
description: >-
  Checklist e contratos de dados para adicionar ou modificar edifícios,
  recursos, profissões, eventos ou modificadores no TownRise. Use sempre que
  estender os catálogos em data/*.js.
---

# Adicionar Conteúdo ao TownRise

Antes de editar os arquivos em `data/`, consulte [data-contracts.md](./references/data-contracts.md) para os campos exatos, tipos válidos e categorias de menu.

## Passo a passo por tipo

### 1. Novo Edifício
1. Adicione a entrada em `data/buildingsData.js` com `name`, `spriteSize` (`sm`|`md`|`lg`), `spritePlace` (`city`|`farms`|`manufactories`), `description`, `build`, `maintenance`, `production`, e opcionalmente `jobs`, `winter_needs` e `popLimit`.
2. Garanta que todo recurso usado exista em `data/resourcesData.js` e toda profissão em `jobs` exista em `data/popsData.js`.
3. Adicione o ID na categoria correta do array `const buildings` em `scripts/ui/buildingsUI.js`.
4. Adicione o sprite `img/buildings/<id>.png`.
5. Se exigir lógica especial por estação/clima, adicione módulo em `scripts/buildings/<id>.js` e chame-o em `buildingsUpdate()` (`scripts/buildings.js`) respeitando a ordem de tick.

### 2. Novo Recurso
1. Adicione a entrada em `data/resourcesData.js` com `name` (`pt-BR`) e `type` pertencente aos 8 tipos aceitos por `resourcesUI()` em `scripts/ui/ui.js`.
2. Adicione o ícone leve (`< 20 KB`) em `img/icons/<id>.png`.
3. Garanta que todo recurso em `maintenance` de prédio construível tenha ao menos uma fonte sustentável de produção (ou documente a exceção no roadmap).

### 3. Nova Profissão
1. Adicione a entrada em `data/popsData.js` com `name`, `food_consumption` e `consumption` (somente recursos existentes em `data/resourcesData.js`).
2. Adicione o ícone em `img/icons/<id>.png`.
3. Verifique se ao menos um edifício gera vagas em `jobs.<id>`.

### 4. Novo Evento e/ou Modificador
1. Se houver efeito contínuo, adicione o modificador em `data/modifiersData.js` e o ícone `img/icons/modifiers/<modId>.png`.
   - Avalie `duration` dinamicamente (função), nunca congele `rand(...)` no `import`.
   - Garanta que `description` reflita exatamente o fator matemático em `effect()` (`+200%` => `*= 3`, `-60%` => `*= 0.4`).
2. Adicione o evento em `data/eventsData.js`:
   - Avalie `rareness` dinamicamente (função) se depender do estado de `game`.
   - Garanta que `condition()` seja alcançável com os valores reais de `game`.
   - Se `image: true`, adicione `img/events/<eventId>.webp`.

## Validação obrigatória

Execute o script de integridade e corrija todos os erros antes de finalizar:

```powershell
node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs
```
