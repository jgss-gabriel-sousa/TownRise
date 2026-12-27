import { preloadImage } from "./funcs.js";
import { shuffleEventOrder } from "./events.js";
import { soundStart } from "./sound.js";
import {
    resourcesUI,
    professionsUI,
    updateDataInfo,
    modifiersUI,
    applySeasonMapUI,
    updateWeatherUI,
} from "./ui/ui.js";
import {
    buildingHTML,
    destroyBuildingHTML,
    updateMapItemsScale,
} from "./ui/buildingsUI.js";
import { savedGamesHTML } from "./ui/load-saveUI.js";
import { pauseGame, playGame } from "./gameTime.js";
import { registerSimHooks } from "./simHooks.js";
import {
    initGameState,
    applyStartItems,
    evaluateGameOver,
    stepDay,
} from "./simulation.js";
import { updateHighScore } from "./serialize.js";
import { game } from "../data/gameData.js";
import { eventsData } from "../data/eventsData.js";
import { resources } from "../data/resourcesData.js";
import { buildingsData } from "../data/buildingsData.js";

export { applyStartItems as gameStartItems };

function gameBootstrap(){
    const versionEl = document.getElementById("game-version");
    const currentVersion = versionEl ? versionEl.innerText : "";
    try{
        if(currentVersion && localStorage.getItem("mv-game-version") !== currentVersion){
            localStorage.setItem("mv-game-version", currentVersion);
        }
    }catch{
        // Ignore storage errors
    }

    registerSimHooks({
        onTick: updateDataInfo,
        onBuildingBuilt: buildingHTML,
        onBuildingDestroyed: destroyBuildingHTML,
        onBuildingsUpdated: updateMapItemsScale,
        onModifiersUpdated: modifiersUI,
        onSeasonChanged: applySeasonMapUI,
        onWeatherChanged: updateWeatherUI,
        onEventTriggered: (eventId, evt) => {
            pauseGame();

            Swal.fire({
                title: evt.title,
                html: evt.message,
                width: "70%",
                height: "100%",
                imageUrl: "./img/events/" + eventId + ".webp",
                imageHeight: 250,
                allowOutsideClick: false,
            }).then(() => {
                playGame();
            });
        },
    });

    preloadImages();
    initGameState(game.gameDifficulty);

    soundStart();
    resourcesUI();
    professionsUI();
    savedGamesHTML();
    shuffleEventOrder();
}gameBootstrap();


function preloadImages(){
    for(const k in buildingsData){
        preloadImage("./img/buildings/"+k+".png");
    }
    for(const k in resources){
        preloadImage("./img/icons/"+k+".png");
    }
    for(const k in eventsData){
        if(eventsData[k].image)
            preloadImage("./img/events/"+k+".webp");
    }
}

export function checkGameOver(){
    if(evaluateGameOver()){
        clearTimeout(game.gameTick);

        updateHighScore(game.score);

        if(game.gameSurrender)
            document.location.reload(true);
        else{
            Swal.fire({
                title: "Sua vila acabou :(",
                text: "Pontuação: "+game.score,
            });
        }

        document.getElementById("options").classList.add("hidden");
        document.getElementById("restart").classList.remove("hidden");
        document.getElementById("pause").classList.add("hidden");
        document.getElementById("1x").classList.add("hidden");
        document.getElementById("5x").classList.add("hidden");
        document.getElementById("10x").classList.add("hidden");
        return true;
    }
    return false;
}

export function newTurn(){
    if(checkGameOver()) return;

    stepDay();
    checkGameOver();

    if(!game.gameOver && !game.gamePaused)
        game.gameTick = window.setTimeout(newTurn, game.gameSpeed);
}
