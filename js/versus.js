const res = await fetch("data/data.json")
const data = await res.json();

const years = [];
for (let y = 2005; y <= 2025; y++) years.push(y);

const codes = Object.keys(data.countries);

let left = "US";
let right = "DE";

// perYear[國家][i] = 第 i 年進前三名的次數
const perYear = {};
// firsts[國家] = 拿第一的次數
const firsts = {};
// place[國家] = [第 1 名次數, 第 2 名次數, 第 3 名次數]
const place = {};
for (const c of codes) {
    perYear[c] = years.map(() => 0);
    firsts[c] = 0;
    place[c] = [0, 0, 0];
}

for (const j of Object.values(data.journals)) {
    years.forEach((y, i) => {
        ["top1", "top2", "top3"].forEach((key, k) => {
            for (const t of j.years[y][key]) {
                perYear[t.c][i]++;
                place[t.c][k]++;
                if (key === "top1") firsts[t.c]++;
            }
        });
    });
}

const total = {};
const last10 = {};
const last5 = {};
for (const c of codes) {
    total[c] = sum(perYear[c]);
    last10[c] = sum(perYear[c].slice(-10));
    last5[c] = sum(perYear[c].slice(-5));
}

const rankAll = rankOf(total);
const rank5 = rankOf(last5);

const METRICS = [
    {label: "歷年進前三名", value: (c) => total[c]},
    {label: "其中拿第一", value: (c) => firsts[c]},
    {label: "近 10 年進前三名", value: (c) => last10[c]},
    {label: "近 5 年進前三名", value: (c) => last5[c]},
    {label: "歷年排名", value: (c) => rankAll[c], rank: true},
    {label: "近 5 年排名", value: (c) => rank5[c], rank: true},
];

const CHOICES = ["US", "DE", "IL", "FR", "GB", "CA", "CN", "IT", "AU", "CH", "IN", "JP", "NL", "AT", "DK", "NO", "SE", "TW"];

const board = [...codes].sort((a, b) =>
    total[b] - total[a] ||
    place[b][0] - place[a][0] ||
    place[b][1] - place[a][1] ||
    a.localeCompare(b)
);

let openSide = null;

$(".rk-table tbody").html(board.map((c) => `
    <tr data-code="${c}">
        <td class="col-rank">${rankAll[c]}</td>
        <td class="col-name">${data.countries[c].zh}</td>
        <td>${place[c][0]}</td>
        <td>${place[c][1]}</td>
        <td>${place[c][2]}</td>
        <td class="col-total">${total[c]}</td>
        <td>${rank5[c]}</td>
    </tr>
`).join(""));

$("#vs-rows").html(METRICS.map((m) => `
    <div class="vs-row">
        <span class="vs-val vs-val-l"></span>
        <div class="vs-track vs-track-l"><span class="vs-bar"></span></div>
        <span class="vs-label">${m.label}</span>
        <div class="vs-track vs-track-r"><span class="vs-bar"></span></div>
        <span class="vs-val vs-val-r"></span>
    </div>
`).join(""));

function sum(arr) {
    return arr.reduce((s, v) => s + v, 0);
}

function rankOf(score) {
    const rank = {};
    for (const c of codes) {
        rank[c] = 1 + codes.filter((o) => score[o] > score[c]).length;
    }
    return rank;
}

function format(m, v) {
    return m.rank ? `第 ${v}` : v;
}

function countryColor(code, side) {
    return `var(--country-${code.toLowerCase()}, var(--side-${side}))`;
}

function lx(i) {
    return 24 + i * 53.7;
}

function ly(v) {
    return 784 - v * (200 / 6);
}

function drawLine(code, side) {
    const pts = perYear[code].map((v, i) => `${lx(i)},${ly(v)}`).join(" ");
    let svg = `<g class="${side}">`;
    svg += `<polyline points="${pts}" />`;
    perYear[code].forEach((v, i) => {
        svg += `<circle cx="${lx(i)}" cy="${ly(v)}" r="3" />`;
    });
    return svg + "</g>";
}

function renderSide($side, code, side) {
    $side.attr("style", `--c: ${countryColor(code, side)}`);
    $side.find(".vs-name").text(data.countries[code].zh);
    $side.find(".vs-en").text(data.countries[code].en);
}

