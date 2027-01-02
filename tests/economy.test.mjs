import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { game } from "../data/gameData.js";
import { buildingsData } from "../data/buildingsData.js";
import { resources } from "../data/resourcesData.js";
import { initGameState } from "../scripts/simulation.js";
import { resetSimHooks } from "../scripts/simHooks.js";
import { popsUpdate } from "../scripts/pops.js";
import { buildBuilding, destroyBuilding, buildingsUpdate } from "../scripts/buildings.js";
import { jobs } from "../scripts/jobs.js";
import {
    resetResource,
    lifeQualityCalc,
    foodCalc,
    toolsAccessCalc,
    aleAccessCalc,
    productivityCalc,
    happinessCalc,
} from "../scripts/gameTick.js";

function resetAllResources(){
    for(const r of Object.keys(resources)){
        resetResource(r);
    }
    game.food_consumption = 0;
}

describe("Economia, alimentação, construção e lifeQuality", () => {
    beforeEach(() => {
        resetSimHooks();
        initGameState("normal");
    });

    it("consumo alimentar converge para sum(pop * food_consumption * diff) independente dos tipos em estoque", () => {
        const scenarios = [
            { grain: 100 },
            { grain: 100, fruit: 100, bread: 100 },
            { grain: 100, milk: 100, meat: 100, fruit: 100, bread: 100 },
        ];
        const expected = 10 * 0.025 * 0.75; // 10 idle * 0.025 * normal(0.75)

        for(const stock of scenarios){
            initGameState("normal");
            resetAllResources();
            game.grain = 0; game.milk = 0; game.meat = 0; game.fruit = 0; game.bread = 0;
            Object.assign(game, stock);

            popsUpdate(0.75);

            const totalFoodConsumed = ["grain", "milk", "meat", "fruit", "bread"]
                .reduce((acc, f) => acc + (game[f + "_consumption"]["População"] || 0), 0);

            assert.ok(Math.abs(game.food_consumption - expected) < 1e-9);
            assert.ok(Math.abs(totalFoodConsumed - expected) < 1e-9);
        }

        // Sem nenhum alimento em estoque: zero NaN/Infinity
        initGameState("normal");
        resetAllResources();
        game.grain = 0; game.milk = 0; game.meat = 0; game.fruit = 0; game.bread = 0;
        popsUpdate(0.75);
        assert.ok(Number.isFinite(game.food_consumption));
        assert.equal(game.food_consumption, expected);
    });

    it("market produz gold sem dependência circular e sustenta mill, bakery e foundry", () => {
        assert.ok(buildingsData.market);
        assert.equal(buildingsData.market.production.gold > 0, true);
        assert.equal(buildingsData.market.maintenance.gold, undefined);

        game.market = 2;
        game.mill = 1;
        game.bakery = 1;
        game.foundry = 1;
        game.planks = 100;
        game.clothes = 100;
        game.grain = 100;
        game.flour = 100;
        game.butter = 100;
        game.coal = 100;
        game.iron = 100;
        game.gold = 100;
        game.tools = 100;
        game.productivity = 1;

        jobs();
        game.worker = game.worker_jobs;
        game.artificer = game.artificer_jobs;
        game.patrician = game.patrician_jobs;
        game.noble = game.noble_jobs;

        resetAllResources();
        buildingsUpdate();

        assert.equal(game.gold_production["Mercado"], 8);
        assert.equal(game.gold_lack, false);
        assert.equal(game.flour_production["Moinho"], 3);
        assert.equal(game.bread_production["Padaria"], 8);
        assert.equal(game.steel_production["Fundição"], 0.5);
    });

    it("winery produz wine a partir de fruit e wood; patrician e noble consomem wine", () => {
        assert.ok(resources.wine);
        assert.ok(buildingsData.winery);

        game.winery = 1;
        game.fruit = 100;
        game.wood = 100;
        game.productivity = 1;
        jobs();
        game.worker = game.worker_jobs;
        game.artificer = game.artificer_jobs;
        game.patrician = 2;
        game.noble = 1;

        resetAllResources();
        buildingsUpdate();
        popsUpdate(1);

        assert.equal(game.wine_production["Vinícola"], 2);
        const expectedWineCons = (2 * 0.05) + (1 * 0.1);
        assert.ok(Math.abs(game.wine_consumption["População"] - expectedWineCons) < 1e-9);
    });

    it("buildBuilding deduz custos e recusa sem recursos ou antes de gameStarted", () => {
        game.wood = 100;
        game.gameStarted = false;
        assert.equal(buildBuilding("shack"), false);
        assert.equal(game.shack, 0);

        game.gameStarted = true;
        assert.equal(buildBuilding("shack"), true);
        assert.equal(game.shack, 1);
        assert.equal(game.wood, 96);

        game.wood = 2;
        assert.equal(buildBuilding("shack"), false);
        assert.equal(game.shack, 1);
    });

    it("destroyBuilding recusa qty inválida ou maior que o estoque e reembolsa 0.5 * qty", () => {
        game.house = 2;
        game.wood = 0;
        game.stone = 0;
        game.iron = 0;
        game.planks = 0;

        assert.equal(destroyBuilding("house", 0), false);
        assert.equal(destroyBuilding("house", -1), false);
        assert.equal(destroyBuilding("house", Number.NaN), false);
        assert.equal(destroyBuilding("house", 3), false);
        assert.equal(game.house, 2);

        assert.equal(destroyBuilding("house", 2), true);
        assert.equal(game.house, 0);
        assert.equal(game.wood, buildingsData.house.build.wood * 0.5 * 2);
        assert.equal(game.stone, buildingsData.house.build.stone * 0.5 * 2);
        assert.equal(game.iron, buildingsData.house.build.iron * 0.5 * 2);
        assert.equal(game.planks, buildingsData.house.build.planks * 0.5 * 2);
    });

    it("inverno sem madeira marca wood_lack antes de homes() e reduz popLimit", () => {
        game.season = "winter";
        game.wood = 0;
        game.shack = 1;      // popLimit base 4 * 0.25 = 1
        game.house = 1;      // popLimit base 8 * 0.50 = 4
        game.nobleHouse = 1; // popLimit base 16 * 0.75 = 12

        resetAllResources();
        game.popLimit = 10;
        buildingsUpdate();

        assert.equal(game.wood_lack, true);
        assert.equal(game.popLimit, 10 + 1 + 4 + 12);
    });

    it("lifeQualityCalc varia dinamicamente em [0, 1] e retorna 0 sem NaN se population === 0", () => {
        // Estado inicial: habitação 1, roupa 1, comida >15d (1), variedade 1/5 (0.2) => 0.8
        assert.equal(lifeQualityCalc(), 0.8);

        // Todos os 5 alimentos e recursos completos => 1.0
        game.grain = 100;
        game.meat = 100;
        game.fruit = 100;
        game.bread = 100;
        game.milk = 100;
        game.clothes = 50;
        game.popLimit = 20;
        game.food_consumption = 1;
        foodCalc();
        assert.equal(lifeQualityCalc(), 1);

        // População sem roupas, sem comida e superlotada => queda drástica
        game.grain = 0; game.meat = 0; game.fruit = 0; game.bread = 0; game.milk = 0;
        game.clothes = 0;
        game.popLimit = 5;
        game.population = 20;
        foodCalc();
        const lowLq = lifeQualityCalc();
        assert.ok(lowLq >= 0 && lowLq < 0.1);

        // População zero => 0 sem NaN
        game.population = 0;
        assert.equal(lifeQualityCalc(), 0);
    });

    it("toolsAccessCalc e aleAccessCalc são puras; productivityCalc e happinessCalc sinalizam falta", () => {
        game.population = 10;
        game.tools = 0;
        game.ale = 0;
        game.tools_lack = false;
        game.ale_lack = false;

        assert.equal(toolsAccessCalc(), 0);
        assert.equal(aleAccessCalc(), 0);
        assert.equal(game.tools_lack, false);
        assert.equal(game.ale_lack, false);

        game.tools = 5;
        game.ale = 5;
        assert.equal(toolsAccessCalc(), 0.5);
        assert.equal(aleAccessCalc(), 0.5);
        assert.equal(game.tools_lack, false);
        assert.equal(game.ale_lack, false);

        productivityCalc();
        happinessCalc();
        assert.equal(game.tools_lack, true);
        assert.equal(game.ale_lack, true);

        game.tools_lack = false;
        game.ale_lack = false;
        game.tools = 10;
        game.ale = 10;
        productivityCalc();
        happinessCalc();
        assert.equal(game.tools_lack, false);
        assert.equal(game.ale_lack, false);
    });
});
