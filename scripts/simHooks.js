const noop = () => {};

function createDefaultHooks(){
    return {
        onTick: noop,
        onBuildingBuilt: noop,
        onBuildingDestroyed: noop,
        onBuildingsUpdated: noop,
        onEventTriggered: noop,
        onModifiersUpdated: noop,
        onSeasonChanged: noop,
        onWeatherChanged: noop,
    };
}

export const simHooks = createDefaultHooks();

export function registerSimHooks(hooks = {}){
    const defaults = createDefaultHooks();
    for(const key of Object.keys(defaults)){
        if(typeof hooks[key] === "function"){
            simHooks[key] = hooks[key];
        }
    }
}

export function resetSimHooks(){
    const defaults = createDefaultHooks();
    for(const key of Object.keys(defaults)){
        simHooks[key] = defaults[key];
    }
}
