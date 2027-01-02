import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { game } from "../data/gameData.js";
import { popsData } from "../data/popsData.js";
import { initGameState } from "../scripts/simulation.js";
import { resetSimHooks } from "../scripts/simHooks.js";
import {
    SCHEMA_VERSION,
    HIGHSCORE_SCHEMA_VERSION,
    HIGHSCORE_KEY,
    serializeState,
    deserializeState,
    readHighScore,
    updateHighScore,
    resetHighScore,
    validateSaveSnapshot,
    parseAndValidateSaveJSON,
} from "../scripts/serialize.js";

function createMemoryStorage(){
    const mem = new Map();
    return {
        mem,
        getItem: (k) => (mem.has(k) ? mem.get(k) : null),
        setItem: (k, v) => mem.set(k, String(v)),
        removeItem: (k) => mem.delete(k),
    };
}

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

    it("readHighScore migra valor legado numérico para objeto estruturado sem perda", () => {
        const storage = createMemoryStorage();
        storage.setItem(HIGHSCORE_KEY, "540");

        const record = readHighScore(storage);
        assert.deepEqual(record, {
            schemaVersion: HIGHSCORE_SCHEMA_VERSION,
            score: 540,
            version: null,
            difficulty: null,
        });

        const persisted = JSON.parse(storage.getItem(HIGHSCORE_KEY));
        assert.deepEqual(persisted, record);
    });

    it("updateHighScore compara numericamente, grava metadados e resetHighScore limpa manualmente", () => {
        const storage = createMemoryStorage();

        // String legado "9" vs número 100 (comparação lexicográfica daria errado)
        storage.setItem(HIGHSCORE_KEY, "9");
        const r1 = updateHighScore(100, { version: "0.21.0", difficulty: "hard" }, storage);
        assert.deepEqual(r1, {
            schemaVersion: HIGHSCORE_SCHEMA_VERSION,
            score: 100,
            version: "0.21.0",
            difficulty: "hard",
        });

        // String "20" vs highscore atual 100 (não deve sobrescrever)
        const r2 = updateHighScore("20", { version: "0.21.0", difficulty: "easy" }, storage);
        assert.equal(r2.score, 100);
        assert.equal(r2.difficulty, "hard");

        // Valor corrompido tratado como 0
        storage.setItem(HIGHSCORE_KEY, "abc");
        assert.equal(readHighScore(storage).score, 0);
        assert.equal(updateHighScore(25, { version: "0.21.0", difficulty: "normal" }, storage).score, 25);

        // JSON quebrado tratado como 0
        storage.setItem(HIGHSCORE_KEY, "{broken");
        assert.equal(readHighScore(storage).score, 0);

        // Reset manual
        const cleared = resetHighScore(storage);
        assert.equal(cleared.score, 0);
        assert.equal(storage.getItem(HIGHSCORE_KEY), null);
    });

    it("validateSaveSnapshot e parseAndValidateSaveJSON aceitam saves válidos e rejeitam inválidos sem corromper game", () => {
        game.villageName = "VilaAtiva";
        game.house = 4;
        game.wood = 77;
        game.gameStarted = true;
        game.gamePaused = false;

        const validSnapshot = serializeState(game);
        assert.equal(validateSaveSnapshot(validSnapshot).valid, true);

        const parsedValid = parseAndValidateSaveJSON(JSON.stringify({
            ...validSnapshot,
            villageName: "",
            house: 2,
            wood: 33,
        }), "ImportadaFallback");
        assert.equal(parsedValid.ok, true);
        assert.equal(parsedValid.snapshot.villageName, "ImportadaFallback");
        assert.equal(parsedValid.snapshot.house, 2);

        // Save legado válido
        const parsedLegacy = parseAndValidateSaveJSON(JSON.stringify({
            villageName: "LegadoOK",
            population: 12,
            house: 1,
        }));
        assert.equal(parsedLegacy.ok, true);
        assert.equal(parsedLegacy.snapshot.villageName, "LegadoOK");

        // Estado em execução não foi corrompido
        assert.equal(game.villageName, "VilaAtiva");
        assert.equal(game.house, 4);
        assert.equal(game.wood, 77);
        assert.equal(game.gameStarted, true);
        assert.equal(game.gamePaused, false);

        // Entradas inválidas
        assert.equal(parseAndValidateSaveJSON("{json invalido").ok, false);
        assert.equal(parseAndValidateSaveJSON("[]").ok, false);
        assert.equal(parseAndValidateSaveJSON("{}").ok, false);
        assert.equal(parseAndValidateSaveJSON(JSON.stringify({ foo: "bar" })).ok, false);
        assert.equal(parseAndValidateSaveJSON(JSON.stringify({ schemaVersion: SCHEMA_VERSION + 1, population: 10 })).ok, false);
        assert.equal(validateSaveSnapshot({ schemaVersion: SCHEMA_VERSION, season: "monsoon" }).valid, false);
    });
});
