import { buildingsData } from "../data/buildingsData.js";
import { popsData } from "../data/popsData.js";
import { game } from "../data/gameData.js";

export function jobs(){
    for(const p in popsData){
        if(p == "idle") continue;
        
        game[p+"_jobs"] = 0;
    }

    for(const b in buildingsData){
        if(buildingsData[b].hasOwnProperty("jobs")){
            for(const j in buildingsData[b].jobs){
                const jobsCount = buildingsData[b].jobs[j] * (game[b] || 0);
                game[j+"_jobs"] += jobsCount;
            }
        }
    }
}

export function rebalanceProfessions(){
    game.population = Math.max(0, Math.floor(Number(game.population) || 0));

    const profs = Object.keys(popsData).filter(p => p !== "idle");
    let totalAssigned = 0;

    for(const p of profs){
        const maxJobs = Math.max(0, Math.floor(Number(game[p + "_jobs"]) || 0));
        game[p + "_jobs"] = maxJobs;
        const val = Math.max(0, Math.min(Math.floor(Number(game[p]) || 0), maxJobs));
        game[p] = val;
        totalAssigned += val;
    }

    if(totalAssigned > game.population){
        if(game.population === 0){
            for(const p of profs){
                game[p] = 0;
            }
            totalAssigned = 0;
        }
        else{
            const remainders = [];
            let assignedSum = 0;

            for(const p of profs){
                if(game[p] <= 0) continue;

                const exact = (game[p] * game.population) / totalAssigned;
                const floored = Math.floor(exact);
                game[p] = floored;
                assignedSum += floored;
                remainders.push({
                    p,
                    remainder: exact - floored,
                    maxJobs: game[p + "_jobs"],
                });
            }

            remainders.sort((a, b) => b.remainder - a.remainder);

            let left = game.population - assignedSum;
            for(let i = 0; i < remainders.length && left > 0; i++){
                const item = remainders[i];
                if(game[item.p] < item.maxJobs){
                    game[item.p]++;
                    left--;
                }
            }

            totalAssigned = game.population - left;
        }
    }

    game.idle = Math.max(0, game.population - totalAssigned);
}