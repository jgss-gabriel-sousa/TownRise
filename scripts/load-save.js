import { game } from "../data/gameData.js";
import { popsData } from "../data/popsData.js";
import { savedGamesHTML } from "./ui/load-saveUI.js";
import { applySeasonMapUI, updateWeatherUI } from "./ui/ui.js";
import {
    SCHEMA_VERSION,
    AUTOSAVE_KEY,
    serializeState,
    deserializeState,
    parseAndValidateSaveJSON,
} from "./serialize.js";

export { SCHEMA_VERSION, serializeState, deserializeState };

const STORAGE_KEY = "mv-saved-villages";
let autoSaveIndicatorTimer = null;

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

function upsertSavedVillage(snapshot){
    const existing = readSavedVillages();
    const villagesBackup = JSON.parse(JSON.stringify(existing));
    const villages = JSON.parse(JSON.stringify(existing));

    for(let i = 0; i < villages.length; i++){
        if(villages[i] && villages[i].villageName === snapshot.villageName){
            villages.splice(i--, 1);
        }
    }

    villages.push(snapshot);

    try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(villages));
        return true;
    }catch{
        try{
            localStorage.setItem(STORAGE_KEY, JSON.stringify(villagesBackup));
        }catch{
            // Ignore rollback error
        }
        return false;
    }
}

function flashAutoSaveIndicator(){
    if(typeof document === "undefined") return;
    const el = document.getElementById("autosave-indicator");
    if(!el) return;

    el.classList.remove("hidden");
    if(autoSaveIndicatorTimer !== null){
        clearTimeout(autoSaveIndicatorTimer);
    }
    autoSaveIndicatorTimer = window.setTimeout(() => {
        el.classList.add("hidden");
        autoSaveIndicatorTimer = null;
    }, 2000);
}

export function isAutoSaveEnabled(storage = globalThis.localStorage){
    try{
        if(!storage || typeof storage.getItem !== "function") return false;
        return storage.getItem(AUTOSAVE_KEY) === "true";
    }catch{
        return false;
    }
}

export function setAutoSaveEnabled(enabled, storage = globalThis.localStorage){
    const value = Boolean(enabled);
    try{
        if(storage && typeof storage.setItem === "function"){
            storage.setItem(AUTOSAVE_KEY, value ? "true" : "false");
        }
    }catch{
        // Ignore storage errors
    }
    return value;
}

export function autoSaveGame(){
    if(!game.gameStarted || game.gameOver || !isAutoSaveEnabled()){
        return false;
    }

    const slotName = (game.villageName && game.villageName.trim())
        ? game.villageName.trim()
        : "Auto-save";

    const snapshot = serializeState(game);
    snapshot.villageName = slotName;

    const ok = upsertSavedVillage(snapshot);
    if(ok){
        savedGamesHTML();
        flashAutoSaveIndicator();
    }
    return ok;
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

    const ok = upsertSavedVillage(serializeState(game));

    if(ok){
        savedGamesHTML();

        Swal.fire({
            icon: "success",
            title: "Salvo com sucesso!",
            showConfirmButton: false,
            timer: 1000
        });
    }else{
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

export function exportSaveSnapshot(snapshot){
    if(!snapshot || typeof snapshot !== "object") return false;

    const baseName = (typeof snapshot.villageName === "string" && snapshot.villageName.trim())
        ? snapshot.villageName.trim()
        : "townrise-save";
    const safeFileName = (baseName.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "townrise-save") + ".json";

    const json = JSON.stringify(snapshot, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = safeFileName;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
}

export function exportSavedVillage(name){
    const villages = readSavedVillages();
    const found = villages.find((entry) => entry && entry.villageName === name);
    if(!found) return false;
    return exportSaveSnapshot(found);
}

export function exportCurrentGame(){
    const snapshot = serializeState(game);
    return exportSaveSnapshot(snapshot);
}

function getUniqueImportedName(baseName, existingNames){
    let candidate = `${baseName} (importado)`;
    let counter = 2;
    while(existingNames.has(candidate)){
        candidate = `${baseName} (importado ${counter})`;
        counter++;
    }
    return candidate;
}

export async function importSaveFile(file){
    if(!file) return false;

    let rawText = "";
    try{
        rawText = await file.text();
    }catch{
        Swal.fire({
            icon: "error",
            title: "Erro ao ler arquivo",
            text: "Não foi possível ler o arquivo selecionado.",
        });
        return false;
    }

    const fileBase = (file.name || "Vila Importada").replace(/\.json$/i, "").trim();
    const result = parseAndValidateSaveJSON(rawText, fileBase || "Vila Importada");

    if(!result.ok){
        Swal.fire({
            icon: "error",
            title: "Arquivo inválido",
            text: result.error,
        });
        return false;
    }

    const snapshot = result.snapshot;
    const existing = readSavedVillages();
    const existingNames = new Set(
        existing.filter((entry) => entry && typeof entry.villageName === "string").map((entry) => entry.villageName)
    );

    if(existingNames.has(snapshot.villageName)){
        const decision = await Swal.fire({
            icon: "question",
            title: "Vila já existe",
            text: `Já existe uma vila chamada "${snapshot.villageName}". Deseja substituir ou manter ambas com outro nome?`,
            showCancelButton: true,
            showDenyButton: true,
            confirmButtonText: "Substituir",
            denyButtonText: "Renomear",
            cancelButtonText: "Cancelar",
            allowOutsideClick: false,
            allowEscapeKey: false,
        });

        if(decision.isDismissed){
            return false;
        }
        if(decision.isDenied){
            snapshot.villageName = getUniqueImportedName(snapshot.villageName, existingNames);
        }
    }

    if(!upsertSavedVillage(snapshot)){
        Swal.fire({
            icon: "error",
            title: "Oops...",
            text: "Não foi possível salvar a vila importada.",
        });
        return false;
    }

    savedGamesHTML();

    const selectEl = document.getElementById("village-to-load");
    if(selectEl){
        selectEl.value = snapshot.villageName;
    }

    Swal.fire({
        icon: "success",
        title: "Vila importada!",
        text: snapshot.villageName,
        showConfirmButton: false,
        timer: 1400,
    });

    return true;
}
