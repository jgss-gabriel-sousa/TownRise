import { game } from "../data/gameData.js";
import { rand } from "./funcs.js";
import { simHooks } from "./simHooks.js";

export function newWeather(){
    game.weather = "sun";

    switch(game.season){
        case "spring":
            if(rand(0,100) < 40)
                game.weather = "rain";
            break;
            
        case "summer":
            if(rand(0,100) < 40)
                game.weather = "rain";
            break;

        case "autumn":
            if(rand(0,100) < 15)
                game.weather = "rain";
            break;

        case "winter":
            if(rand(0,100) < 25)
                game.weather = "snow";
            break;
    }

    simHooks.onWeatherChanged(game.weather);
}
