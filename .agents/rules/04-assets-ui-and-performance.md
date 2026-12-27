---
description: Diretrizes de DOM, performance de renderização/Tippy, sistema de áudio, integridade de assets e CSS. Aplicar ao editar index.html, styles/*.css, scripts/ui/*.js, scripts/sound.js ou assets.
trigger: model_decision
---

# Assets, UI e Performance

## Integridade de DOM e HTML
- Proibido `id` duplicado em `index.html` (ex.: corrigir `id="options"` presente no menu inicial e no painel interno).
- Evitar `innerHTML +=` em containers com filhos existentes ou instâncias Tippy (`#map-*`, `#active-modifiers`, `#pop-deaths`, `#buildings-menu2`): isso destrói e recria nós irmãos, quebrando listeners e tooltips. Usar `insertAdjacentHTML("beforeend", ...)` ou `appendChild()`.
- Corrigir seletores CSS em JS (ex.: `.map-` em vez de `map-` em `querySelectorAll`).

## Performance de renderização e pureza da UI
- Em velocidade `10x` (75ms), não chamar `_tippy.setContent()` para todos os 19 recursos e 21 edifícios a cada tick. Atualizar tooltips sob demanda (`onShow`) ou apenas para o tooltip atualmente aberto.
- Não iniciar `setInterval` de UI na tela inicial antes de `gameStarted` (e remover o `setInterval(popUpdate, 100)` morto).
- Funções de cálculo consumidas por tooltips (`toolsAccessCalc`, `aleAccessCalc`, `seasonProductivityCalc`) devem ser **puras** — nunca mutar `game.tools_lack` ou `game.ale_lack` ao serem lidas pela UI.

## Sistema de áudio (`scripts/sound.js` e `scripts/ui/options.js`)
- Respeitar política de autoplay dos navegadores: iniciar reprodução apenas após interação do usuário (sem `setInterval` gerando `NotAllowedError` no console).
- No evento `ended`, passar uma função callback (`() => setTimeout(soundtrack, delay)`), nunca a invocação imediata de `setTimeout(...)`.
- Centralizar o ajuste de volume em uma função única (ex.: `setVolume(value)`) usada por `sound.js` e `options.js` para evitar a divergência atual (escala `/4` vs valor bruto).

## Assets, peso e créditos
- Convenção obrigatória de caminhos:
  - Edifício `<id>`: `img/buildings/<id>.png`
  - Recurso `<id>` e profissão `<id>`: `img/icons/<id>.png`
  - Evento `<id>` com `image: true`: `img/events/<id>.webp`
  - Modificador `<id>`: `img/icons/modifiers/<id>.png`
- Manter ícones leves (preferir PNGs otimizados `< 20 KB`; revisar outliers como `img/icons/soldier.png` com ~142 KB).
- Não deixar arquivos-fonte (`.pdn`), sourcemaps de terceiros sem uso (`popper.min.js.map`), assets em `unused/` ou trilhas de features inativas (`songs/battle/*`, ~10 MB) no bundle de produção.
- Toda arte ou música de terceiros deve constar em `data/credits.json` (com licença identificada) e ser exibida na UI.

## CSS
- Não utilizar propriedades obsoletas ou inválidas: `overflow: overlay`, `opacity > 1` (`pops.css`), `writing-mode: bt-lr` (`volume.css`).
- Evitar `max-height: 768px` rígido combinado com `body { overflow: hidden }`, que corta conteúdo em telas comuns.
- Não carregar CSS de protótipos inativos (`styles/combat.css`) no `index.html`.
