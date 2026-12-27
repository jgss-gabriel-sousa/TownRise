import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { game } from "../data/gameData.js";
import { popsData } from "../data/popsData.js";
import { initGameState } from "../scripts/simulation.js";
import { resetSimHooks } from "../scripts/simHooks.js";
import {
    SCHEMA_VERSION,
    HIGHSCORE_KEY,
    serializeState,
    deserializeState,
    updateHighScore,
} from "../scripts/serialize.js";

function sumAssignedProfessions(){
    return Object.keys(popsData)
        .filter((p) => p !== "idle")
        .reduce((acc, p) => acc + (game[p] || 0), 0);
}

describe("Persistência (serializeState / deserializeState)", () => {
    beforeEach(() => {
        resetSimHooks();
        initGameState("normal");
    });

    it("roundtrip preserva prédios, recursos, estação, clima, modificadores e schemaVersion em todas as dificuldades", () => {
        for(const difficulty of ["easy", "normal", "hard"]){
            initGameState(difficulty);
            game.villageName = `Vila-${difficulty}`;
            game.market = 2;
            game.winery = 1;
            game.house = 3;
            game.gold = 45;
            game.wine = 18;
            game.season = "autumn";
            game.weather = "rain";
            game.modifiers = { drought: 90 };
            game.population = 20;
            game.worker = 8;

            const raw = JSON.stringify(serializeState(game));
            const parsed = JSON.parse(raw);

            assert.equal(parsed.schemaVersion, SCHEMA_VERSION);

            initGameState("normal");
            assert.equal(deserializeState(parsed), true);

            assert.equal(game.villageName, `Vila-${difficulty}`);
            assert.equal(game.gameDifficulty, difficulty);
            assert.equal(game.market, 2);
            assert.equal(game.winery, 1);
            assert.equal(game.house, 3);
            assert.equal(game.gold, 45);
            assert.equal(game.wine, 18);
            assert.equal(game.season, "autumn");
            assert.equal(game.weather, "rain");
            assert.deepEqual(game.modifiers, { drought: 90 });
        }
    });

    it("serializeState omite handles de runtime e caches derivados", () => {
        game.gameTick = 12345;
        game.destroyBuildingCheck = true;
        game.activeEvents = { test: { update: () => {} } };
        game.wood_production = { Madeireira: 2 };
        game.wood_consumption = { Ferraria: 1 };
        game.wood_balance = 1;
        game.wood_lack = true;

        const snapshot = serializeState(game);

        assert.equal("gameTick" in snapshot, false);
        assert.equal("destroyBuildingCheck" in snapshot, false);
        assert.equal("activeEvents" in snapshot, false);
        assert.equal("wood_production" in snapshot, false);
        assert.equal("wood_consumption" in snapshot, false);
        assert.equal("wood_balance" in snapshot, false);
        assert.equal("wood_lack" in snapshot, false);
    });

    it("deserializeState carrega saves legados sem schemaVersion/novos campos e mantém invariante demográfica", () => {
        const legacySave = {
            villageName: "Legado",
            population: 12,
            worker: 10,
            farmer: 10,
            house: 2,
            lumbermill: 1,
            cropField: 1,
            fruit: 30,
        };

        assert.equal(deserializeState(legacySave), true);
        assert.equal(game.villageName, "Legado");
        assert.equal(game.market, 0);
        assert.equal(game.winery, 0);
        assert.equal(game.wine, 0);
        assert.equal(game.gold, 0);
        assert.equal(game.idle + sumAssignedProfessions(), game.population);
        assert.ok(game.lifeQuality >= 0 && game.lifeQuality <= 1);
    });

    it("updateHighScore compara numericamente e trata valores corrompidos", () => {
        const mem = new Map();
        const storage = {
            getItem: (k) => (mem.has(k) ? mem.get(k) : null),
            setItem: (k, v) => mem.set(k, String(v)),
        };

        // String "9" vs número 100 (comparação lexicográfica daria errado)
        mem.set(HIGHSCORE_KEY, "9");
        assert.equal(updateHighScore(100, storage), 100);
        assert.equal(mem.get(HIGHSCORE_KEY), "100");

        // String "20" vs highscore atual 100 (não deve sobrescrever)
        assert.equal(updateHighScore("20", storage), 100);
        assert.equal(mem.get(HIGHSCORE_KEY), "100");

        // Valor corrompido tratado como 0
        mem.set(HIGHSCORE_KEY, "abc");
        assert.equal(updateHighScore(25, storage), 25);
        assert.equal(mem.get(HIGHSCORE_KEY), "25");
    });
});
