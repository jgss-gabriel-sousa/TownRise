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
import { popUpdate } from "./ui/popUI.js";
import { pauseGame, playGame } from "./gameTime.js";
import { registerSimHooks } from "./simHooks.js";
import {
    initGameState,
    applyStartItems,
    evaluateGameOver,
    stepDay,
} from "./simulation.js";
import { game } from "../data/gameData.js";
import { eventsData } from "../data/eventsData.js";
import { resources } from "../data/resourcesData.js";
import { buildingsData } from "../data/buildingsData.js";
import { startCombat } from "./combat.js";

export { applyStartItems as gameStartItems };

function gameBootstrap(){
    if(localStorage.getItem("mv-game-version") != document.getElementById("game-version").innerText){
        localStorage.setItem("mv-highscore", "0");
        localStorage.setItem("mv-game-version", document.getElementById("game-version").innerText);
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

    setInterval(popUpdate, 100);

    //startCombat();

    //startScreen();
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

        checkHighScore(game.score);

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

function checkHighScore(value){
    let highscore = localStorage.getItem("mv-highscore");
    if(highscore == null) highscore = 0;

    if(value > highscore){
        localStorage.setItem("mv-highscore", value.toString());
    }
}

export function newTurn(){
    if(checkGameOver()) return;

    stepDay();
    checkGameOver();

    if(!game.gameOver && !game.gamePaused)
        game.gameTick = window.setTimeout(newTurn, game.gameSpeed);
}
