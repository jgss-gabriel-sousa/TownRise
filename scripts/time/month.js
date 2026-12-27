import { game } from "../../data/gameData.js";
import { advanceYear } from "./year.js";
import { shuffleEventOrder } from "../events.js";
import { simHooks } from "../simHooks.js";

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

    simHooks.onSeasonChanged(game.season);
}

function resetPopDeaths(){
    for(const m in game.popDeaths){
        game.popDeaths[m] = 0;
    }
}
