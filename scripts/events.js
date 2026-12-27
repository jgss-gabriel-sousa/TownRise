import { rand, shuffleArr } from "./funcs.js";
import { game } from "../data/gameData.js";
import { simHooks } from "./simHooks.js";

import { eventsData } from "../data/eventsData.js";
import { modifiersData } from "../data/modifiersData.js";

var _eventOrder;

export function getEventOrder(){
    if(!_eventOrder){
        _eventOrder = Object.keys(eventsData);
    }
    return _eventOrder;
}

export function shuffleEventOrder(){
    return shuffleArr(getEventOrder());
}

export function events(){
    newEvents();
    runEvents();
    
    updateModifiers();
}

export function newEvents(){
    if(game.totalDays <= 90) return null;

    for(const e of getEventOrder()){
        const evt = eventsData[e];
        if(!evt) continue;

        const rareness = typeof evt.rareness === "function" ? evt.rareness() : evt.rareness;
        if(!Number.isFinite(rareness) || rareness <= 0) continue;

        if(rand(0, rareness) == 0){
            if(evt.hasOwnProperty("modifier") && game.modifiers[evt.modifier]) continue;
            if(evt.hasOwnProperty("condition") && !evt.condition()) continue;

            evt.onTrigger();

            if(evt.hasOwnProperty("modifier")){
                const rawDuration = modifiersData[evt.modifier].duration;
                game.modifiers[evt.modifier] = typeof rawDuration === "function" ? rawDuration() : rawDuration;
            }

            simHooks.onEventTriggered(e, evt);

            return e; //Only one event per day
        }
    }

    return null;
}

function runEvents(){
    for(const e in game.activeEvents){
        const evt = game.activeEvents[e];

        evt.update();
    }
}

export function updateModifiers(){
    for(const m in game.modifiers){
        if(!modifiersData.hasOwnProperty(m)){
            delete game.modifiers[m];
            continue;
        }

        game.modifiers[m]--;
        modifiersData[m].effect();

        if(game.modifiers[m] <= 0){
            delete game.modifiers[m];
        }
    }

    simHooks.onModifiersUpdated();
}