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