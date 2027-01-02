import { game } from "../data/gameData.js";
import { buildingsData } from "../data/buildingsData.js";
import { resources } from "../data/resourcesData.js";
import { popsData } from "../data/popsData.js";
import { armyData } from "../data/armyData.js";
import { jobs, rebalanceProfessions } from "./jobs.js";
import { resetResource, foodCalc, lifeQualityCalc, productivityCalc, happinessCalc } from "./gameTick.js";

export const SCHEMA_VERSION = 1;
export const HIGHSCORE_SCHEMA_VERSION = 1;
export const HIGHSCORE_KEY = "mv-highscore";
export const AUTOSAVE_KEY = "mv-autosave";

const VALID_SEASONS = new Set(["spring", "summer", "autumn", "winter"]);
const VALID_WEATHERS = new Set(["sun", "rain", "snow"]);
const VALID_DIFFICULTIES = new Set(["easy", "normal", "hard"]);
const LEGACY_DOMAIN_KEYS = ["totalDays", "season", "villageName", "house", "fruit", "wood"];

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

function isPlainObject(value){
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toFiniteNumber(value, fallback = 0){
    const num = Number(value);
    return Number.isFinite(num) ? num : fallback;
}

function createEmptyHighScore(){
    return {
        schemaVersion: HIGHSCORE_SCHEMA_VERSION,
        score: 0,
        version: null,
        difficulty: null,
    };
}

function isStorageLike(obj){
    return Boolean(obj) && typeof obj.getItem === "function" && typeof obj.setItem === "function";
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
    if(!isPlainObject(savedState)){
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
        if(Object.prototype.hasOwnProperty.call(loadedImpacts, k)){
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

export function validateSaveSnapshot(data){
    if(!isPlainObject(data)){
        return { valid: false, reason: "O arquivo não contém um objeto de save válido." };
    }

    if(data.schemaVersion !== undefined){
        if(!Number.isInteger(data.schemaVersion) || data.schemaVersion < 1 || data.schemaVersion > SCHEMA_VERSION){
            return {
                valid: false,
                reason: `Versão de schema não suportada (${String(data.schemaVersion)}).`,
            };
        }
    }else{
        const hasValidPop = typeof data.population === "number" && Number.isFinite(data.population) && data.population >= 0;
        const hasDomainKey = LEGACY_DOMAIN_KEYS.some((k) => Object.prototype.hasOwnProperty.call(data, k));
        if(!hasValidPop || !hasDomainKey){
            return {
                valid: false,
                reason: "Formato legado inválido ou campos essenciais ausentes.",
            };
        }
    }

    if(data.population !== undefined){
        if(typeof data.population !== "number" || !Number.isFinite(data.population) || data.population < 0){
            return { valid: false, reason: "Campo 'population' inválido." };
        }
    }

    if(data.season !== undefined && !VALID_SEASONS.has(data.season)){
        return { valid: false, reason: "Campo 'season' inválido." };
    }

    if(data.weather !== undefined && !VALID_WEATHERS.has(data.weather)){
        return { valid: false, reason: "Campo 'weather' inválido." };
    }

    if(data.gameDifficulty !== undefined && !VALID_DIFFICULTIES.has(data.gameDifficulty)){
        return { valid: false, reason: "Campo 'gameDifficulty' inválido." };
    }

    if(data.modifiers !== undefined && !isPlainObject(data.modifiers)){
        return { valid: false, reason: "Campo 'modifiers' inválido." };
    }

    if(data.popDeaths !== undefined && !isPlainObject(data.popDeaths)){
        return { valid: false, reason: "Campo 'popDeaths' inválido." };
    }

    if(data.villageName !== undefined && typeof data.villageName !== "string"){
        return { valid: false, reason: "Campo 'villageName' inválido." };
    }

    return { valid: true };
}

export function parseAndValidateSaveJSON(rawText, fallbackName = "Vila Importada"){
    if(typeof rawText !== "string" || !rawText.trim()){
        return { ok: false, error: "Arquivo vazio." };
    }

    let parsed;
    try{
        parsed = JSON.parse(rawText);
    }catch{
        return { ok: false, error: "O arquivo não é um JSON válido." };
    }

    const validation = validateSaveSnapshot(parsed);
    if(!validation.valid){
        return { ok: false, error: validation.reason };
    }

    const backup = serializeState(game);
    const runtimeBackup = {
        gameStarted: game.gameStarted,
        gamePaused: game.gamePaused,
        gameOver: game.gameOver,
        gameSurrender: game.gameSurrender,
        destroyBuildingCheck: game.destroyBuildingCheck,
        gameTick: game.gameTick,
        activeEvents: game.activeEvents,
    };

    try{
        const ok = deserializeState(parsed);
        if(!ok){
            return { ok: false, error: "Não foi possível desserializar o save." };
        }

        if(!game.villageName || !game.villageName.trim()){
            const safeFallback = typeof fallbackName === "string" && fallbackName.trim()
                ? fallbackName.trim()
                : "Vila Importada";
            game.villageName = safeFallback;
        }

        const normalized = serializeState(game);
        return { ok: true, snapshot: normalized };
    }catch{
        return { ok: false, error: "Falha ao validar os dados do save." };
    }finally{
        deserializeState(backup);
        game.gameStarted = runtimeBackup.gameStarted;
        game.gamePaused = runtimeBackup.gamePaused;
        game.gameOver = runtimeBackup.gameOver;
        game.gameSurrender = runtimeBackup.gameSurrender;
        game.destroyBuildingCheck = runtimeBackup.destroyBuildingCheck;
        game.gameTick = runtimeBackup.gameTick;
        game.activeEvents = runtimeBackup.activeEvents;
    }
}

export function readHighScore(storage = globalThis.localStorage){
    const empty = createEmptyHighScore();
    if(!isStorageLike(storage)){
        return empty;
    }

    let raw = null;
    try{
        raw = storage.getItem(HIGHSCORE_KEY);
    }catch{
        return empty;
    }

    if(raw === null || raw === undefined){
        return empty;
    }

    const trimmed = String(raw).trim();
    if(!trimmed || trimmed === "null"){
        return empty;
    }

    // Structured JSON record
    if(trimmed.startsWith("{")){
        try{
            const parsed = JSON.parse(trimmed);
            if(!isPlainObject(parsed)) return empty;

            const scoreNum = Math.floor(toFiniteNumber(parsed.score, 0));
            const score = scoreNum > 0 ? scoreNum : 0;
            const version = typeof parsed.version === "string" && parsed.version.trim()
                ? parsed.version.trim()
                : null;
            const difficulty = VALID_DIFFICULTIES.has(parsed.difficulty)
                ? parsed.difficulty
                : null;

            return {
                schemaVersion: HIGHSCORE_SCHEMA_VERSION,
                score,
                version,
                difficulty,
            };
        }catch{
            return empty;
        }
    }

    // Legacy numeric string migration
    const legacyNum = Math.floor(Number(trimmed));
    if(Number.isFinite(legacyNum) && legacyNum > 0){
        const migrated = {
            schemaVersion: HIGHSCORE_SCHEMA_VERSION,
            score: legacyNum,
            version: null,
            difficulty: null,
        };
        try{
            storage.setItem(HIGHSCORE_KEY, JSON.stringify(migrated));
        }catch{
            // Ignore storage errors while returning migrated record
        }
        return migrated;
    }

    return empty;
}

export function updateHighScore(value, meta = {}, storage = globalThis.localStorage){
    let resolvedMeta = meta;
    let resolvedStorage = storage;

    if(isStorageLike(meta)){
        resolvedStorage = meta;
        resolvedMeta = {};
    }else if(!isPlainObject(meta)){
        resolvedMeta = {};
    }

    const candidate = Math.max(0, Math.floor(toFiniteNumber(value, 0)));
    const current = readHighScore(resolvedStorage);

    if(!isStorageLike(resolvedStorage)){
        return candidate > current.score
            ? {
                schemaVersion: HIGHSCORE_SCHEMA_VERSION,
                score: candidate,
                version: typeof resolvedMeta.version === "string" && resolvedMeta.version.trim()
                    ? resolvedMeta.version.trim()
                    : null,
                difficulty: VALID_DIFFICULTIES.has(resolvedMeta.difficulty)
                    ? resolvedMeta.difficulty
                    : null,
            }
            : current;
    }

    if(candidate > current.score){
        const nextRecord = {
            schemaVersion: HIGHSCORE_SCHEMA_VERSION,
            score: candidate,
            version: typeof resolvedMeta.version === "string" && resolvedMeta.version.trim()
                ? resolvedMeta.version.trim()
                : null,
            difficulty: VALID_DIFFICULTIES.has(resolvedMeta.difficulty)
                ? resolvedMeta.difficulty
                : null,
        };
        try{
            resolvedStorage.setItem(HIGHSCORE_KEY, JSON.stringify(nextRecord));
            return nextRecord;
        }catch{
            return current;
        }
    }

    return current;
}

export function resetHighScore(storage = globalThis.localStorage){
    const empty = createEmptyHighScore();
    if(!isStorageLike(storage)){
        return empty;
    }

    try{
        if(typeof storage.removeItem === "function"){
            storage.removeItem(HIGHSCORE_KEY);
        }else{
            storage.setItem(HIGHSCORE_KEY, JSON.stringify(empty));
        }
    }catch{
        // Ignore storage errors
    }

    return empty;
}
