import { resources } from "../../data/resourcesData.js"
import { popsData } from "../../data/popsData.js"
import { numberF, translateSeason } from "../funcs.js"
import { game } from "../../data/gameData.js"
import { modifiersData } from "../../data/modifiersData.js";
import { buildingsDescriptionUpdate } from "./buildingsUI.js";
import { refreshActiveTooltips } from "./tooltips.js";

export function resourcesUI(){
    const element = document.getElementById("resources");
    let html = "";

    let res = {
        special: ["Especial"],
        food: ["Alimentos"],
        rawFood: ["Alimentos Brutos"],
        beverage: ["Bebidas"],
        rawMaterial: ["Matérias Primas"],
        refinedMaterial: ["Materiais Refinados"],
        endProduct: ["Produtos"],
        luxury: ["Luxos"],
    }

    for(const r in resources){
        if(resources[r].type == "special")             res.special.push(r);
        if(resources[r].type == "food")                res.food.push(r);
        if(resources[r].type == "raw food")            res.rawFood.push(r);
        if(resources[r].type == "beverage")            res.beverage.push(r);
        if(resources[r].type == "raw material")        res.rawMaterial.push(r);
        if(resources[r].type == "refined material")    res.refinedMaterial.push(r);
        if(resources[r].type == "end product")         res.endProduct.push(r);
        if(resources[r].type == "luxury")              res.luxury.push(r);
    }
    
    for(const t in res){
        const type = res[t];

        html += `<div class="resources-row">`;

        if(type.length > 1)
            html += `<p id="resource-type-${t}">${type[0]}</p>`;

        for(let j = 1; j < type.length; j++){
            const r = type[j];

            html += `
            <div class="resources-btn" id="${r}">
                <img id="${r}-img" src="./img/icons/${r}.png" draggable="false">
                <p id="${r}-stat"></p>
            </div>
            `
        }
        html += "</div>";
    }
    element.innerHTML = html;

    const resourcesTypeDesc = {
        special: "Produtos especiais",
        food: "Alimentos consumidos pela população",
        rawFood: "Alimentos que não serão consumidos diretamente, mas são necessários na cadeia de produção",
        beverage: "Bebidas consumidas pela população, mas que não são necessariamente alimentos",
        rawMaterial: "Recursos mais básicos",
        refinedMaterial: "Recursos refinados de matérias primas, que podem ter uso diretamente ou podem se encaixar em alguma cadeia de produção",
        endProduct: "Produtos do fim da cadeia de produção",
        luxury: "Produtos de alto valor agregado, que trazem prestígio",
    }

    for(const r in resourcesTypeDesc){
        tippy("#resource-type-"+r, {
            content: resourcesTypeDesc[r],
            theme: "townrise",
        });
    }

    for(const r in resources){
        tippy("#"+r, {
            content: "",
            allowHTML: true,
            theme: "townrise",
            onShow(instance){
                instance.setContent(buildResourceTooltipHTML(r));
            },
        });
    }
}

function buildResourceTooltipHTML(r){
    let balanceStatsTippyHTML = `<div class="balance-stats-tippy"><h1>${resources[r].name}</h1>`;
    balanceStatsTippyHTML += `<span><b>Produção: ${numberF(game[r+"_totalProduction"],"",1)}</b></span>`;
    for(const p in game[r+"_production"]){
        const prod = numberF(game[r+"_production"][p],"",1);
        if(prod == 0) continue;
        balanceStatsTippyHTML += `<p>${p}: ${prod}</p>`;
    }
    balanceStatsTippyHTML += `<br><span><b>Consumo: ${numberF(-game[r+"_totalConsumption"],"",1)}</b></span>`;
    for(const c in game[r+"_consumption"]){
        const cons = numberF(-game[r+"_consumption"][c],"",1);
        if(cons == 0) continue;
        balanceStatsTippyHTML += `<p>${c}: ${cons}</p>`;
    }

    balanceStatsTippyHTML += `<hr><span><b>Balanço: ${numberF(game[r+"_balance"],"",1)}</b></span>`;
    balanceStatsTippyHTML += "</div>";
    return balanceStatsTippyHTML;
}

