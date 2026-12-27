# Armadilhas Conhecidas da Base `v0.19`

Catálogo de defeitos reais mapeados na auditoria inicial. Verifique se cada item ainda existe ou já foi resolvido ao mexer no arquivo correspondente.

| Área | Arquivo / Local | Armadilha |
|---|---|---|
| XSS no Load | `scripts/ui/load-saveUI.js` (`let html;`, `innerHTML`) | `html` começa `undefined` (gera string `"undefined"`) e `villageName` é inserido sem escape HTML. |
| Backup corrompido | `scripts/load-save.js` (`villages = villagesBackup`) | Copia referência, não valor; `splice`/`push` corrompem backup; cancelar modal lança `"error"` e grava `"null"`. |
| Save `easy` sobrescrito | `scripts/handleInput.js` (`startSequence("load-game")`) + `scripts/game.js` (`gameStartItems`) | Carregar vila `easy` reexecuta `gameStartItems()` e sobrescreve `lumbermill`, `cropField`, `house` e `meat`. |
| População negativa | `scripts/population.js` (`hungryDeaths`, `homelessDeaths`, `cold`) + `scripts/game.js` (`checkGameOver`) | Subtrai sem clamp `>= 0`; `!game.population` é falso para números negativos, travando o Game Over. |
| Ressurreição sem-teto | `scripts/population.js` (`homelessDeaths`) | Quando `population < popLimit`, `homelessPops` é negativo -> `popDeath` negativo -> `population -= popDeath` soma cidadãos. |
| Trabalhadores fantasmas | `scripts/ui/ui.js` (`professionsStat`) | Após mortes, apenas zera `idle` se negativo, sem reduzir os sliders das profissões. |
| Consumo de comida `1/v²` | `scripts/pops.js` (`foodConsumption`) | Divide pesos por `variation` e depois divide `baseCsmpt` novamente por `variation`; usa `0.0001` quando sem comida. |
| Recurso `gold` órfão | `data/buildingsData.js` (`mill`, `bakery`, `foundry`, `barracks`) | Exigem `gold` em `maintenance`, mas não há nenhuma fonte de produção no jogo. |
| Exploit de demolição | `scripts/buildings.js` (`destroyBuilding`) + `scripts/handleInput.js` | Não checa `game[id] >= qty`, não multiplica reembolso por `qty` e lê ID por índice fixo `classList[3].substring(4)`. |
| Inverno inoperante | `scripts/gameTick.js` + `scripts/buildings.js` + `scripts/buildings/homes.js` | `winter_needs` não seta `wood_lack`; `homes()` lê o flag antes de `resourcesCalc()`. |
| Eventos e modificadores | `data/eventsData.js`, `data/modifiersData.js`, `scripts/events.js`, `scripts/game.js` | `plague` inatingível (`lifeQuality = 1` fixa); `rareness`/`duration` avaliados no `import`; `plague` `+200%` aplica `*= 4`; `drought` `-60%` aplica `*= 0.6`; `spring_festival` tem `rareness: 2`; `shuffleArr(eventsData)` recebe objeto (no-op). |
| Áudio e volume | `scripts/sound.js` + `scripts/ui/options.js` | `addEventListener('ended', setTimeout(...))` invoca na hora; `setInterval` gera spam de `NotAllowedError`; volume `/4` vs valor bruto. |
| Mutações na UI | `scripts/ui/tooltips.js` + `scripts/gameTick.js` | `setInterval(750ms)` roda na tela inicial, gera `Infinity`/`NaN` com `food_consumption === 0` e chama `toolsAccessCalc`/`aleAccessCalc`, que mutam `game.*_lack`. |
| Bugs em `funcs.js` | `scripts/funcs.js` (`balance`, `resourceBalanceNumberFormat`, `accentsTidy`) | `else if (number < 1)` inatingível após `if (number < 10)`; retorno `undefined` em 10..99 com `precision < 0`; `for (i in ...)` sem declaração lança `ReferenceError` em ES Module. |
| Seletor sem ponto | `scripts/ui/buildingsUI.js` (`buildingsBootstrap`) | `querySelectorAll("map-"+b)` falta `.` da classe CSS. |
| ID duplicado | `index.html` | `id="options"` aparece no menu inicial e no painel interno. |
| Wipe legado de Highscore | `scripts/game.js` (`gameBootstrap`, `checkHighScore`) | Compara `mv-game-version` com `#game-version` e zera `mv-highscore` a cada bump de versão; `checkHighScore` compara número com string do `localStorage` (planejado para `R1.4`/`R2.3`). |
