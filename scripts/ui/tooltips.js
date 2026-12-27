import { game } from "../../data/gameData.js";
import { numberF } from "../funcs.js";
import {
    toolsAccessCalc,
    seasonProductivityCalc,
    aleAccessCalc,
    housingAccessCalc,
    clothesAccessCalc,
    foodSecurityCalc,
    foodVarietyCalc,
} from "../gameTick.js";

const tooltipUpdateRate = 750;
const tooltipMaxWidth = 500;

const tippyElements = ["pop-info","productivity-info","happiness-info","lifeQuality-info","food-info","score-info"];
tippyElements.forEach(e => {
    tippy("#"+e, {
        maxWidth: tooltipMaxWidth,
        allowHTML: true,
        theme: "townrise",
    });
});

setInterval(() => {
    const growthPct = game.lastYear_population > 0
        ? (Math.round((game.population / game.lastYear_population) * 100) - 100) + "%"
        : "-";

    document.querySelector("#pop-info")._tippy.setContent(`
        <p><b>População do Ano Anterior:</b> ${game.lastYear_population}</p>
        <p><b>Crescimento:</b> ${growthPct}</p>
        <br>
        <p><b>Pop. Recorde:</b> ${game.popRecord}</p>
    `);

    document.querySelector("#productivity-info")._tippy.setContent(`
        <p><b>Base:</b> 100%</p>
        <p><b>Acesso à Ferramentas:</b> ${numberF(toolsAccessCalc()*100,"",0)}%</p>
        <p><b>Estação do Ano:</b> ${numberF(seasonProductivityCalc()*100,"",0)}%</p>
    `);

    document.querySelector("#happiness-info")._tippy.setContent(`
        <p><b>Base:</b> 100%</p>
        <p><b>Acesso à Cerveja:</b> ${numberF(aleAccessCalc()*100,"",0)}%</p>
        <p><b>Qualidade de Vida:</b> ${numberF(game.lifeQuality*100,"",0)}%</p>
        <p><b>Impactos na Felicidade.:</b> ${numberF(Math.round(game.impacts.happiness*100)-100,"balance",0)}%</p>
    `);

    document.querySelector("#lifeQuality-info")._tippy.setContent(`
        <p><b>Habitação:</b> ${numberF(housingAccessCalc()*100,"",0)}%</p>
        <p><b>Vestuário:</b> ${numberF(clothesAccessCalc()*100,"",0)}%</p>
        <p><b>Reserva de Comida:</b> ${numberF(foodSecurityCalc()*100,"",0)}%</p>
        <p><b>Variedade Alimentar:</b> ${numberF(foodVarietyCalc()*100,"",0)}%</p>
    `);

    const approxDays = game.food_consumption > 0
        ? numberF(game.food / game.food_consumption, "", 0) + " dias"
        : "-";

    document.querySelector("#food-info")._tippy.setContent(`
        <p><b>Consumo Diário:</b> ${numberF(game.food_consumption,"",1)}</p>
        <p><b>Estoque aproximado para:</b> ${approxDays}</p>
    `);

    const paramsSum = game.popRecord + (1 + game.weapon) + game.totalDays + game.happiness;
    const weaponPts = paramsSum > 0 ? numberF(((1 + game.weapon) / paramsSum) * game.score, "", 0) : "0";
    const daysPts = paramsSum > 0 ? numberF((game.totalDays / paramsSum) * game.score, "", 0) : "0";
    const happinessPts = paramsSum > 0 ? numberF((game.happiness / paramsSum) * game.score, "", 0) : "0";
    const popPts = paramsSum > 0 ? numberF((game.popRecord / paramsSum) * game.score, "", 0) : "0";

    document.querySelector("#score-info")._tippy.setContent(`
        <p><b>Armas:</b> ${weaponPts} pts</p>
        <p><b>Dias Totais:</b> ${daysPts} pts</p>
        <p><b>Felicidade:</b> ${happinessPts} pts</p>
        <p><b>População Recorde:</b> ${popPts} pts</p>
    `);
},tooltipUpdateRate);