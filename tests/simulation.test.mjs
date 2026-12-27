import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { game } from "../data/gameData.js";
import { popsData } from "../data/popsData.js";
import { resources } from "../data/resourcesData.js";
import { initGameState, evaluateGameOver, stepDay } from "../scripts/simulation.js";
import { resetSimHooks } from "../scripts/simHooks.js";
import { homelessDeaths, hungryDeaths, cold } from "../scripts/population.js";
import { jobs, rebalanceProfessions } from "../scripts/jobs.js";

function sumAssignedProfessions(){
    return Object.keys(popsData)
        .filter((p) => p !== "idle")
        .reduce((acc, p) => acc + (game[p] || 0), 0);
}

function assertNoInvalidNumbers(){
    const scalars = [
        "population",
        "popLimit",
        "food",
        "food_consumption",
        "productivity",
        "happiness",
        "lifeQuality",
        "score",
    ];
    for(const key of scalars){
        assert.ok(Number.isFinite(game[key]), `game.${key} inválido: ${game[key]}`);
    }
    for(const r of Object.keys(resources)){
        assert.ok(Number.isFinite(game[r]), `recurso ${r} inválido: ${game[r]}`);
        assert.ok(Number.isFinite(game[r + "_balance"]), `balanço ${r} inválido: ${game[r + "_balance"]}`);
    }
}

describe("Simulação e invariantes demográficas", () => {
    beforeEach(() => {
        resetSimHooks();
        initGameState("normal");
    });

    it("inicializa estado com população 10, estoques iniciais, lifeQuality em (0, 1) e zero NaN", () => {
        assert.equal(game.population, 10);
        assert.equal(game.idle, 10);
        assert.equal(game.popLimit, 10);
        assert.equal(game.fruit, 50);
        assert.equal(game.wood, 20);
        assert.ok(game.lifeQuality > 0 && game.lifeQuality < 1);
        assert.equal(game.lifeQuality, 0.8);
        assertNoInvalidNumbers();
    });

    it("mantém population >= 0 mesmo sob fome extrema, inverno sem roupas e sem abrigo", () => {
        const origRandom = Math.random;
        Math.random = () => 0;
        try{
            game.population = 5;
            game.food = 0;
            game.food_consumption = 100;
            game.clothes = 0;
            game.popLimit = 0;
            game.season = "winter";
            game.weather = "snow";

            for(let i = 0; i < 20; i++){
                hungryDeaths();
                homelessDeaths();
                cold();
                assert.ok(game.population >= 0, `population negativa: ${game.population}`);
            }
        }finally{
            Math.random = origRandom;
        }
    });

    it("evaluateGameOver dispara quando population <= 0 e faz clamp de população negativa", () => {
        assert.equal(evaluateGameOver(), false);

        game.population = -3;
        assert.equal(evaluateGameOver(), true);
        assert.equal(game.population, 0);
        assert.equal(game.gameOver, true);
    });

    it("homelessDeaths retorna 0 quando population <= popLimit", () => {
        const origRandom = Math.random;
        Math.random = () => 0;
        try{
            game.population = 8;
            game.popLimit = 20;
            assert.equal(homelessDeaths(), 0);
            assert.equal(game.population, 8);

            game.population = 20;
            game.popLimit = 20;
            assert.equal(homelessDeaths(), 0);
            assert.equal(game.population, 20);
        }finally{
            Math.random = origRandom;
        }
    });

    it("rebalanceProfessions preserva idle + sum(profissões) === population", () => {
        game.lumbermill = 2; // 12 worker jobs
        game.cropField = 2;  // 12 farmer jobs
        jobs();

        game.population = 20;
        game.worker = 10;
        game.farmer = 8;
        rebalanceProfessions();
        assert.equal(game.idle + sumAssignedProfessions(), game.population);

        // Queda brusca de população
        game.population = 5;
        rebalanceProfessions();
        assert.equal(game.idle + sumAssignedProfessions(), 5);

        // População zero
        game.population = 0;
        rebalanceProfessions();
        assert.equal(game.idle, 0);
        assert.equal(sumAssignedProfessions(), 0);
    });

    it("simula 360 dias (1 ano) percorrendo as 4 estações e incrementando year", () => {
        const seasonsSeen = new Set([game.season]);
        game.grain = 50000;
        game.meat = 50000;
        game.fruit = 50000;
        game.bread = 50000;
        game.milk = 50000;
        game.clothes = 50000;
        game.tools = 50000;
        game.ale = 50000;
        game.wood = 50000;
        game.house = 100;

        for(let d = 0; d < 360; d++){
            stepDay();
            seasonsSeen.add(game.season);
            assertNoInvalidNumbers();
            assert.equal(game.idle + sumAssignedProfessions(), game.population);
        }

        assert.deepEqual([...seasonsSeen].sort(), ["autumn", "spring", "summer", "winter"]);
        assert.equal(game.year, 1);
        assert.equal(game.season, "spring");
        assert.equal(game.totalDays, 361);
    });

    it("simula 3.600 dias (10 anos) mantendo invariantes e métricas em [0, 1]", () => {
        game.grain = 1000000;
        game.meat = 1000000;
        game.fruit = 1000000;
        game.bread = 1000000;
        game.milk = 1000000;
        game.clothes = 1000000;
        game.tools = 1000000;
        game.ale = 1000000;
        game.wood = 1000000;
        game.house = 500;

        for(let d = 0; d < 3600; d++){
            const alive = stepDay();
            assertNoInvalidNumbers();
            assert.ok(game.population >= 0);
            assert.ok(game.productivity >= 0 && game.productivity <= 1);
            assert.ok(game.happiness >= 0 && game.happiness <= 1);
            assert.ok(game.lifeQuality >= 0 && game.lifeQuality <= 1);
            assert.equal(game.idle + sumAssignedProfessions(), game.population);
            if(!alive) break;
        }

        assert.equal(game.gameOver, false);
        assert.equal(game.year, 10);
    });
});
