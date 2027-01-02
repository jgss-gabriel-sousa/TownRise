import { escapeHTML } from "../funcs.js";

let cachedCredits = null;

function sanitizeWebsiteUrl(rawUrl){
    if(typeof rawUrl !== "string") return null;
    const trimmed = rawUrl.trim();
    if(!trimmed) return null;

    const normalized = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;

    try{
        const parsed = new URL(normalized);
        if(parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
        return parsed.href;
    }catch{
        return null;
    }
}

async function fetchCredits(){
    if(Array.isArray(cachedCredits)) return cachedCredits;

    const response = await fetch("./data/credits.json");
    if(!response.ok){
        throw new Error(`HTTP ${response.status}`);
    }

    const entries = await response.json();
    if(!Array.isArray(entries)){
        throw new Error("Formato inválido em data/credits.json");
    }

    cachedCredits = entries;
    return entries;
}

function buildCreditsHTML(entries){
    const items = entries.map((entry) => {
        if(!entry || typeof entry !== "object") return "";
        const name = escapeHTML(entry.name || "Autor desconhecido");
        const contribution = escapeHTML(entry.contribution || "");
        const license = entry.license ? ` <em>(${escapeHTML(entry.license)})</em>` : "";

        let linkHTML = "";
        if(entry.website){
            const safeUrl = sanitizeWebsiteUrl(entry.website);
            if(safeUrl){
                linkHTML = ` — <a href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(entry.website)}</a>`;
            }
        }

        return `<li><strong>${name}</strong>: ${contribution}${license}${linkHTML}</li>`;
    }).filter(Boolean).join("");

    return `<ul class="credits-list">${items}</ul>`;
}

export async function showCreditsUI(){
    try{
        const entries = await fetchCredits();
        Swal.fire({
            title: "<strong>Créditos</strong>",
            html: buildCreditsHTML(entries),
            width: "36rem",
            showCloseButton: true,
            focusConfirm: false,
            confirmButtonText: "Fechar",
        });
    }catch{
        Swal.fire({
            icon: "error",
            title: "Créditos indisponíveis",
            text: "Não foi possível carregar os créditos no momento.",
            confirmButtonText: "Fechar",
        });
    }
}
