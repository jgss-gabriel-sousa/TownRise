import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    accentsTidy,
    numberF,
    resourceBalanceNumberFormat,
    numberBalanceFormatted,
    escapeHTML,
    average,
} from "../scripts/funcs.js";

describe("Utilitários em scripts/funcs.js", () => {
    it("accentsTidy remove acentos sem lançar ReferenceError em ES Module", () => {
        assert.equal(accentsTidy("Produção Agrícola & Pão"), "producao agricola & pao");
        assert.equal(accentsTidy("Vinícola São José"), "vinicola sao jose");
    });

    it("numberF com format balance trata sub-1, 1..9, 10..99, >=100, negativos e inválidos", () => {
        assert.equal(numberF(0.456, "balance", -1), "+0.46");
        assert.equal(numberF(-0.456, "balance", -1), "-0.46");
        assert.equal(numberF(4.26, "balance", -1), "+4.3");
        assert.equal(numberF(42.4, "balance", -1), "+42");
        assert.equal(numberF(1250.2, "balance", -1), "+1.250");
        assert.equal(numberF(-1250.2, "balance", -1), "-1.250");
        assert.equal(numberF(0, "balance", -1), "0.00");
        assert.equal(numberF(Number.NaN, "balance", 0), "0");
    });

    it("resourceBalanceNumberFormat e numberBalanceFormatted respeitam ordem e sinal", () => {
        assert.equal(resourceBalanceNumberFormat(0.25), "+0.25");
        assert.equal(resourceBalanceNumberFormat(-0.25), "-0.25");
        assert.equal(resourceBalanceNumberFormat(3.14), "+3.1");
        assert.equal(resourceBalanceNumberFormat(1500), "+1.500");

        assert.equal(numberBalanceFormatted(2.34), "+2.3");
        assert.equal(numberBalanceFormatted(-2.34), "-2.3");
        assert.equal(numberBalanceFormatted(1200), "+1.200");
    });

    it("escapeHTML escapa payloads XSS", () => {
        assert.equal(
            escapeHTML('<img src=x onerror="alert(1)">\''),
            "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&#39;"
        );
    });

    it("average calcula média e retorna 0 para array vazio", () => {
        assert.equal(average([]), 0);
        assert.equal(average([2, 4, 6]), 4);
    });
});