export function professionsUI(){
    let html = `
    <table>
        <tr>
            <td><img src="./img/icons/idle.png" draggable="false"></td>
            <td><p>Ocioso:</p></td>
            <td></td>
            <td><p><span id="idle-stat">10</span></p></td>
        </tr>
    `;

    for(const p in popsData){
        if(p == "idle") continue;

        html += `
            <tr>
                <td><img src="./img/icons/${p}.png" draggable="false"></td>
                <td><p>${popsData[p].name}:</p></td>
                <td><input id="${p}-input" class="professions-slider" type="range" value="0" step="1"></td>
                <td><p><span id="${p}-stat">10</span>/<span id="${p}-jobs-stat">10</span></p></td>
            </tr>
        `;
    }

    html += "</table>"

    document.getElementById("pops").innerHTML = html;
}

export function updateDataInfo(){
    const statsElements = ["totalDays","day","year","population","popLimit","food","knowledge"];
    statsElements.forEach(e => {
        document.getElementById(e+"-stat").innerText = numberF(game[e],"",0);
    });

    document.getElementById("season").innerText = translateSeason(game.season);
    document.getElementById("score-stat").innerText = numberF(game.score,"",0);

    resourcesStatAndLack();
    professionsStat();

    buildingsDescriptionUpdate();

    modifiersUI();
    popDeathsUI();

    //Bars
    const barsElements = ["productivity","happiness","lifeQuality"];
    barsElements.forEach(e => {
        document.getElementById(e+"-bar").style.width = Math.round(game[e]*100).toString()+"%";
        document.getElementById(e+"-stat").innerText = numberF(game[e]*100,"",0);
    });

    refreshActiveTooltips();
}

export function modifiersUI(){
    const container = document.getElementById("active-modifiers");
    if(!container) return;

    function createTippy(id, el){
        let desc = "<h4>"+modifiersData[id].name+"</h4>";
        modifiersData[id].description.forEach(e => {
            desc += `<p>${e}</p>`;
        });

        tippy(el, {
            content: desc,
            allowHTML: true,
            theme: "townrise",
        });
    }
    function createModElement(id){
        const el = document.createElement("div");
        el.className = "container modifier-icon";
        el.id = id + "-modifier";

        const img = document.createElement("img");
        img.src = `./img/icons/modifiers/${id}.png`;
        img.draggable = false;

        const badge = document.createElement("small");
        badge.textContent = game.modifiers[id];

        el.appendChild(img);
        el.appendChild(badge);
        container.appendChild(el);

        createTippy(id, el);
    }
    function updateModElement(id){
        const badge = document.querySelector("#"+id+"-modifier small");
        if(badge) badge.textContent = game.modifiers[id];
    }
    function deleteModElement(id){
        const el = document.getElementById(id+"-modifier");
        if(!el) return;
        if(el._tippy) el._tippy.destroy();
        el.remove();
    }

    for(const m in game.modifiers){
        if(!modifiersData.hasOwnProperty(m)) continue;
        if(document.getElementById(m+"-modifier") == null){
            createModElement(m);
        }
        else{
            updateModElement(m);
        }
    }

    document.querySelectorAll(".modifier-icon").forEach(e => {
        const elID = e.id.slice(0, -"-modifier".length);
        
        if(!game.modifiers.hasOwnProperty(elID)){
            deleteModElement(elID);
        }
    });
}

const deathData = {
    natural: {
        article: "de ",
        name: "Morte Natural",
    },
    hungry: {
        article: "de ",
        name: "Fome",
    },
    homeless: {
        article: "",
        name: "Sem Abrigo",
    },
    cold: {
        article: "de ",
        name: "Frio",
    },
}

