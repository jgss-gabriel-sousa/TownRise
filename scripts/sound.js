import { rand } from "./funcs.js";

const NUMBER_OF_SONGS = 7;
const VOLUME_SCALE = 0.25;
const DEFAULT_VOLUME = 0.5;
const VOLUME_KEY = "mv-volume";

export let audio = new Audio();

let lastSongID = -1;
let nextTrackTimer = null;
let unlockArmed = false;

export function getVolume(){
    try{
        const raw = localStorage.getItem(VOLUME_KEY);
        if(raw === null || raw.trim() === "") return DEFAULT_VOLUME;
        const parsed = Number(raw);
        if(!Number.isFinite(parsed)) return DEFAULT_VOLUME;
        return Math.min(1, Math.max(0, parsed));
    }catch{
        return DEFAULT_VOLUME;
    }
}

export function setVolume(value){
    const parsed = Number(value);
    const clamped = Number.isFinite(parsed)
        ? Math.min(1, Math.max(0, parsed))
        : DEFAULT_VOLUME;

    try{
        localStorage.setItem(VOLUME_KEY, String(clamped));
    }catch{
        // Ignore storage errors (e.g., private mode quota)
    }

    audio.volume = clamped * VOLUME_SCALE;
    return clamped;
}

function armUnlockListeners(){
    if(unlockArmed) return;
    unlockArmed = true;

    const unlock = () => {
        unlockArmed = false;
        window.removeEventListener("pointerdown", unlock);
        window.removeEventListener("keydown", unlock);
        window.removeEventListener("click", unlock);
        soundtrack();
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    window.addEventListener("click", unlock, { once: true });
}

export function soundStart(){
    const current = getVolume();
    try{
        if(localStorage.getItem(VOLUME_KEY) === null){
            localStorage.setItem(VOLUME_KEY, String(current));
        }
    }catch{
        // Ignore storage errors
    }

    audio.volume = current * VOLUME_SCALE;
    armUnlockListeners();
}

function pickNextSongID(){
    if(NUMBER_OF_SONGS <= 1) return 0;

    let id = rand(0, NUMBER_OF_SONGS);
    if(id === lastSongID){
        id = (id + 1) % NUMBER_OF_SONGS;
    }
    lastSongID = id;
    return id;
}

function soundtrack(){
    if(!audio.paused) return;

    if(nextTrackTimer !== null){
        clearTimeout(nextTrackTimer);
        nextTrackTimer = null;
    }

    const newSongID = pickNextSongID();
    audio = new Audio("./songs/" + newSongID + ".mp3");
    audio.volume = getVolume() * VOLUME_SCALE;

    audio.addEventListener("ended", () => {
        nextTrackTimer = window.setTimeout(soundtrack, rand(500, 4000));
    }, { once: true });

    const playPromise = audio.play();
    if(playPromise && typeof playPromise.catch === "function"){
        playPromise.catch(() => {
            armUnlockListeners();
        });
    }
}

