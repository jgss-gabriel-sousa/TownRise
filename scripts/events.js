import { rand, shuffleArr } from "./funcs.js";
import { game } from "../data/gameData.js"
import { pauseGame, playGame } from "./gameTime.js";
import { modifiersUI } from "./ui/ui.js";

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

function newEvents(){
    if(game.totalDays <= 90) return;

    for(const e of getEventOrder()){
        const evt = eventsData[e];
        if(!evt) continue;

        const rareness = typeof evt.rareness === "function" ? evt.rareness() : evt.rareness;
        if(!Number.isFinite(rareness) || rareness <= 0) continue;

        if(rand(0, rareness) == 0){
            if(evt.hasOwnProperty("modifier") && game.modifiers[evt.modifier]) continue;
            if(evt.hasOwnProperty("condition") && !evt.condition()) continue;

            evt.onTrigger();

            pauseGame(); 

            Swal.fire({
                title: evt.title,
                html: evt.message,
                width: "70%",
                height: "100%",
                imageUrl: "./img/events/"+e+".webp",
                imageHeight: 250,
                allowOutsideClick: false,
            }).then(() => {
                playGame();
            });

            if(evt.hasOwnProperty("modifier")){
                const rawDuration = modifiersData[evt.modifier].duration;
                game.modifiers[evt.modifier] = typeof rawDuration === "function" ? rawDuration() : rawDuration;
            }

            break; //Only one event per day
        }
    }
}

function runEvents(){
    for(const e in game.activeEvents){
        const evt = game.activeEvents[e];

        evt.update();
    }
}

function updateModifiers(){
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

    modifiersUI();
}