export function popDeathsUI(){
    const container = document.getElementById("pop-deaths");
    if(!container) return;

    function createTippy(id, el){
        tippy(el, {
            content: "<p>Mortos <b>"+deathData[id].article+deathData[id].name+"</b></p>",
            allowHTML: true,
            theme: "townrise",
            interactive: false,
        });
    }
    function createDeathElement(id){
        const el = document.createElement("div");
        el.className = "container pop-death-icon";
        el.id = id + "-pop-death";

        const img = document.createElement("img");
        img.src = `./img/icons/pop-deaths/${id}.png`;
        img.draggable = false;

        const badge = document.createElement("small");
        badge.textContent = game.popDeaths[id];

        el.appendChild(img);
        el.appendChild(badge);
        container.appendChild(el);

        createTippy(id, el);
    }
    function updateDeathElement(id){
        const badge = document.querySelector("#"+id+"-pop-death small");
        if(badge) badge.textContent = game.popDeaths[id];
    }
    function deleteDeathElement(id){
        const el = document.getElementById(id+"-pop-death");
        if(!el) return;
        if(el._tippy) el._tippy.destroy();
        el.remove();
    }

    for(const m in game.popDeaths){
        if(!(game.popDeaths[m] > 0) || !deathData.hasOwnProperty(m)) continue;
        if(document.getElementById(m+"-pop-death") == null){
            createDeathElement(m);
        }
        else{
            updateDeathElement(m);
        }
    }

    document.querySelectorAll(".pop-death-icon").forEach(e => {
        const id = e.id.slice(0, -"-pop-death".length);

        if(!game.popDeaths.hasOwnProperty(id) || !(game.popDeaths[id] > 0)){
            deleteDeathElement(id);
        }
    });
}

function resourcesStatAndLack(){
    for(const r in resources){
        const statEl = document.getElementById(r+"-stat");
        if(statEl){
            statEl.innerText = numberF(Math.floor(game[r]),"",0);

            if(game[r+"_lack"])
                statEl.classList.add("lack");
            else
                statEl.classList.remove("lack");
        }

        const btnEl = document.getElementById(r);
        if(btnEl && btnEl._tippy && btnEl._tippy.state && btnEl._tippy.state.isVisible){
            btnEl._tippy.setContent(buildResourceTooltipHTML(r));
        }
    }
}

function professionsStat(){
    for(const j in popsData){
        if(j == "idle") continue;

        const input = document.getElementById(j + "-input");
        const maxVal = Math.min(game.idle + game[j], game[j + "_jobs"]);

        input.disabled = game[j + "_jobs"] === 0;
        input.min = 0;
        input.max = maxVal;
        input.value = game[j];

        document.getElementById(j + "-stat").innerText = game[j];
        document.getElementById(j + "-jobs-stat").innerText = game[j + "_jobs"];
    }

    document.getElementById("idle-stat").innerText = game.idle;
}

export function applySeasonMapUI(){
    const mapEl = document.getElementById("map");
    if(!mapEl) return;

    mapEl.classList.remove("map-summer", "map-autumn", "map-winter");
    if(game.season !== "spring"){
        mapEl.classList.add("map-" + game.season);
    }
}

const WEATHER_ICONS = {
    sun: '<svg class="weather-icon weather-sun" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Ensolarado" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4" fill="currentColor"></circle><line x1="12" y1="2" x2="12" y2="5"></line><line x1="12" y1="19" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.05" y2="7.05"></line><line x1="16.95" y1="16.95" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="5" y2="12"></line><line x1="19" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.05" y2="16.95"></line><line x1="16.95" y1="7.05" x2="19.07" y2="4.93"></line></svg>',
    rain: '<svg class="weather-icon weather-rain" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Chuvoso" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 14a3.5 3.5 0 0 0 .4-6.97A5.5 5.5 0 0 0 7.2 6.6 4 4 0 0 0 6.5 14z" fill="currentColor" fill-opacity="0.25"></path><line x1="8" y1="17" x2="7" y2="21"></line><line x1="12" y1="17" x2="11" y2="21"></line><line x1="16" y1="17" x2="15" y2="21"></line></svg>',
    snow: '<svg class="weather-icon weather-snow" viewBox="0 0 24 24" width="16" height="16" role="img" aria-label="Neve" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="2" x2="12" y2="22"></line><line x1="2" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line><line x1="19.07" y1="4.93" x2="4.93" y2="19.07"></line></svg>',
};

export function updateWeatherUI(){
    const el = document.getElementById("day-weather");
    if(!el) return;

    el.innerHTML = WEATHER_ICONS[game.weather] || WEATHER_ICONS.sun;
}