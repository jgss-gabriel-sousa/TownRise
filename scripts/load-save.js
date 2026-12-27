import { game } from "../data/gameData.js";
import { buildingsData } from "../data/buildingsData.js";
import { resources } from "../data/resourcesData.js";
import { popsData } from "../data/popsData.js";
import { armyData } from "../data/armyData.js";
import { savedGamesHTML } from "./ui/load-saveUI.js";
import { jobs, rebalanceProfessions } from "./jobs.js";
import { resetResource, foodCalc, lifeQualityCalc, productivityCalc, happinessCalc } from "./gameTick.js";
import { applySeasonMapUI } from "./time/month.js";
import { updateWeatherUI } from "./weather.js";

export const SCHEMA_VERSION = 1;

const STORAGE_KEY = "mv-saved-villages";
const VALID_SEASONS = new Set(["spring", "summer", "autumn", "winter"]);
const VALID_WEATHERS = new Set(["sun", "rain", "snow"]);
const VALID_DIFFICULTIES = new Set(["easy", "normal", "hard"]);

const SCALAR_KEYS = [
    "villageName",
    "gameDifficulty",
    "gameSpeed",
    "seasonLength",
    "score",
    "armyPower",
    "population",
    "lastYear_population",
    "popRecord",
    "food",
    "food_consumption",
    "knowledge",
    "popLimit",
    "productivity",
    "happiness",
    "lifeQuality",
    "totalDays",
    "season",
    "day",
    "year",
    "weather",
];

