import { game } from "../data/gameData.js";
import { buildingsData } from "../data/buildingsData.js";
import { resources } from "../data/resourcesData.js";
import { popsData } from "../data/popsData.js";
import { armyData } from "../data/armyData.js";
import { advanceDay } from "./time/day.js";
import { newWeather } from "./weather.js";
import { jobs, rebalanceProfessions } from "./jobs.js";
import { populationStart } from "./population.js";
import {
    resetResource,
    foodCalc,
    lifeQualityCalc,
    gameTick,
    happinessCalc,
    productivityCalc,
} from "./gameTick.js";

const VALID_DIFFICULTIES = new Set(["easy", "normal", "hard"]);

export function initGameState(difficulty = "normal"){
    game.villageName = "";
    game.gameTick = 0;
    game.gameStarted = false;
    game.gamePaused = true;
    game.gameOver = false;
    game.gameSurrender = false;
    game.destroyBuildingCheck = false;

    game.gameDifficulty = VALID_DIFFICULTIES.has(difficulty) ? difficulty : "normal";
    game.gameSpeed = 1000;
    game.seasonLength = 90;
    game.score = 0;

    game.modifiers = {};
    game.activeEvents = {};
    game.popDeaths = {};
    game.impacts = {
        popGrowth: 1,
        popDeath: 1,
        happiness: 1,
        cropField_productivity: 1,
        orchard_productivity: 1,
    };

    game.army = {};
    game.armyPower = 0;

    game.population = 10;
    game.lastYear_population = 10;
    game.popRecord = 10;
    game.food = 0;
    game.food_consumption = 0;
    game.knowledge = 0;
    game.popLimit = 10;

    game.productivity = 0;
    game.happiness = 0.5;
    game.lifeQuality = 1;

    game.totalDays = 1;
    game.season = "spring";
    game.day = 1;
    game.year = 0;
    game.weather = "sun";

    for(const k in buildingsData){
        game[k] = 0;
    }
    for(const k in resources){
        game[k] = 0;
        resetResource(k);
    }
    for(const k in popsData){
        game[k] = 0;
        game[k + "_jobs"] = 0;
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

    populationStart();
    jobs();
    rebalanceProfessions();
    foodCalc();
    lifeQualityCalc();
    happinessCalc();
    productivityCalc();
}

export function applyStartItems(){
    if(game.gameDifficulty == "easy"){
        game.lumbermill = 1;
        game.cropField = 2;
        game.house = 2;
        game.meat = 50;
    }

    jobs();
    rebalanceProfessions();
    foodCalc();
    lifeQualityCalc();
    happinessCalc();
}

export function evaluateGameOver(){
    if(game.population <= 0 || game.gameOver){
        game.population = Math.max(0, game.population);
        game.gameOver = true;
        return true;
    }
    return false;
}

export function stepDay(){
    if(evaluateGameOver()) return false;

    advanceDay();
    newWeather();
    gameTick();
    evaluateGameOver();

    return !game.gameOver;
}
