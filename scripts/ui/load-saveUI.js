import { numberF } from "../funcs.js";
import { readHighScore } from "../serialize.js";

const DIFFICULTY_LABELS = {
    easy: "Fácil",
    normal: "Normal",
    hard: "Difícil",
};

export function formatHighScoreText(record){
    if(!record || !(record.score > 0)){
        return "Recorde: nenhum ainda";
    }

    const parts = [`Recorde: ${numberF(record.score, "", 0)} pts`];
    const meta = [];
    if(record.difficulty && DIFFICULTY_LABELS[record.difficulty]){
        meta.push(DIFFICULTY_LABELS[record.difficulty]);
    }
    if(record.version){
        meta.push(`v${record.version}`);
    }

    if(meta.length > 0){
        parts.push(`(${meta.join(" • ")})`);
    }

    return parts.join(" ");
}

export function renderHighScoreUI(){
    const el = document.getElementById("highscore-display");
    if(!el) return;

    const record = readHighScore();
    el.textContent = formatHighScoreText(record);
}

export function savedGamesHTML(){
    const loadBtn = document.getElementById("load-village");
    const savedWrapper = document.getElementById("saved-villages");
    const select = document.getElementById("village-to-load");

    let villages = null;
    try{
        const raw = localStorage.getItem("mv-saved-villages");
        if(raw && raw !== "null"){
            villages = JSON.parse(raw);
        }
    }catch{
        villages = null;
    }

    if(!Array.isArray(villages) || villages.length === 0){
        if(loadBtn) loadBtn.classList.add("hidden");
        if(savedWrapper) savedWrapper.style.display = "none";
        if(select) select.replaceChildren();
        return;
    }

    if(loadBtn) loadBtn.classList.remove("hidden");
    if(savedWrapper) savedWrapper.style.display = "";

    if(!select) return;
    select.replaceChildren();

    for(let i = 0; i < villages.length; i++){
        const entry = villages[i];
        if(!entry || typeof entry.villageName !== "string") continue;

        const option = document.createElement("option");
        option.value = entry.villageName;
        option.textContent = entry.villageName;
        select.appendChild(option);
    }

    if(select.options.length === 0){
        if(loadBtn) loadBtn.classList.add("hidden");
        if(savedWrapper) savedWrapper.style.display = "none";
    }
}
