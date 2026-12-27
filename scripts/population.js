import { popsUpdate } from "./pops.js";
import { game } from "../data/gameData.js";
import { rand } from "./funcs.js";
import { logPush } from "./ui/log.js";
import { rebalanceProfessions } from "./jobs.js";

let difficulty = 0.75;

function getDifficultyFactor(){
    if(game.gameDifficulty == "hard")   return 1;
    if(game.gameDifficulty == "normal") return 0.75;
    if(game.gameDifficulty == "easy")   return 0.5;
    return 0.75;
}

export function populationStart(){
    difficulty = getDifficultyFactor();
}

export function populationUpdate(){
    difficulty = getDifficultyFactor();

    popsUpdate(difficulty);
    popGrowth();
    popDeaths();

    game.population = Math.max(0, Math.floor(Number(game.population) || 0));
    rebalanceProfessions();

    if(game.population > game.popRecord) game.popRecord = game.population;
}

export function popGrowth(){
    if(game.population <= 0){
        game.popGrowth = 0;
        game.popDeath = 0;
        return;
    }

    if(rand(0,5) != 0) return;
    
    const growthImpact = game.impacts.popGrowth > 0 ? game.impacts.popGrowth : 1;
    let popGrowth = rand(0,5)+((game.lifeQuality/0.5));
    popGrowth /= 100;
    
    popGrowth = Math.round((game.population * popGrowth) * growthImpact);
    if(popGrowth < 1 && rand(0, Math.max(1, Math.round(4 / growthImpact))) == 0)
        popGrowth = 1;

    let popDeath = Math.round((game.population*(rand(0,5)/100))*game.impacts.popDeath);
    if(popDeath > game.population)
        popDeath = game.population;
    popDeath = rand(0, popDeath + 1);

    game.popGrowth = popGrowth / game.population;
    game.popDeath = popDeath / game.population;

    game.population = Math.max(0, game.population + popGrowth - popDeath);

    if(popDeath > popGrowth){
        if(popDeath-popGrowth == 1) 
            logPush("1 cidadão morreu");
        else
            logPush((popDeath-popGrowth)+" cidadãos morreram");

        if(game.popDeaths.hasOwnProperty("natural"))
            game.popDeaths["natural"] += popDeath;
        else
            game.popDeaths["natural"] = popDeath;
    }    
}

function popDeaths(){
    hungryDeaths();
    homelessDeaths();
    cold();
    //randDeaths();
}

export function hungryDeaths(){
    if(game.population <= 0 || game.food_consumption <= 0 || rand(0,5) != 0) return 0;

    const hungry = (game.food_consumption - game.food)/game.food_consumption;
    
    if(hungry > 0){
        let popDeath = rand(1, Math.max(1, Math.ceil(hungry * game.population)));
        popDeath = Math.min(game.population, Math.max(0, popDeath));

        game.population = Math.max(0, game.population - popDeath);

        if(popDeath > 1)        logPush(popDeath+" cidadãos morreram de fome");
        if(popDeath == 1)       logPush(popDeath+" cidadão morreu de fome");

        if(popDeath > 0){
            if(game.popDeaths.hasOwnProperty("hungry"))
                game.popDeaths["hungry"] += popDeath;
            else
                game.popDeaths["hungry"] = popDeath;
        }

        return popDeath;
    }

    return 0;
}

export function homelessDeaths(){
    const homelessPops = Math.max(0, game.population - game.popLimit);
    if(homelessPops <= 0 || game.population <= 0) return 0;
    if(rand(0,5) != 0) return 0;

    let homelessDeathChance = 2.5;
    if(game.gameDifficulty == "hard")   homelessDeathChance = 5;
    if(game.gameDifficulty == "normal") homelessDeathChance = 2.5;
    if(game.gameDifficulty == "easy")   homelessDeathChance = 1.25;

    if(game.season == "winter") homelessDeathChance *= 2;
    if(game.season == "summer") homelessDeathChance *= 1.4;

    if(game.weather == "rain")  homelessDeathChance *= 1.4;
    if(game.weather == "snow")  homelessDeathChance *= 2;

    if(game.clothes < game.population){
        const MAX_CLOTHES_DEATH_CHANCE = 2;
        
        let clothesLack = game.clothes / game.population;
        if(!clothesLack) clothesLack = 0.001;

        let clothesLackDeathChance = 1 / clothesLack;
        if(clothesLack > 1) clothesLackDeathChance = 0;
        if(clothesLackDeathChance > MAX_CLOTHES_DEATH_CHANCE) clothesLackDeathChance = MAX_CLOTHES_DEATH_CHANCE;

        homelessDeathChance *= clothesLackDeathChance;
    }
    
    homelessDeathChance = Math.round(homelessDeathChance);

    const popDeathChance = rand(0, 100) < homelessDeathChance;
    let popDeath = 0;

    if(popDeathChance){
        popDeath = Math.ceil((rand(0, homelessDeathChance) / 100) * homelessPops);
    }

    popDeath = Math.min(game.population, Math.min(homelessPops, Math.max(0, popDeath)));
    game.population = Math.max(0, game.population - popDeath);

    if(popDeath > 1)    logPush(popDeath+" cidadãos morreram sem abrigo");
    if(popDeath == 1)   logPush(popDeath+" cidadão morreu sem abrigo");

    if(popDeath > 0){
        if(game.popDeaths.hasOwnProperty("homeless"))
            game.popDeaths["homeless"] += popDeath;
        else
            game.popDeaths["homeless"] = popDeath;
    }

    return popDeath;
}

export function cold(){
    if(game.population <= 0 || rand(0,5) != 0) return 0;

    const popWithoutClothes = Math.max(0, game.population - Math.floor(game.clothes));
    if(popWithoutClothes <= 0) return 0;
    if(popWithoutClothes > 1) game.clothes_lack = true;

    let deathChance = 10;
    if(game.season == "winter") deathChance *= 4;
    
    const diff = getDifficultyFactor();
    let popDeath = Math.round((rand(0, deathChance) / 100) * popWithoutClothes * diff);
    popDeath = Math.min(game.population, Math.max(0, popDeath));

    if(popDeath > 0){
        if(game.popDeaths.hasOwnProperty("cold"))
            game.popDeaths["cold"] += popDeath;
        else
            game.popDeaths["cold"] = popDeath;

        game.population = Math.max(0, game.population - popDeath);
    }

    return popDeath;
}
