# Contratos de Dados — TownRise (`v0.19`)

Referência rápida dos esquemas reais esperados pelos módulos de simulação e UI.

## `data/buildingsData.js`

```js
buildingId: {
    name: "Nome em pt-BR",
    spriteSize: "sm" | "md" | "lg",         // classes .map-item-{sm|md|lg}
    spritePlace: "city" | "farms" | "manufactories", // #map-{spritePlace}
    description: "",                        // texto em pt-BR exibido no tooltip
    jobs: { [popId]: number },              // opcional; popId em popsData.js
    build: { [resourceId]: number },        // custo de construção
    maintenance: { [resourceId]: number },  // consumo por prédio por tick
    winter_needs: { [resourceId]: number }, // opcional; consumo extra no inverno
    production: { [resourceId]: number },   // produção base por prédio por tick
    popLimit: number,                       // opcional; usado por habitações
}
```

- **Sprite obrigatório:** `img/buildings/<buildingId>.png`.
- **Menu obrigatório:** incluir `<buildingId>` em `const buildings` em `scripts/ui/buildingsUI.js` nas categorias existentes:
  - `farm`: agricultura (`farm`, `cropField`, `orchard`)
  - `house`: habitações (`shack`, `house`, `nobleHouse`)
  - `manufacture`: manufaturas (`dairy`, `mill`, `brickyard`, `sawmill`)
  - `businesses`: negócios (`bakery`, `tavern`)
  - `handicraft`: ofícios (`tailorsmith`, `armory`, `blacksmith`, `barracks`)
  - `resources`: recursos (`huntingCabin`, `foundry`, `lumbermill`, `mine`, `deepMine`)

## `data/resourcesData.js`

```js
resourceId: {
    name: "Nome em pt-BR",
    type: "special" | "food" | "raw food" | "beverage"
        | "raw material" | "refined material" | "end product" | "luxury",
}
```

- Os 8 valores de `type` acima são mapeados diretamente em `resourcesUI()` (`scripts/ui/ui.js`). Qualquer outro valor não aparece no painel.
- **Ícone obrigatório:** `img/icons/<resourceId>.png`.

## `data/popsData.js`

```js
popId: {
    name: "Nome em pt-BR",
    food_consumption: number,              // consumo diário de comida por cidadão
    consumption: { [resourceId]: number }, // apenas chaves existentes em resourcesData.js
}
```

- **Ícone obrigatório:** `img/icons/<popId>.png`.
- A chave especial `idle` representa cidadãos ociosos (não recebe slider em `professionsUI()`).

## `data/eventsData.js`

```js
eventId: {
    rareness: number, // Recomendado evoluir para () => number em R0.4
    title: "Título em pt-BR",
    image: true | false,
    message: "HTML estático confiável em pt-BR",
    onTrigger: () => {},
    condition: () => boolean,
    modifier: "modifierId", // opcional; deve existir em modifiersData.js
}
```

- **Imagem obrigatória se `image: true`:** `img/events/<eventId>.webp`.
- Nota: na `v0.19`, `events.js` sorteia com `rand(0, evt.rareness) == 0` (probabilidade `1 / rareness` por dia) após `totalDays > 90`.

## `data/modifiersData.js`

```js
modifierId: {
    name: "Nome em pt-BR",
    duration: number, // Recomendado evoluir para () => number em R0.4
    description: ["+20% de Felicidade"], // deve bater exatamente com effect()
    effect: () => {
        game.impacts.happiness *= 1.2;
    },
}
```

- **Ícone obrigatório:** `img/icons/modifiers/<modifierId>.png`.
- Atenção à convenção de multiplicadores:
  - `+X%` => `*= 1 + X/100` (ex.: `+200%` => `*= 3`, não `*= 4`).
  - `-X%` => `*= 1 - X/100` (ex.: `-60%` => `*= 0.4`, não `*= 0.6`).
- `game.impacts` é resetado para `1` ao final de cada `gameTick()` (`scripts/gameTick.js`), portanto `effect()` deve ser idempotente por tick.
