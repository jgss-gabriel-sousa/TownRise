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

const tooltipMaxWidth = 500;

const INFO_TOOLTIP_BUILDERS = {
    "pop-info": () => {
        const growthPct = game.lastYear_population > 0
            ? (Math.round((game.population / game.lastYear_population) * 100) - 100) + "%"
            : "-";

        return `
            <p><b>População do Ano Anterior:</b> ${game.lastYear_population}</p>
            <p><b>Crescimento:</b> ${growthPct}</p>
            <br>
            <p><b>Pop. Recorde:</b> ${game.popRecord}</p>
        `;
    },
    "productivity-info": () => `
        <p><b>Base:</b> 100%</p>
        <p><b>Acesso à Ferramentas:</b> ${numberF(toolsAccessCalc() * 100, "", 0)}%</p>
        <p><b>Estação do Ano:</b> ${numberF(seasonProductivityCalc() * 100, "", 0)}%</p>
    `,
    "happiness-info": () => `
        <p><b>Base:</b> 100%</p>
        <p><b>Acesso à Cerveja:</b> ${numberF(aleAccessCalc() * 100, "", 0)}%</p>
        <p><b>Qualidade de Vida:</b> ${numberF(game.lifeQuality * 100, "", 0)}%</p>
        <p><b>Impactos na Felicidade.:</b> ${numberF(Math.round(game.impacts.happiness * 100) - 100, "balance", 0)}%</p>
    `,
    "lifeQuality-info": () => `
        <p><b>Habitação:</b> ${numberF(housingAccessCalc() * 100, "", 0)}%</p>
        <p><b>Vestuário:</b> ${numberF(clothesAccessCalc() * 100, "", 0)}%</p>
        <p><b>Reserva de Comida:</b> ${numberF(foodSecurityCalc() * 100, "", 0)}%</p>
        <p><b>Variedade Alimentar:</b> ${numberF(foodVarietyCalc() * 100, "", 0)}%</p>
    `,
    "food-info": () => {
        const approxDays = game.food_consumption > 0
            ? numberF(game.food / game.food_consumption, "", 0) + " dias"
            : "-";

        return `
            <p><b>Consumo Diário:</b> ${numberF(game.food_consumption, "", 1)}</p>
            <p><b>Estoque aproximado para:</b> ${approxDays}</p>
        `;
    },
    "score-info": () => {
        const paramsSum = game.popRecord + (1 + game.weapon) + game.totalDays + game.happiness;
        const weaponPts = paramsSum > 0 ? numberF(((1 + game.weapon) / paramsSum) * game.score, "", 0) : "0";
        const daysPts = paramsSum > 0 ? numberF((game.totalDays / paramsSum) * game.score, "", 0) : "0";
        const happinessPts = paramsSum > 0 ? numberF((game.happiness / paramsSum) * game.score, "", 0) : "0";
        const popPts = paramsSum > 0 ? numberF((game.popRecord / paramsSum) * game.score, "", 0) : "0";

        return `
            <p><b>Armas:</b> ${weaponPts} pts</p>
            <p><b>Dias Totais:</b> ${daysPts} pts</p>
            <p><b>Felicidade:</b> ${happinessPts} pts</p>
            <p><b>População Recorde:</b> ${popPts} pts</p>
        `;
    },
};

export function initInfoTooltips(){
    if(typeof document === "undefined" || typeof tippy !== "function") return;

    for(const [id, builder] of Object.entries(INFO_TOOLTIP_BUILDERS)){
        const el = document.getElementById(id);
        if(!el || el._tippy) continue;

        tippy(el, {
            content: "",
            maxWidth: tooltipMaxWidth,
            allowHTML: true,
            theme: "townrise",
            onShow(instance){
                instance.setContent(builder());
            },
        });
    }
}

export function refreshActiveTooltips(){
    if(!game.gameStarted || typeof document === "undefined") return;

    for(const [id, builder] of Object.entries(INFO_TOOLTIP_BUILDERS)){
        const el = document.getElementById(id);
        if(el && el._tippy && el._tippy.state && el._tippy.state.isVisible){
            el._tippy.setContent(builder());
        }
    }
}

initInfoTooltips();
