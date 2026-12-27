import { game } from "../data/gameData.js"
import { popsData } from "../data/popsData.js"
import { resourceChange } from "./resources.js"

const FOOD_WEIGHTS = {
    grain: 0.25,
    milk: 0.25,
    meat: 0.15,
    fruit: 0.10,
    bread: 0.25,
};

let difficulty = 0.75;

export function popsUpdate(diff){
    difficulty = Number.isFinite(diff) ? diff : 0.75;

    foodConsumption();

    goodsConsumption();
}

function foodConsumption(){
    const availableWeights = {};
    let totalAvailableWeight = 0;

    for(const [food, weight] of Object.entries(FOOD_WEIGHTS)){
        if((game[food] || 0) > 0){
            availableWeights[food] = weight;
            totalAvailableWeight += weight;
        }
        else{
            availableWeights[food] = 0;
            game[food + "_lack"] = true;
        }
    }

    for(const p in popsData){
        const baseCsmpt = popsData[p].food_consumption * (game[p] || 0) * difficulty;
        game.food_consumption += baseCsmpt;

        if(totalAvailableWeight > 0 && baseCsmpt > 0){
            for(const [food, weight] of Object.entries(availableWeights)){
                if(weight > 0){
                    resourceChange(
                        "consumption",
                        food,
                        "População",
                        baseCsmpt * (weight / totalAvailableWeight)
                    );
                }
            }
        }
    }
}

function goodsConsumption(){
    for(const p in popsData) {
        const pop = popsData[p];

        if(pop.hasOwnProperty("consumption")) {
            for(const goods in pop.consumption) {
                if(game.hasOwnProperty(goods+"_balance")) {
                    const popCsmpt = pop.consumption[goods]*(game[p] || 0)*difficulty;
                    
                    resourceChange("consumption", goods, "População", popCsmpt);
                }
            }
        }
    }
}