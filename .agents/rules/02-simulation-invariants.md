---
description: Invariantes matemáticas da simulação (demografia, economia, alimentação, inverno, eventos e modificadores). Aplicar ao editar data/*.js ou lógica de simulação em scripts/.
trigger: model_decision
---

# Invariantes da Simulação

## Demografia e mão de obra
- `game.population` **nunca** pode ser `< 0`. Faça clamp com `Math.max(0, ...)` após toda subtração de mortalidade.
- Condição de Game Over (`checkGameOver` em `scripts/game.js`) deve testar `game.population <= 0`, nunca apenas `!game.population`.
- Em `homelessDeaths()` (`scripts/population.js`), calcular `const homelessPops = Math.max(0, game.population - game.popLimit)` e retornar `0` quando não houver sem-teto. Nunca permitir `popDeath < 0`.
- Sempre que a população diminuir, rebalancear os valores alocados por profissão (e seus sliders na UI) para garantir a invariante:
  `game.idle + sum(profissões_alocadas) === game.population`.

## Economia, alimentação e construção
- **Consumo alimentar (`scripts/pops.js`):** Normalizar a demanda pela soma dos **pesos disponíveis** dos alimentos com estoque `> 0`. Nunca dividir os pesos por `variation` e depois dividir `baseCsmpt` novamente por `variation`, nem usar `variation = 0.0001` (que multiplica o consumo por até `10.000x`).
- **Cadeias produtivas fechadas:** Todo recurso listado em `maintenance` de um edifício construível deve possuir ao menos uma fonte sustentável de produção (ex.: definir fonte para `gold` ou remover sua exigência temporariamente). Não deixar bens referenciados em `popsData.consumption` ausentes de `resourcesData` (ex.: `wine`).
- **Demolição (`destroyBuilding` em `scripts/buildings.js`):** Validar `game[id] >= qty` e `qty > 0` antes de decrementar, e multiplicar o reembolso por `qty` (`building.build[n] * 0.5 * qty`). Nunca extrair ID do edifício por índice fixo de `classList[3]`; use `data-building-id`.

## Ordem de tick e inverno
- `winter_needs` precisa sinalizar escassez de madeira (`wood_lack`) **antes** de `homes()` (`scripts/buildings/homes.js`) calcular a penalidade de `popLimit`. Não depender apenas da falta marcada no final do tick em `resourcesCalc()`.

## Eventos e modificadores
- `rareness` e `duration` (`data/eventsData.js`, `data/modifiersData.js`) devem ser avaliados dinamicamente (ex.: funções), nunca calculados uma única vez no `import` do módulo.
- Embaralhar `Object.keys(eventsData)` (nunca passar o objeto `eventsData` diretamente para `shuffleArr()`).
- Garantir fidelidade exata entre texto exibido ao jogador e fator aplicado: `+200%` equivale a `*= 3`, `-60%` equivale a `*= 0.4`.
- Toda `condition()` deve ser alcançável no estado real do jogo (ex.: `plague` exige `lifeQuality < 0.95`, portanto `lifeQuality` precisa variar dinamicamente).

## Proteção numérica
- Proteger todas as divisões por `food_consumption`, `population`, `lastYear_population`, `inputConsumption` e `*_jobs` contra `0`, evitando `NaN` e `Infinity` na simulação e nos tooltips.
