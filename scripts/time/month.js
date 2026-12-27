import { game } from "../../data/gameData.js";
import { advanceYear } from "./year.js";
import { shuffleEventOrder } from "../events.js";

export function applySeasonMapUI(){
    const mapEl = document.getElementById("map");
    if(!mapEl) return;

    mapEl.classList.remove("map-summer", "map-autumn", "map-winter");
    if(game.season !== "spring"){
        mapEl.classList.add("map-" + game.season);
    }
}

export function advanceMonth(){
    shuffleEventOrder();

    resetPopDeaths();

    if(game.season == "spring"){
        game.season = "summer";
    }
    else if(game.season == "summer"){
        game.season = "autumn";
    }
    else if(game.season == "autumn"){
        game.season = "winter";
    }
    else if(game.season == "winter"){
        game.season = "spring";
        advanceYear();
    }

    applySeasonMapUI();
}

function resetPopDeaths(){
    for(const m in game.popDeaths){
        game.popDeaths[m] = 0;
    }
}