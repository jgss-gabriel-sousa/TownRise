export function rand(min, max){
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min)) + min;
}

export function shuffleArr(array){
    if(!Array.isArray(array)) return array;
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

export function escapeHTML(value){
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function numberFormatted(number){
    if(number < 1000){
        number = number.toString().replace(".", ",");
        return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    else{
        if (number >= 1_000_000_000) {
            return format(number, 1_000_000_000, "B");
        }
        if (number >= 1_000_000) {
            return format(number, 1_000_000, "M");
        }
        if (number >= 1_000) {
            return format(number, 1_000, "K");
        }

        return number.toString().replace(".", ",");
    }

    function format(number, divisor, suffix) {
        let value = (number / divisor).toFixed(1);

        // remove ",0"
        if (value.endsWith(".0")) {
            value = value.slice(0, -2);
        }

        return value.replace(".", ",") + suffix;
    }
}

export function numberF(number,format,precision){
    if(number == undefined) return NaN
    if(format == "balance") return balance(number,precision);
    
    if(precision == 0)
        return numberFormatted(Math.round(number));
    else
        return number.toFixed(precision);
}

function balance(number, precision){
    const num = Number(number);
    if(!Number.isFinite(num)) return "0";

    const abs = Math.abs(num);
    let value;
    if(precision < 0){
        if(abs < 1)        value = num.toFixed(2);
        else if(abs < 10)  value = num.toFixed(1);
        else if(abs < 100) value = Math.round(num).toString();
        else               value = Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }
    else{
        value = abs >= 100
            ? Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
            : num.toFixed(precision);
    }

    if(num > 0) value = "+" + value;
    return value;
}

export function resourceBalanceNumberFormat(number){
    const num = Number(number);
    if(!Number.isFinite(num)) return "0";

    const abs = Math.abs(num);
    let value;
    if(abs < 1){
        value = num.toFixed(2);
    }
    else if(abs < 10){
        value = num.toFixed(1);
    }
    else{
        value = Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }

    if(num > 0) value = "+" + value;
    return value;
}

export function numberBalanceFormatted(number){
    const num = Number(number);
    if(!Number.isFinite(num)) return "0";

    const abs = Math.abs(num);
    let value;
    if(abs < 10){
        value = num.toFixed(1);
    }
    else{
        value = Math.round(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    }

    if(num > 0) value = "+" + value;
    return value;
}

export function translateSeason(season){
    if(season == "spring")  return "Primavera";
    if(season == "summer")  return "Verão";
    if(season == "autumn")  return "Outono";
    if(season == "winter")  return "Inverno";
}

export function average(array){
    let total = 0;

    array.forEach(e => {
        total += e;
    });

    if(array.length == 0) return 0;
    return total / array.length;
}

export function preloadImage(url){
    const img = new Image();
    img.src = url;
}

export function blankSpaceRmv(string){
    return string.replace(/\s/g, "_");
}

export function accentsTidy(string){
    let r = string.toLowerCase();
    const non_asciis = {'a': '[àáâãäå]', 'ae': 'æ', 'c': 'ç', 'e': '[èéêë]', 'i': '[ìíîï]', 'n': 'ñ', 'o': '[òóôõö]', 'oe': 'œ', 'u': '[ùúûűü]', 'y': '[ýÿ]'};
    
    for(const i in non_asciis){
        r = r.replace(new RegExp(non_asciis[i], 'g'), i);
    }

    return r;
}