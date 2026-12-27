import { rand, preloadImage } from "./funcs.js";
import { shuffleEventOrder } from "./events.js";
import { soundStart } from "./sound.js";
import { resourcesUI,professionsUI } from "./ui/ui.js";
import { savedGamesHTML } from "./ui/load-saveUI.js";
import { newWeather } from "./weather.js";
import { advanceDay } from "./time/day.js";
import { popUpdate } from "./ui/popUI.js";
import { game } from "../data/gameData.js";
import { resetResource, foodCalc, lifeQualityCalc, gameTick, happinessCalc, productivityCalc } from "./gameTick.js";
import { eventsData } from "../data/eventsData.js";
import { resources } from "../data/resourcesData.js";
import { buildingsData } from "../data/buildingsData.js";
import { popsData } from "../data/popsData.js";
import { armyData } from "../data/armyData.js";
import { startCombat } from "./combat.js";


function gameBootstrap(){
    if(localStorage.getItem("mv-game-version") != document.getElementById("game-version").innerText){
        localStorage.setItem("mv-highscore", "0");
        localStorage.setItem("mv-game-version", document.getElementById("game-version").innerText);
    }

    preloadImages();
    gameStartValues();

    //#######################################################

    game.popLimit = 10;
    foodCalc();
    lifeQualityCalc();
    happinessCalc();
    productivityCalc();

    //#######################################################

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


function gameStartValues(){
    for(const k in buildingsData){
        game[k] = 0;
    }
    for(const k in resources){
        game[k] = 0;
        resetResource(k);
    }
    for(const k in popsData){
        game[k] = 0;
        game[k+"_jobs"] = 0;
    }
    for(const k in armyData){
        game[k] = 0;
    }

    game.fruit = 50;
    game.wood = 20;
    game.stone = 10;
    game.clothes = 50;
    game.tools = 50;
    game.ale = 10;

    game.idle = 10;
}


export function gameStartItems(){
    if(game.gameDifficulty == "easy"){
        game.lumbermill = 1;
        game.cropField = 2;
        game.house = 2;
        game.meat = 50;
    }
}

export function checkGameOver(){
    if(game.population <= 0 || game.gameOver){
        game.population = Math.max(0, game.population);
        game.gameOver = true;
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
    }
}

function checkHighScore(value){
    let highscore = localStorage.getItem("mv-highscore");
    if(highscore == null) highscore = 0;

    if(value > highscore){
        localStorage.setItem("mv-highscore", value.toString());
    }
}

export function newTurn(){
    checkGameOver();
    if(game.gameOver) return;

    advanceDay();
    newWeather();
    gameTick();
    checkGameOver();

    if(!game.gameOver && !game.gamePaused)
        game.gameTick = window.setTimeout(newTurn, game.gameSpeed);
}