#!/usr/bin/env node
/**
 * Validador estático de integridade de dados, DOM, CSS e assets do TownRise.
 * Zero dependências externas. Compatível com Node.js 22+ (Windows/Linux/macOS).
 *
 * Uso:
 *   node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs
 *   node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs --report-only
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..", "..", "..", "..");

const REPORT_ONLY = process.argv.includes("--report-only");
const MAX_ICON_BYTES = 20 * 1024;

const ALLOWED_RESOURCE_TYPES = new Set([
    "special",
    "food",
    "raw food",
    "beverage",
    "raw material",
    "refined material",
    "end product",
    "luxury",
]);

const errors = [];
const warnings = [];

function addError(category, message) {
    errors.push({ category, message });
}

function addWarning(category, message) {
    warnings.push({ category, message });
}

function rel(filePath) {
    return path.relative(ROOT, filePath).replaceAll("\\", "/");
}

function existsRel(relativePath) {
    return fs.existsSync(path.join(ROOT, relativePath));
}

function readText(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function stripHtmlComments(html) {
    return html.replace(/<!--[\s\S]*?-->/g, "");
}

function stripCssComments(css) {
    return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

function isLocalRef(ref) {
    if (!ref) return false;
    const trimmed = ref.trim().replace(/^['"]|['"]$/g, "");
    if (!trimmed) return false;
    if (/^(https?:|data:|mailto:|javascript:|#)/i.test(trimmed)) return false;
    return true;
}

function cleanRef(ref) {
    return ref.trim().replace(/^['"]|['"]$/g, "").split("?")[0].split("#")[0];
}

function listFilesRecursive(dirAbs) {
    if (!fs.existsSync(dirAbs)) return [];
    const results = [];
    for (const entry of fs.readdirSync(dirAbs, { withFileTypes: true })) {
        const full = path.join(dirAbs, entry.name);
        if (entry.isDirectory()) {
            results.push(...listFilesRecursive(full));
        } else {
            results.push(full);
        }
    }
    return results;
}

async function importDataModule(relativePath) {
    const abs = path.join(ROOT, relativePath);
    return import(pathToFileURL(abs).href);
}

function extractBuildingMenuIds(buildingsUiSource) {
    const match = buildingsUiSource.match(/const\s+buildings\s*=\s*(\[[\s\S]*?\n\];)/);
    if (!match) {
        addWarning("buildingsUI", "Não foi possível localizar `const buildings = [...]` em scripts/ui/buildingsUI.js");
        return null;
    }
    const ids = new Set();
    const rowRegex = /\[\s*"[^"]+"\s*,\s*\[([^\]]+)\]\s*\]/g;
    let rowMatch;
    while ((rowMatch = rowRegex.exec(match[1])) !== null) {
        const itemRegex = /"([^"]+)"/g;
        let itemMatch;
        while ((itemMatch = itemRegex.exec(rowMatch[1])) !== null) {
            ids.add(itemMatch[1]);
        }
    }
    return ids;
}

async function auditDataCatalogs() {
    const [{ buildingsData }, { resources }, { popsData }, { eventsData }, { modifiersData }] =
        await Promise.all([
            importDataModule("data/buildingsData.js"),
            importDataModule("data/resourcesData.js"),
            importDataModule("data/popsData.js"),
            importDataModule("data/eventsData.js"),
            importDataModule("data/modifiersData.js"),
        ]);

    const menuIds = extractBuildingMenuIds(readText("scripts/ui/buildingsUI.js"));
    const demandedResources = new Map();
    const producedResources = new Set();

    // 1. buildingsData
    for (const [id, building] of Object.entries(buildingsData)) {
        const spritePath = `img/buildings/${id}.png`;
        if (!existsRel(spritePath)) {
            addError("buildingsData", `Edifício "${id}" sem sprite obrigatório: ${spritePath}`);
        }
        if (menuIds && !menuIds.has(id)) {
            addError("buildingsUI", `Edifício "${id}" não está listado no menu de scripts/ui/buildingsUI.js`);
        }

        for (const section of ["build", "maintenance", "winter_needs", "production"]) {
            const table = building[section];
            if (!table) continue;
            for (const resId of Object.keys(table)) {
                if (!Object.prototype.hasOwnProperty.call(resources, resId)) {
                    addError("buildingsData", `Edifício "${id}.${section}" referencia recurso inexistente: "${resId}"`);
                }
                if (section === "maintenance") {
                    if (!demandedResources.has(resId)) demandedResources.set(resId, []);
                    demandedResources.get(resId).push(id);
                }
                if (section === "production") {
                    producedResources.add(resId);
                }
            }
        }

        if (building.jobs) {
            for (const jobId of Object.keys(building.jobs)) {
                if (!Object.prototype.hasOwnProperty.call(popsData, jobId)) {
                    addError("buildingsData", `Edifício "${id}.jobs" referencia profissão inexistente: "${jobId}"`);
                }
            }
        }
    }

    if (menuIds) {
        for (const id of menuIds) {
            if (!Object.prototype.hasOwnProperty.call(buildingsData, id)) {
                addError("buildingsUI", `Menu lista edifício inexistente em buildingsData.js: "${id}"`);
            }
        }
    }

    // 2. resourcesData
    for (const [id, res] of Object.entries(resources)) {
        const iconPath = `img/icons/${id}.png`;
        if (!existsRel(iconPath)) {
            addError("resourcesData", `Recurso "${id}" sem ícone obrigatório: ${iconPath}`);
        }
        if (!ALLOWED_RESOURCE_TYPES.has(res.type)) {
            addError("resourcesData", `Recurso "${id}" possui type não reconhecido por resourcesUI(): "${res.type}"`);
        }
    }

    for (const [resId, consumers] of demandedResources.entries()) {
        if (Object.prototype.hasOwnProperty.call(resources, resId) && !producedResources.has(resId)) {
            addWarning(
                "economy",
                `Recurso "${resId}" exigido em maintenance (${consumers.join(", ")}) não possui nenhum produtor em buildingsData.js`
            );
        }
    }

    // 3. popsData
    for (const [id, pop] of Object.entries(popsData)) {
        const iconPath = `img/icons/${id}.png`;
        if (!existsRel(iconPath)) {
            addError("popsData", `Profissão "${id}" sem ícone obrigatório: ${iconPath}`);
        }
        if (pop.consumption) {
            for (const resId of Object.keys(pop.consumption)) {
                if (!Object.prototype.hasOwnProperty.call(resources, resId)) {
                    addError("popsData", `Profissão "${id}.consumption" referencia recurso inexistente em resourcesData.js: "${resId}"`);
                }
            }
        }
    }

    // 4. eventsData & modifiersData
    for (const [id, evt] of Object.entries(eventsData)) {
        if (evt.image === true) {
            const eventImg = `img/events/${id}.webp`;
            if (!existsRel(eventImg)) {
                addError("eventsData", `Evento "${id}" com image: true está sem arquivo: ${eventImg}`);
            }
        }
        if (evt.modifier) {
            if (!Object.prototype.hasOwnProperty.call(modifiersData, evt.modifier)) {
                addError("eventsData", `Evento "${id}" referencia modificador inexistente: "${evt.modifier}"`);
            }
        }
    }

    for (const id of Object.keys(modifiersData)) {
        const modIcon = `img/icons/modifiers/${id}.png`;
        if (!existsRel(modIcon)) {
            addError("modifiersData", `Modificador "${id}" sem ícone obrigatório: ${modIcon}`);
        }
    }
}

function auditHtml() {
    const rawHtml = readText("index.html");
    const html = stripHtmlComments(rawHtml);

    // IDs duplicados
    const idCounts = new Map();
    const idRegex = /\bid\s*=\s*["']([^"']+)["']/gi;
    let m;
    while ((m = idRegex.exec(html)) !== null) {
        const id = m[1];
        idCounts.set(id, (idCounts.get(id) || 0) + 1);
    }
    for (const [id, count] of idCounts.entries()) {
        if (count > 1) {
            addError("html", `ID duplicado em index.html (fora de comentários): id="${id}" (${count} ocorrências)`);
        }
    }

    // Referências locais src/href
    const attrRegex = /\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
    const stylesheets = [];
    while ((m = attrRegex.exec(html)) !== null) {
        const ref = m[1];
        if (!isLocalRef(ref)) continue;
        const cleaned = cleanRef(ref);
        const resolved = path.resolve(ROOT, cleaned);
        if (!fs.existsSync(resolved)) {
            addError("html", `Referência local ausente em index.html: "${cleaned}"`);
        } else if (cleaned.toLowerCase().endsWith(".css")) {
            stylesheets.push(resolved);
        }
    }
    return stylesheets;
}

function auditCss(entryStylesheets) {
    const visited = new Set();
    const queue = [...entryStylesheets];

    while (queue.length > 0) {
        const fileAbs = queue.shift();
        const normalized = path.resolve(fileAbs);
        if (visited.has(normalized) || !fs.existsSync(normalized)) continue;
        visited.add(normalized);

        const dir = path.dirname(normalized);
        const css = stripCssComments(fs.readFileSync(normalized, "utf8"));

        // Seguir @import locais
        const importRegex = /@import\s+(?:url\(\s*([^)]+?)\s*\)|["']([^"']+)["'])/gi;
        let m;
        while ((m = importRegex.exec(css)) !== null) {
            const raw = m[1] ?? m[2];
            if (!isLocalRef(raw)) continue;
            const cleaned = cleanRef(raw);
            const target = path.resolve(dir, cleaned);
            if (!fs.existsSync(target)) {
                addError("css", `@import ausente em ${rel(normalized)}: "${cleaned}"`);
            } else {
                queue.push(target);
            }
        }

        // Checar url(...) locais
        const urlRegex = /url\(\s*([^)]+?)\s*\)/gi;
        while ((m = urlRegex.exec(css)) !== null) {
            const raw = m[1];
            if (!isLocalRef(raw)) continue;
            const cleaned = cleanRef(raw);
            if (cleaned.toLowerCase().endsWith(".css")) continue;
            const target = path.resolve(dir, cleaned);
            if (!fs.existsSync(target)) {
                addError("css", `Asset ausente em ${rel(normalized)}: url("${cleaned}")`);
            }
        }
    }

    // CSS não importado / obsoleto
    if (existsRel("styles/deprecated.css") && !visited.has(path.resolve(ROOT, "styles/deprecated.css"))) {
        addWarning("hygiene", "styles/deprecated.css existe no repositório mas não é importado");
    }
}

function auditHygiene() {
    // Pastas unused/
    for (const unusedDir of ["img/buildings/unused", "img/icons/unused"]) {
        const files = listFilesRecursive(path.join(ROOT, unusedDir));
        if (files.length > 0) {
            addWarning("hygiene", `${unusedDir}/ contém ${files.length} arquivo(s) não utilizados em produção`);
        }
    }

    // Arquivos fonte .pdn
    const pdnFiles = listFilesRecursive(path.join(ROOT, "img")).filter((f) =>
        f.toLowerCase().endsWith(".pdn")
    );
    for (const f of pdnFiles) {
        addWarning("hygiene", `Arquivo fonte de editor de imagem versionado no deploy: ${rel(f)}`);
    }

    // Trilhas de batalha sem uso
    const battleSongs = listFilesRecursive(path.join(ROOT, "songs/battle"));
    if (battleSongs.length > 0) {
        const totalMB = (
            battleSongs.reduce((acc, f) => acc + fs.statSync(f).size, 0) /
            (1024 * 1024)
        ).toFixed(2);
        addWarning(
            "hygiene",
            `songs/battle/ contém ${battleSongs.length} arquivo(s) (${totalMB} MB) de sistema de combate inativo`
        );
    }

    // Ícones muito pesados em img/icons/
    const iconsDir = path.join(ROOT, "img/icons");
    if (fs.existsSync(iconsDir)) {
        for (const entry of fs.readdirSync(iconsDir, { withFileTypes: true })) {
            if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".png")) continue;
            const full = path.join(iconsDir, entry.name);
            const size = fs.statSync(full).size;
            if (size > MAX_ICON_BYTES) {
                addWarning(
                    "performance",
                    `Ícone pesado em ${rel(full)}: ${(size / 1024).toFixed(1)} KB (limite sugerido: ${MAX_ICON_BYTES / 1024} KB)`
                );
            }
        }
    }

    // Sourcemaps em scripts/libs/
    const libsDir = path.join(ROOT, "scripts/libs");
    if (fs.existsSync(libsDir)) {
        for (const entry of fs.readdirSync(libsDir, { withFileTypes: true })) {
            if (!entry.isFile()) continue;
            const full = path.join(libsDir, entry.name);
            if (entry.name.toLowerCase().endsWith(".map")) {
                addWarning("hygiene", `Sourcemap de biblioteca de terceiros versionado: ${rel(full)}`);
            } else if (entry.name.toLowerCase().endsWith(".js")) {
                const content = fs.readFileSync(full, "utf8");
                const mapMatch = content.match(/\/\/#\s*sourceMappingURL=([^\s]+)/);
                if (mapMatch) {
                    const mapRef = cleanRef(mapMatch[1]);
                    if (isLocalRef(mapRef) && !fs.existsSync(path.join(libsDir, mapRef))) {
                        addWarning("assets", `sourceMappingURL ausente referenciado por ${rel(full)}: ${mapRef}`);
                    }
                }
            }
        }
    }
}

async function main() {
    await auditDataCatalogs();
    const stylesheets = auditHtml();
    auditCss(stylesheets);
    auditHygiene();

    console.log("=== TownRise Integrity Audit ===");
    console.log(`Root: ${ROOT}\n`);

    console.log(`ERRORS (${errors.length}):`);
    if (errors.length === 0) {
        console.log("  (nenhum)");
    } else {
        for (const err of errors) {
            console.log(`  [ERROR] [${err.category}] ${err.message}`);
        }
    }

    console.log(`\nWARNINGS (${warnings.length}):`);
    if (warnings.length === 0) {
        console.log("  (nenhum)");
    } else {
        for (const warn of warnings) {
            console.log(`  [WARN]  [${warn.category}] ${warn.message}`);
        }
    }

    console.log(
        `\nSUMMARY: ${errors.length} erro(s), ${warnings.length} aviso(s).` +
            (REPORT_ONLY ? " (modo --report-only)" : "")
    );

    if (!REPORT_ONLY && errors.length > 0) {
        process.exitCode = 1;
    }
}

main().catch((err) => {
    console.error("Falha inesperada na auditoria:", err);
    process.exitCode = 2;
});
