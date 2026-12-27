---
name: simulation-verification
description: >-
  Procedimento para verificar invariantes matemáticas, comportamento sazonal,
  eventos, modificadores e roundtrip de Save/Load no TownRise. Use ao alterar
  fórmulas em scripts/, data/*.js ou ao criar testes de regressão da simulação.
---

# Verificação da Simulação — TownRise

Antes de alterar fórmulas ou diagnosticar bugs, consulte [known-pitfalls.md](./references/known-pitfalls.md) para evitar armadilhas conhecidas da base `v0.19`.

## Checklist de verificação

### 1. Invariantes matemáticas obrigatórias
Para cada mudança em economia, demografia, eventos ou clima, valide:
- `game.population >= 0` em todos os cenários (inclusive fome severa, frio e inverno extremo).
- `checkGameOver()` dispara quando `game.population <= 0`.
- Quando `game.population <= game.popLimit`, `homelessDeaths` resulta em `0` (nunca negativo).
- `game.idle + sum(profissões_alocadas) === game.population` após mortes e ao carregar saves.
- Nenhum recurso ou métrica (`food`, `productivity`, `happiness`, `lifeQuality`, `score`, `*_balance`) assume `NaN` ou `Infinity` (inclusive com `food_consumption === 0` ou `population === 0`).
- Consumo total de comida converge para `sum(pop * food_consumption * diff)` independente de quantos tipos de alimento estão em estoque.
- `destroyBuilding(id, qty)` recusa `qty <= 0` ou `game[id] < qty` e reembolsa proporcionalmente a `qty`.

### 2. Verificação headless em Node (quando a lógica já estiver desacoplada do DOM)
Execute a suíte de testes unitários (quando `R1.3` estiver implantado) ou um script temporário simulando ≥360 dias (1 ano completo) e ≥3.600 dias (10 anos) cobrindo:
- Transição completa `spring -> summer -> autumn -> winter -> spring` com incremento de `year`.
- Inverno sem madeira (`wood === 0`) reduzindo `popLimit` nas habitações.
- Disparo, efeito e expiração de `plague`, `drought` e `spring_festival`.
- Roundtrip `serializeState -> JSON.stringify -> JSON.parse -> deserializeState` em todas as dificuldades (`easy`, `normal`, `hard`), garantindo ausência de perda/sobrescrita e de campos de runtime (`gameTick`, caches `*_lack`).

### 3. Verificação no navegador (mudanças com UI/áudio/save)
- Abrir sem erros no Console e sem 404 na aba Network.
- Testar `villageName` com caracteres especiais e payload HTML (ex.: `<img src=x onerror=alert(1)>`) garantindo renderização literal.
- Cancelar o modal de salvar vila sem alterar o `localStorage`.
- Carregar vila `easy` e confirmar que prédios/estoque não foram sobrescritos.
- Testar velocidade `10x`, troca de faixa de música ao final e ajuste de volume.

### 4. Validação final de assets/dados
```powershell
node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs
```
