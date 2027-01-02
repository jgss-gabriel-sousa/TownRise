import { checkGameOver } from "./game.js";
import { applyStartItems } from "./simulation.js";
import { game } from "../data/gameData.js";
import { deleteGame, loadGame, saveGame, exportSavedVillage, importSaveFile } from "./load-save.js";
import { setGameSpeed, pauseGame } from "./gameTime.js";

import { updateDataInfo, applySeasonMapUI, updateWeatherUI } from "./ui/ui.js";
import { selectGameDifficultyUI, gameOptionsUI } from "./ui/options.js";
import { showCreditsUI } from "./ui/creditsUI.js";
import { buildingsBootstrap, updateMapItemsScale } from "./ui/buildingsUI.js";
import { savedGamesHTML } from "./ui/load-saveUI.js";

import { jobs, rebalanceProfessions } from "./jobs.js";
import { buildBuilding, destroyBuilding } from "./buildings.js";

import { buildingsData } from "../data/buildingsData.js";
import { popsData } from "../data/popsData.js";
import { populationStart } from "./population.js";

//Cancel reload of the page
window.addEventListener("beforeunload", function (event) {
    if(!game.gameOver)
        event.returnValue = "\o/";
});

window.onclick = e => {
    const targetId = e.target && e.target.id ? e.target.id : "";

    //Buildings
    const buildingID = targetId.replace(/^add-/, "");
    if(buildingID && buildingsData.hasOwnProperty(buildingID)){
        buildBuilding(buildingID);
    }
    if(game.destroyBuildingCheck){
        document.body.classList.add('cursor-destroy');

        const mapItem = e.target && e.target.closest ? e.target.closest(".map-item") : null;
        if(mapItem && mapItem.dataset && mapItem.dataset.buildingId){
            destroyBuilding(mapItem.dataset.buildingId, 1);
        }
    }

    if(targetId == "load-village"){
        const selectEl = document.getElementById("village-to-load");
        if(selectEl && loadGame(selectEl.value)){
            document.getElementById("load-game").classList.add("hidden");
            startSequence("load-game");
        }
    } 
    if(targetId == "delete-village"){
        Swal.fire({
            title: "Deseja mesmo Deletar?",
            icon: "warning",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Deletar",
            cancelButtonText: "Voltar",
        }).then((result) => {
            if(result.isConfirmed){
                deleteGame(document.getElementById("village-to-load").value);
            }
        });
    }
    if(targetId == "export-village"){
        const selectEl = document.getElementById("village-to-load");
        if(selectEl && selectEl.value){
            exportSavedVillage(selectEl.value);
        }
    }
    if(targetId == "import-village"){
        const fileInput = document.getElementById("import-village-file");
        if(fileInput){
            fileInput.click();
        }
    } 
    if(targetId == "surrender"){
        Swal.fire({
            title: "Deseja mesmo Desistir?",
            icon: "warning",
            allowOutsideClick: false,
            allowEscapeKey: false,
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Desistir",
            cancelButtonText: "Voltar",
        }).then((result) => {
            if(result.isConfirmed){
                game.gameOver = true;
                game.gameSurrender = true;
                checkGameOver();
            }
        });
    }
    if(targetId == "start"){
        startSequence("new-game");
    } 
    if(targetId == "load"){
        savedGamesHTML();
        document.getElementById("start-game").classList.add("hidden");
        document.getElementById("load-game").classList.remove("hidden");
    } 
    if(targetId == "options" || targetId == "menu-options"){
        gameOptionsUI();
    }
    if(targetId == "credits"){
        showCreditsUI();
    } 
    if(targetId == "back-to-start"){
        document.getElementById("start-game").classList.remove("hidden");
        document.getElementById("load-game").classList.add("hidden");
    } 
    if(targetId == "restart"){
        document.location.reload(true);
    }
    if(targetId == "pause"){
        pauseGame();
    } 
    if(targetId == "1x"){
        setGameSpeed("1x");
    }
    if(targetId == "5x"){
        setGameSpeed("5x");
    }    
    if(targetId == "10x"){
        setGameSpeed("10x");
    }    
    if(targetId == "save-game"){
        saveGame();
    } 
}

const popsContainer = document.getElementById("pops");
if(popsContainer){
    popsContainer.addEventListener("input", (e) => {
        if(!e.target || !e.target.classList || !e.target.classList.contains("professions-slider")) return;

        const prof = e.target.id.replace(/-input$/, "");
        if(!popsData.hasOwnProperty(prof) || prof === "idle") return;

        const oldVal = Math.max(0, Math.floor(Number(game[prof]) || 0));
        const maxAllowed = Math.min((game.idle || 0) + oldVal, game[prof + "_jobs"] || 0);
        const rawVal = Math.floor(Number(e.target.value) || 0);
        const clampedVal = Math.max(0, Math.min(rawVal, maxAllowed));

        game[prof] = clampedVal;
        rebalanceProfessions();
        updateDataInfo();
    });
}

const importFileInput = document.getElementById("import-village-file");
if(importFileInput){
    importFileInput.addEventListener("change", async (e) => {
        const file = e.target && e.target.files ? e.target.files[0] : null;
        if(file){
            await importSaveFile(file);
        }
        importFileInput.value = "";
    });
}

async function startSequence(type){
    if(type == "new-game"){
        await selectGameDifficultyUI();
        applyStartItems();
    }

    jobs();
    rebalanceProfessions();
    buildingsBootstrap();
    populationStart();
    applySeasonMapUI();
    updateWeatherUI();
    updateDataInfo();
    updateMapItemsScale();

    game.gameStarted = true;
    game.gamePaused = true;

    document.getElementById("start-game").classList.add("hidden");
    document.getElementById("pause").classList.add("btn-active");
    document.getElementById("buildings-menu").classList.remove("hidden");
    document.getElementById("pause").classList.remove("hidden");
    document.getElementById("1x").classList.remove("hidden");
    document.getElementById("5x").classList.remove("hidden");
    document.getElementById("10x").classList.remove("hidden");
    document.getElementById("left-section").style.display = "flex";
    document.getElementById("info-section").style.display = "flex";
    document.getElementById("map").style.display = "flex";
}