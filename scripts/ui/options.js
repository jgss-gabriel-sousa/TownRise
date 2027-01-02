import { game } from "../../data/gameData.js";
import { getVolume, setVolume } from "../sound.js";
import { readHighScore, resetHighScore } from "../serialize.js";
import { isAutoSaveEnabled, setAutoSaveEnabled, exportCurrentGame } from "../load-save.js";
import { formatHighScoreText, renderHighScoreUI } from "./load-saveUI.js";
import { showCreditsUI } from "./creditsUI.js";
import { escapeHTML } from "../funcs.js";

export function gameOptionsUI(){
    const volumeValue = getVolume();
    const autoSaveChecked = isAutoSaveEnabled() ? "checked" : "";
    const highScore = readHighScore();
    const highScoreText = escapeHTML(formatHighScoreText(highScore));
    const resetDisabled = highScore.score > 0 ? "" : "disabled";
    const showExport = game.gameStarted && !game.gameOver;

    Swal.fire({
        title: "<strong>Opções do Jogo</strong>",
        html: `
        <div id="game-options">
            <div class="container options-section" id="volume">
                <label for="volume-slider">Volume</label>
                <input id="volume-slider" type="range" min="0" max="1" value="${volumeValue}" step="0.05">
            </div>
            <div class="container options-section options-row">
                <label class="options-checkbox">
                    <input id="autosave-toggle" type="checkbox" ${autoSaveChecked}>
                    <span>Auto-save a cada estação</span>
                </label>
            </div>
            <div class="container options-section">
                <p id="options-highscore-text">${highScoreText}</p>
                <button type="button" class="btn rmv-btn" id="reset-highscore-btn" ${resetDisabled}>Zerar Recorde</button>
            </div>
            <div class="options-actions">
                ${showExport ? '<button type="button" class="btn btn-active" id="export-current-save-btn">Exportar Save Atual (.json)</button>' : ""}
                <button type="button" class="btn btn-active" id="options-credits-btn">Créditos</button>
            </div>
        </div>
        `,
        showCloseButton: true,
        focusConfirm: false,
        confirmButtonText: "Ok",
        didOpen: (popup) => {
            const volumeEl = popup.querySelector("#volume-slider");
            if(volumeEl){
                volumeEl.addEventListener("input", () => {
                    setVolume(volumeEl.value);
                });
            }

            const autoSaveEl = popup.querySelector("#autosave-toggle");
            if(autoSaveEl){
                autoSaveEl.addEventListener("change", () => {
                    setAutoSaveEnabled(autoSaveEl.checked);
                });
            }

            const resetBtn = popup.querySelector("#reset-highscore-btn");
            if(resetBtn){
                resetBtn.addEventListener("click", async () => {
                    const confirm = await Swal.fire({
                        icon: "warning",
                        title: "Zerar recorde?",
                        text: "Essa ação remove seu recorde salvo manualmente.",
                        showCancelButton: true,
                        confirmButtonColor: "#d33",
                        confirmButtonText: "Zerar",
                        cancelButtonText: "Cancelar",
                    });

                    if(confirm.isConfirmed){
                        resetHighScore();
                        renderHighScoreUI();
                    }
                });
            }

            const exportBtn = popup.querySelector("#export-current-save-btn");
            if(exportBtn){
                exportBtn.addEventListener("click", () => {
                    exportCurrentGame();
                });
            }

            const creditsBtn = popup.querySelector("#options-credits-btn");
            if(creditsBtn){
                creditsBtn.addEventListener("click", () => {
                    showCreditsUI();
                });
            }
        },
    });
}

export async function selectGameDifficultyUI(){
    const inputOptions = new Promise((resolve) => {
        resolve({
            "easy": "Fácil",
            "normal": "Normal",
            "hard": "Difícil"
        })
    })
    
    const { value: difficulty } = await Swal.fire({
        title: "Dificuldade",
        input: "radio",
        allowOutsideClick: false,
        allowEscapeKey: false,
        inputOptions: inputOptions,
        inputValidator: (value) => {
            if(!value) return "Você precisa escolher uma dificuldade";
        }
    });
    
    if(difficulty == "easy")    game.gameDifficulty = "easy";
    if(difficulty == "normal")  game.gameDifficulty = "normal";
    if(difficulty == "hard")    game.gameDifficulty = "hard";
}
