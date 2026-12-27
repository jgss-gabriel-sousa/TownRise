import { game } from "../data/gameData.js";
import { updateDataInfo } from "./ui/ui.js";
import { buildingHTML, destroyBuildingHTML,updateMapItemsScale } from "./ui/buildingsUI.js";
import { average } from "./funcs.js";
import { jobs, rebalanceProfessions } from "./jobs.js";
import { buildingsData } from "../data/buildingsData.js";
import { resourceChange } from "./resources.js";

import { cropField } from "./buildings/cropField.js";
import { orchard } from "./buildings/orchard.js";
import { homes } from "./buildings/homes.js";

export function buildingsUpdate(){
    jobs();

    //Specific Updates
    cropField();
    orchard();

    generalUpdate();

    homes();

    updateMapItemsScale();

/*
    //school();
    cropField();
    farm();
    tailorsmith();
    foundry();
    lumbermill();
    sawmill();
    //warehouse();
    //quarry();
    mine();
    tavern();*/
}

function generalUpdate(){
    const totalWinterNeeds = {};

    for(const b in buildingsData){
        if(!game[b] || game[b] <= 0) continue;

        const building = buildingsData[b];

        let allInputSupply = [];
        let allJobSupply = [];

        //Jobs
        for(const j in building.jobs){
            let jobSupply = game[j+"_jobs"] > 0 ? game[j]/game[j+"_jobs"] : 0;

            if(jobSupply > 1) jobSupply = 1;
            if(!jobSupply) jobSupply = 0;

            allJobSupply.push(jobSupply);
        }

        //Calculate Input/Needs Supply
        for(const c in building.maintenance){
            const inputConsumption = building.maintenance[c] * game[b];
            if(inputConsumption <= 0) continue;

            let inputSupply = game[c]/inputConsumption;
            
            if(inputSupply > 1) inputSupply = 1;
            if(inputSupply < 1) game[c+"_lack"] = true;
            if(!inputSupply) inputSupply = 0;

            allInputSupply.push(inputSupply);
        }

        if(allJobSupply.length == 0) allJobSupply.push(1);
        if(allInputSupply.length == 0) allInputSupply.push(1);

        const jobSupply = average(allJobSupply);
        const inputSupply = average(allInputSupply);
        const productivityImpacts = game.impacts.hasOwnProperty(b+"_productivity") ? game.impacts[b+"_productivity"] : 1;
        const productivity = (jobSupply * inputSupply * game.productivity) * productivityImpacts;

        //Discount Input/Needs Supply (based in productivity)
        for(const c in building.maintenance){
            const inputConsumption = building.maintenance[c] * game[b] * productivity;

            resourceChange("consumption", c, building.name, inputConsumption);
        }

        //Winter Needs
        if(game.season == "winter" && building.hasOwnProperty("winter_needs")){
            for(const c in building.winter_needs){
                const wNeedConsumption = building.winter_needs[c] * game[b];
                totalWinterNeeds[c] = (totalWinterNeeds[c] || 0) + wNeedConsumption;

                resourceChange("consumption", c, building.name, wNeedConsumption);
            }
        }

        //Production
        for(const p in building.production){
            const prod = building.production[p] * game[b] * productivity;
            
            resourceChange("production", p, building.name, prod);
        }
    }

    //Flag winter shortages before homes() computes popLimit
    for(const c in totalWinterNeeds){
        if((game[c] || 0) < totalWinterNeeds[c]){
            game[c + "_lack"] = true;
        }
    }
}

export function buildBuilding(id){
    if(!game.gameStarted || !buildingsData.hasOwnProperty(id)) return;

    const building = buildingsData[id];

    for(const n in building.build){
        if(game[n] < building.build[n])
            return;
    }

    game[id]++;

    for(const n in building.build){
        game[n] -= building.build[n];
    }

    buildingHTML(id);
    updateMapItemsScale();
    jobs();
    rebalanceProfessions();
    updateDataInfo();
}

let constructInPause = false;
function pauseError(){
    if(!constructInPause){
        Swal.fire({
            text: "O jogo está pausado, você não pode construir.",
            confirmButtonText: "Ok",
        })

        constructInPause = true;
        setTimeout(()=>{constructInPause = false}, 60000);
    }
}

export function destroyBuilding(id, qty = 1){
    if(!buildingsData.hasOwnProperty(id)) return false;
    if(!Number.isFinite(qty) || qty <= 0) return false;
    if(!game[id] || game[id] < qty) return false;

    game[id] -= qty;
    
    const building = buildingsData[id];
    for(const n in building.build){
        game[n] += building.build[n] * 0.5 * qty;
    }

    destroyBuildingHTML(id, qty);
    updateMapItemsScale();
    jobs();
    rebalanceProfessions();
    updateDataInfo();
    return true;
}
