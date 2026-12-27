import { game } from "../data/gameData.js";
import { popsData } from "../data/popsData.js";
import { savedGamesHTML } from "./ui/load-saveUI.js";
import { applySeasonMapUI, updateWeatherUI } from "./ui/ui.js";
import { SCHEMA_VERSION, serializeState, deserializeState } from "./serialize.js";

export { SCHEMA_VERSION, serializeState, deserializeState };

const STORAGE_KEY = "mv-saved-villages";

function readSavedVillages(){
    try{
        const raw = localStorage.getItem(STORAGE_KEY);
        if(!raw || raw === "null") return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    }catch{
        return [];
    }
}

export async function saveGame(){
    if(!game.villageName || !game.villageName.trim()){
        const result = await Swal.fire({
            title: "Dê um nome para a vila",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showCancelButton: true,
            input: "text",
            inputValidator: (value) => {
                if(!value || !value.trim()) return "Digite um nome!";
            }
        });

        if(!result.isConfirmed || !result.value || !result.value.trim()){
            return;
        }

        game.villageName = result.value.trim();
    }

    const existing = readSavedVillages();
    const villagesBackup = JSON.parse(JSON.stringify(existing));
    const villages = JSON.parse(JSON.stringify(existing));

    for(let i = 0; i < villages.length; i++){
        if(villages[i] && villages[i].villageName === game.villageName){
            villages.splice(i--, 1);
        }
    }

    villages.push(serializeState(game));

    try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(villages));
        savedGamesHTML();

        Swal.fire({
            icon: "success",
            title: "Salvo com sucesso!",
            showConfirmButton: false,
            timer: 1000
        });
    }catch{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(villagesBackup));

        Swal.fire({
            icon: "error",
            title: "Oops...",
            text: "Erro ao salvar"
        });
    }
}

export function loadGame(name){
    const villages = readSavedVillages();
    const found = villages.find((entry) => entry && entry.villageName === name);

    if(!found) return false;
    if(!deserializeState(found)) return false;

    for(const mapId of ["map-city", "map-farms", "map-manufactories"]){
        const mapContainer = document.getElementById(mapId);
        if(mapContainer) mapContainer.replaceChildren();
    }

    applySeasonMapUI();
    updateWeatherUI();

    for(const j in popsData){
        if(j == "idle") continue;
        const input = document.getElementById(j + "-input");
        if(input){
            const maxVal = Math.min(game.idle + game[j], game[j + "_jobs"]);
            input.disabled = game[j + "_jobs"] === 0;
            input.min = 0;
            input.max = maxVal;
            input.value = game[j];
        }
    }

    savedGamesHTML();
    return true;
}

export function deleteGame(name){
    const villages = readSavedVillages();
    const newVillages = villages.filter((entry) => entry && entry.villageName !== name);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newVillages));
    savedGamesHTML();
}