function clonePlainObject(obj){
    if(!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
    return JSON.parse(JSON.stringify(obj));
}

function readSavedVillages(){
    try{
        const raw = localStorage.getItem(STORAGE_KEY);
        if(!raw || raw === "null") return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }catch{
        return [];
    }
}

function toFiniteNumber(value, fallback = 0){
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
}

export function serializeState(state = game){
    const snapshot = {
        schemaVersion: SCHEMA_VERSION,
    };

    for(const key of SCALAR_KEYS){
        snapshot[key] = state[key];
    }

    snapshot.modifiers = clonePlainObject(state.modifiers);
    snapshot.popDeaths = clonePlainObject(state.popDeaths);
    snapshot.impacts = clonePlainObject(state.impacts);
    snapshot.army = clonePlainObject(state.army);

    for(const b in buildingsData){
        snapshot[b] = toFiniteNumber(state[b], 0);
    }
    for(const r in resources){
        snapshot[r] = toFiniteNumber(state[r], 0);
    }
    for(const p in popsData){
        snapshot[p] = toFiniteNumber(state[p], 0);
    }
    for(const a in armyData){
        snapshot[a] = toFiniteNumber(state[a], 0);
    }

    return snapshot;
}

export function deserializeState(savedState){
    if(!savedState || typeof savedState !== "object" || Array.isArray(savedState)){
        return false;
    }

    // Reset runtime & derived fields cleanly
    for(const r in resources){
        game[r] = 0;
        resetResource(r);
    }
    for(const b in buildingsData){
        game[b] = 0;
    }
    for(const p in popsData){
        game[p] = 0;
        game[p + "_jobs"] = 0;
    }
    for(const a in armyData){
        game[a] = 0;
    }

    game.modifiers = {};
    game.activeEvents = {};
    game.popDeaths = {};
    game.army = {};
    game.impacts = {
        popGrowth: 1,
        popDeath: 1,
        happiness: 1,
        cropField_productivity: 1,
        orchard_productivity: 1,
    };

    game.gameOver = false;
    game.gameSurrender = false;
    game.destroyBuildingCheck = false;
    game.gamePaused = true;

    // Apply domain fields with safe defaults (compatible with legacy saves without schemaVersion)
    game.villageName = typeof savedState.villageName === "string" ? savedState.villageName : "";
    game.gameDifficulty = VALID_DIFFICULTIES.has(savedState.gameDifficulty) ? savedState.gameDifficulty : "normal";
    game.gameSpeed = toFiniteNumber(savedState.gameSpeed, 1000);
    game.seasonLength = Math.max(1, Math.floor(toFiniteNumber(savedState.seasonLength, 90)));
    game.score = Math.max(0, toFiniteNumber(savedState.score, 0));
    game.armyPower = Math.max(0, toFiniteNumber(savedState.armyPower, 0));

    game.population = Math.max(0, Math.floor(toFiniteNumber(savedState.population, 10)));
    game.lastYear_population = Math.max(0, Math.floor(toFiniteNumber(savedState.lastYear_population, game.population)));
    game.popRecord = Math.max(game.population, Math.floor(toFiniteNumber(savedState.popRecord, game.population)));
    game.food = Math.max(0, toFiniteNumber(savedState.food, 0));
    game.food_consumption = Math.max(0, toFiniteNumber(savedState.food_consumption, 0));
    game.knowledge = Math.max(0, toFiniteNumber(savedState.knowledge, 0));
    game.popLimit = Math.max(0, Math.floor(toFiniteNumber(savedState.popLimit, 10)));

    game.productivity = Math.min(1, Math.max(0, toFiniteNumber(savedState.productivity, 0)));
    game.happiness = Math.min(1, Math.max(0, toFiniteNumber(savedState.happiness, 0.5)));
    game.lifeQuality = Math.min(1, Math.max(0, toFiniteNumber(savedState.lifeQuality, 1)));

    game.totalDays = Math.max(1, Math.floor(toFiniteNumber(savedState.totalDays, 1)));
    game.season = VALID_SEASONS.has(savedState.season) ? savedState.season : "spring";
    game.day = Math.max(1, Math.floor(toFiniteNumber(savedState.day, 1)));
    game.year = Math.max(0, Math.floor(toFiniteNumber(savedState.year, 0)));
    game.weather = VALID_WEATHERS.has(savedState.weather) ? savedState.weather : "sun";

    const loadedModifiers = clonePlainObject(savedState.modifiers);
    for(const m in loadedModifiers){
        const dur = Math.floor(toFiniteNumber(loadedModifiers[m], 0));
        if(dur > 0) game.modifiers[m] = dur;
    }

    const loadedDeaths = clonePlainObject(savedState.popDeaths);
    for(const d in loadedDeaths){
        const count = Math.max(0, Math.floor(toFiniteNumber(loadedDeaths[d], 0)));
        if(count > 0) game.popDeaths[d] = count;
    }

    const loadedImpacts = clonePlainObject(savedState.impacts);
    for(const k in game.impacts){
        if(loadedImpacts.hasOwnProperty(k)){
            game.impacts[k] = toFiniteNumber(loadedImpacts[k], 1);
        }
    }

    game.army = clonePlainObject(savedState.army);

    for(const b in buildingsData){
        game[b] = Math.max(0, Math.floor(toFiniteNumber(savedState[b], 0)));
    }
    for(const r in resources){
        game[r] = Math.max(0, toFiniteNumber(savedState[r], 0));
    }
    for(const p in popsData){
        game[p] = Math.max(0, Math.floor(toFiniteNumber(savedState[p], 0)));
    }
    for(const a in armyData){
        game[a] = Math.max(0, Math.floor(toFiniteNumber(savedState[a], 0)));
    }

    // Recompute derived state
    jobs();
    rebalanceProfessions();
    foodCalc();
    lifeQualityCalc();
    productivityCalc();
    happinessCalc();

    return true;
}

export async function saveGame(){
    if(!game.villageName || !game.villageName.trim()){
        const result = await Swal.fire({
            title: "Dê um nome para a vila",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showCancelButton: true,
            input: "text",
            inputValidator: (value) => {
                if(!value || !value.trim()) return "Digite um nome!";
            }
        });

        if(!result.isConfirmed || !result.value || !result.value.trim()){
            return;
        }

        game.villageName = result.value.trim();
    }

    const existing = readSavedVillages();
    const villagesBackup = JSON.parse(JSON.stringify(existing));
    const villages = JSON.parse(JSON.stringify(existing));

    for(let i = 0; i < villages.length; i++){
        if(villages[i] && villages[i].villageName === game.villageName){
            villages.splice(i--, 1);
        }
    }

    villages.push(serializeState(game));

    try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(villages));
        savedGamesHTML();

        Swal.fire({
            icon: "success",
            title: "Salvo com sucesso!",
            showConfirmButton: false,
            timer: 1000
        });
    }catch{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(villagesBackup));

        Swal.fire({
            icon: "error",
            title: "Oops...",
            text: "Erro ao salvar"
        });
    }
}

export function loadGame(name){
    const villages = readSavedVillages();
    const found = villages.find((entry) => entry && entry.villageName === name);

    if(!found) return false;
    if(!deserializeState(found)) return false;

    for(const mapId of ["map-city", "map-farms", "map-manufactories"]){
        const mapContainer = document.getElementById(mapId);
        if(mapContainer) mapContainer.replaceChildren();
    }

    applySeasonMapUI();
    updateWeatherUI();

    for(const j in popsData){
        if(j == "idle") continue;
        const input = document.getElementById(j + "-input");
        if(input){
            const maxVal = Math.min(game.idle + game[j], game[j + "_jobs"]);
            input.disabled = game[j + "_jobs"] === 0;
            input.min = 0;
            input.max = maxVal;
            input.value = game[j];
        }
    }

    savedGamesHTML();
    return true;
}

export function deleteGame(name){
    const villages = readSavedVillages();
    const newVillages = villages.filter((entry) => entry && entry.villageName !== name);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newVillages));
    savedGamesHTML();
}