function renderRows() {
    METRICS.forEach((m, i) => {
        const $row = $(".vs-row").eq(i);
        const a = m.value(left);
        const b = m.value(right);

        $row.find(".vs-val-l").text(format(m, a));
        $row.find(".vs-val-r").text(format(m, b));

        // 左邊長條圖比例、右邊長條圖比例、左邊有沒有贏、右邊有沒有贏
        let wa, wb, winA, winB;
        if (m.rank) {
            wa = 1;
            wb = 1;
            winA = a <= b;
            winB = b <= a;
        } else {
            const max = Math.max(a, b);
            wa = max > 0 ? a / max : 0;
            wb = max > 0 ? b / max : 0;
            winA = a >= b;
            winB = b >= a;
        }

        $row.find(".vs-track-l .vs-bar").css("width", `${wa * 100}%`).toggleClass("is-win", winA);
        $row.find(".vs-track-r .vs-bar").css("width", `${wb * 100}%`).toggleClass("is-win", winB);
    });
}

function renderChart() {
    let svg = "";

    svg += `<line class="grid" x1="24" y1="${ly(6)}" x2="1098" y2="${ly(6)}" />`;
    svg += `<line class="grid" x1="24" y1="${ly(3)}" x2="1098" y2="${ly(3)}" />`;
    svg += `<line class="base" x1="24" y1="${ly(0)}" x2="1102" y2="${ly(0)}" />`;

    for (const v of [0, 3, 6]) {
        svg += `<text x="0" y="${ly(v)}">${v}</text>`;
    }
    for (let i = 0; i < years.length; i += 5) {
        svg += `<text class="tick-x" x="${lx(i)}" y="798">${years[i]}</text>`;
    }

    svg += drawLine(right, "is-right");
    svg += drawLine(left, "is-left");
    $(".vs-lines").html(svg);

    $(".vs-legend-l").text(`── ${data.countries[left].zh}`);
    $(".vs-legend-r").text(`── ${data.countries[right].zh}`);
}

function renderBoard() {
    $(".rk-table tbody tr").each((i, el) => {
        const c = $(el).data("code");
        const hl = c === left || c === right;
        const side = c === left ? "left" : "right";
        $(el).toggleClass("is-hl", hl);
        $(el).css("--c", hl ? countryColor(c, side) : "");
    });
}

function render() {
    $("#vs-rows, .vs-chart").attr("style", `--cl: ${countryColor(left, "left")}; --cr: ${countryColor(right, "right")};`);

    renderSide($(".vs-left"), left, "left");
    renderSide($(".vs-right"), right, "right");
    renderRows();
    renderChart();
    renderBoard();

    $(document).trigger("vs:change", [left, right]);
}

function openMenu(side) {
    openSide = side;
    const current = side === "left" ? left : right;
    const other = side === "left" ? right : left;

    // 對面已經選的國家不能選 (不能自己比自己)
    const options = CHOICES.filter((c) => c !== other);

    $(".vs-menu-options").html(options.map((c) => `
        <button class="vs-option ${c === current ? "is-current" : ""}" type="button"
                data-code="${c}" style="--c: ${countryColor(c, side)}">
            <span class="vs-option-name">${data.countries[c].zh}</span>
            <span class="vs-option-note">${c === current ? "✓" : `${total[c]} 次`}</span>
        </button>
    `).join(""));

    // 選單貼在哪一邊, 那一邊的箭頭翻過來
    $(".vs-menu").removeClass("is-left is-right").addClass(`is-${side} is-open`);

    // 捲到目前選的那一國, 讓它出現在選單中間
    const box = $(".vs-menu-options")[0];
    const cur = $(box).find(".is-current")[0];
    box.scrollTop = cur.offsetTop - box.offsetTop - (box.clientHeight - cur.offsetHeight) / 2;
}

function closeMenu() {
    openSide = null;
    $(".vs-menu").removeClass("is-open");
    $(".vs-side").removeClass("is-open");
}

// 點國名 : 打開這一邊的選單 ; 已經打開就關掉
$(".vs-side").on("click", (e) => {
    e.stopPropagation();    // 不要讓這次點擊傳到 document, 不然會馬上被關掉
    const side = $(e.currentTarget).data("side");
    if (openSide === side) closeMenu();
    else openMenu(side);
});

// 點選項 : 換國家, 關選單, 重畫
$(".vs-menu").on("click", ".vs-option", (e) => {
    e.stopPropagation();
    const code = $(e.currentTarget).data("code");
    if (openSide === "left") left = code;
    else right = code;
    closeMenu();
    render();
});

// 點便利貼的其他地方 (標題、空白) 不要關掉
$(".vs-menu").on("click", (e) => e.stopPropagation());

// 點畫面其他地方 : 關掉選單
$(document).on("click", closeMenu);

render();