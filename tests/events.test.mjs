import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import { game } from "../data/gameData.js";
import { eventsData } from "../data/eventsData.js";
import { modifiersData } from "../data/modifiersData.js";
import { initGameState } from "../scripts/simulation.js";
import { registerSimHooks, resetSimHooks } from "../scripts/simHooks.js";
import { getEventOrder, shuffleEventOrder, newEvents, updateModifiers } from "../scripts/events.js";

describe("Eventos e modificadores", () => {
    beforeEach(() => {
        resetSimHooks();
        initGameState("normal");
    });

    it("plague avalia condition e rareness dinamicamente com base em lifeQuality", () => {
        game.lifeQuality = 0.95;
        assert.equal(eventsData.plague.condition(), false);

        game.lifeQuality = 0.94;
        assert.equal(eventsData.plague.condition(), true);

        const rHigh = eventsData.plague.rareness();
        game.lifeQuality = 0.2;
        const rLow = eventsData.plague.rareness();
        assert.ok(rLow < rHigh, `esperava rareness(${rLow}) < rareness(${rHigh})`);
    });

    it("plague aplica +200% de mortalidade (popDeath *= 3), dura 360 ticks e expira", () => {
        game.modifiers.plague = modifiersData.plague.duration();
        assert.equal(game.modifiers.plague, 360);

        game.impacts.popDeath = 1;
        updateModifiers();
        assert.equal(game.impacts.popDeath, 3);
        assert.equal(game.modifiers.plague, 359);

        game.modifiers.plague = 1;
        updateModifiers();
        assert.equal(game.modifiers.plague, undefined);
    });

    it("drought aplica -60% (*= 0.4) e duration é múltiplo dinâmico de 90 em [90, 450]", () => {
        game.impacts.cropField_productivity = 1;
        game.impacts.orchard_productivity = 1;
        modifiersData.drought.effect();
        assert.ok(Math.abs(game.impacts.cropField_productivity - 0.4) < 1e-9);
        assert.ok(Math.abs(game.impacts.orchard_productivity - 0.4) < 1e-9);

        const durations = new Set();
        for(let i = 0; i < 60; i++){
            const d = modifiersData.drought.duration();
            assert.equal(d % 90, 0);
            assert.ok(d >= 90 && d <= 450);
            durations.add(d);
        }
        assert.ok(durations.size > 1, "duration deveria variar entre execuções");
    });

    it("spring_festival aplica multiplicadores exatos e respeita exclusão mútua e estação", () => {
        game.impacts.popGrowth = 1;
        game.impacts.happiness = 1;
        game.impacts.cropField_productivity = 1;
        modifiersData.spring_festival.effect();
        assert.ok(Math.abs(game.impacts.popGrowth - 1.2) < 1e-9);
        assert.ok(Math.abs(game.impacts.happiness - 1.2) < 1e-9);
        assert.ok(Math.abs(game.impacts.cropField_productivity - 1.4) < 1e-9);

        game.season = "spring";
        game.day = 2;
        assert.equal(eventsData.spring_festival.condition(), true);

        game.modifiers.plague = 10;
        assert.equal(eventsData.spring_festival.condition(), false);
        delete game.modifiers.plague;

        game.season = "winter";
        assert.equal(eventsData.spring_festival.condition(), false);
    });

    it("shuffleEventOrder embaralha chaves; newEvents bloqueia totalDays <= 90 e dispara plague quando elegível", () => {
        const order = shuffleEventOrder();
        assert.equal(order.length, Object.keys(eventsData).length);
        assert.deepEqual([...order].sort(), Object.keys(eventsData).sort());

        let triggeredId = null;
        registerSimHooks({
            onEventTriggered: (id) => { triggeredId = id; },
        });

        const origRandom = Math.random;
        Math.random = () => 0;
        try{
            game.totalDays = 90;
            game.lifeQuality = 0.8;
            assert.equal(newEvents(), null);
            assert.equal(triggeredId, null);

            // Forçar apenas plague elegível (inverno bloqueia spring_festival e drought)
            game.totalDays = 91;
            game.season = "winter";
            game.lifeQuality = 0.8;
            const currentOrder = getEventOrder();
            assert.ok(currentOrder.includes("plague"));

            const fired = newEvents();
            assert.equal(fired, "plague");
            assert.equal(triggeredId, "plague");
            assert.equal(game.modifiers.plague, 360);
        }finally{
            Math.random = origRandom;
        }
    });
});
