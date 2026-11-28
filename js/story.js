const res = await fetch("data/data.json");
const data = await res.json();

const chapters = [
    {
        title: "期刊歷史",
        lead: "六本期刊裡，",
        key: "最老的 JACM 創刊於 1954 年。",
        more: "最年輕的 TALG 到 2005 年才創刊。IC 的前身是 1957 年的 Information and Control，1987 年改成現在的名字。這裡統計的是 2005–2025 年，六本期刊一共 9,024 篇論文。",
    },
    {
        title: "美國持續領先",
        lead: "2005 到 2025 年共 126 個期刊年度，",
        key: "美國拿了 93 次第一。",
        more: "JACM 和 SICOMP 連續 21 年都是美國第一。不過美國每年拿第一的期刊數在變少：2005–2014 年平均 5.2 本，2015–2025 年平均 3.7 本。",
    },
    {
        title: "被德國反殺",
        lead: "只看最近五年的進榜次數，",
        key: "2025 年德國以 25 比 23 超過美國。",
        more: "德國在 2015 年超越以色列成為第二，2023、2024 年和美國並列 24 次，到 2025 年第一次單獨領先。",
    },
];

let timer = null;
let current = 0;
const LAST = chapters.length - 1;
const W = 630, H = 462;
const AXIS_Y = 200;
const X0 = 60, X1 = 540;

function xOf(year) {
    return X0 + (year - 1950) / (2010 - 1950) * (X1 - X0);
}

function drawTimeline() {
    let svg = `<text x="20" y="30" class="chart-title">六本期刊的創刊年</text>`;

    svg += `<line x1="${X0 - 20}" y1="${AXIS_Y}" x2="${X1 + 20}" y2="${AXIS_Y}" />`;
    
    for (const year of [1950, 1970, 1990, 2010]) {
        const x = xOf(year);
        svg += `<line x1="${x}" y1="${AXIS_Y - 5}" x2="${x}" y2="${AXIS_Y + 5}" />`;
        svg += `<text x="${x}" y="${AXIS_Y + 24}" class="tl-tick">${year}</text>`;
    }

    const journals = Object.entries(data.journals).sort((a, b) => 
        a[1].founded - b[1].founded);
    
    journals.forEach(([abbr, j], i) => {
        const x = xOf(j.founded);
        const up = i % 2 === 0;
        const y = up ? AXIS_Y - 80 : AXIS_Y + 80;
        
        svg += `<line x1="${x}" y1="${AXIS_Y}" x2="${x}" y2="${y}" />`;
        svg += `<circle cx="${x}" cy="${AXIS_Y}" r="4" />`;
        svg += `<text x="${x}" y="${up ? y - 22 : y + 18}" class="tl-name">${abbr}</text>`;
        svg += `<text x="${x}" y="${up ? y - 8 : y + 32}" class="tl-year">${j.founded}</text>`;
    });
    
    return `<svg viewBox="0 0 ${W} ${H}">${svg}</svg>`;
}

// ==========================================================
const years = [];
for (let y = 2005; y <= 2025; y++) years.push(y);
const usWins = years.map((y) =>
    Object.values(data.journals).filter((j) =>
        j.years[y].top1.some((t) => t.c === "US")
    ).length
);

function avg(arr) {
    return arr.reduce((sum, v) => sum + v, 0) / arr.length;
}

const avgFirst = avg(usWins.slice(0, 10));
const avgLast = avg(usWins.slice(10));

const B_LEFT = 50, B_RIGHT = 580;
const B_TOP = 90, B_BOTTOM = 350;
const BAND = (B_RIGHT - B_LEFT) / years.length;

function yOf(v) {
    return B_BOTTOM - v / 6 * (B_BOTTOM - B_TOP);
}

function drawBars() {
    let svg = `<text x="20" y="30" class="chart-title">美國每年拿第一的期刊數（本）</text>`;

    for (const v of [0, 3, 6]) {
        svg += `<text x="${B_LEFT - 12}" y="${yOf(v) + 4}" class="bar-tick bar-ytick">${v}</text>`;
    }

    usWins.forEach((v, i) => {
        const x = B_LEFT + i * BAND + BAND * 0.15;
        svg += `<rect x="${x}" y="${yOf(v)}" width="${BAND * 0.7}" height="${B_BOTTOM - yOf(v)}" />`;
    });

    for (const i of [0, 10, 20]) {
        svg += `<text x="${B_LEFT + (i + 0.5) * BAND}" y="${B_BOTTOM + 20}" class="bar-tick">${years[i]}</text>`;
    }

    const mid = B_LEFT + 10 * BAND;
    svg += `<line class="avg" x1="${B_LEFT}" y1="${yOf(avgFirst)}" x2="${mid}" y2="${yOf(avgFirst)}" />`;
    svg += `<line class="avg" x1="${mid}" y1="${yOf(avgLast)}" x2="${B_RIGHT}" y2="${yOf(avgLast)}" />`;
    svg += `<text x="${B_LEFT}" y="62" class="avg-label">前十年平均 ${avgFirst.toFixed(1)}</text>`;
    svg += `<text x="${B_RIGHT}" y="62" class="avg-label end">後十一年平均 ${avgLast.toFixed(1)}</text>`;

    return `<svg viewBox="0 0 ${W} ${H}">${svg}</svg>`;
}

// ==========================================
function appearIn(code, y) {
    let count = 0;
    for (const j of Object.values(data.journals)) {
        for (const key of ["top1", "top2", "top3"]) {
            if (j.years[y][key].some((t) => t.c === code)) count++;
        }
    }
    return count;
}

const L_YEARS = years.slice(4);
function rolling(code) {
    return L_YEARS.map((y) => {
        let sum = 0;
        for (let k = y - 4; k <= y; k++) sum += appearIn(code, k);
        return sum;
    });
}

const usLine = rolling("US");
const deLine = rolling("DE");

const L_LEFT = 50, L_RIGHT = 500;
const L_TOP = 70, L_BOTTOM = 340;

function lx(year) {
    return L_LEFT + (year - 2009) / (2025 - 2009) * (L_RIGHT - L_LEFT);
}

function ly(v) {
    return L_BOTTOM - (v - 10) / (30 - 10) * (L_BOTTOM - L_TOP);
}

function points(values) {
    return values.map((v, i) => `${lx(L_YEARS[i])},${ly(v)}`).join(" ");
}

function drawLine() {
    let svg = `<text x="20" y="30" class="chart-title">最近五年的進榜次數</text>`;

    for (const v of [10, 20, 30]) {
        svg += `<text x="${L_LEFT - 12}" y="${ly(v) + 4}" class="bar-tick bar-ytick">${v}</text>`;
    }
    svg += `<line x1="${L_LEFT}" y1="${L_BOTTOM}" x2="${L_RIGHT}" y2="${L_BOTTOM}" />`;
    for (const y of [2009, 2017, 2025]) {
        svg += `<text x="${lx(y)}" y="${L_BOTTOM + 20}" class="bar-tick">${y}</text>`;
    }

    svg += `<polyline class="line-us" points="${points(usLine)}" />`;
    svg += `<polyline class="line-de" points="${points(deLine)}" />`;

    const xEnd = lx(2025);
    svg += `<text x="${xEnd + 10}" y="${ly(deLine.at(-1)) + 4}" class="end-label de">德國 ${deLine.at(-1)}</text>`;
    svg += `<text x="${xEnd + 10}" y="${ly(usLine.at(-1)) + 4}" class="end-label us">美國 ${usLine.at(-1)}</text>`;

    const cx = (lx(2024) + lx(2025)) / 2;
    svg += `<ellipse cx="${cx}" cy="${ly(24)}" rx="22" ry="14" />`;
    svg += `<text x="${cx}" y="${ly(24) + 40}" class="mark-label">2025 年反超</text>`;

    return `<svg viewBox="0 0 ${W} ${H}">${svg}</svg>`;
}

const charts = [drawTimeline, drawBars, drawLine];

function render(chapter) {
    const c = chapters[chapter];
    
    $("#story").removeClass("is-lit");

    $(".story-text").html(`
        <ol class="story-nav">
            ${chapters.map((ch, i) =>
                i === chapter ? `<li><span class="highlight">${ch.title}</span></li>` : `<li>${ch.title}</li>`
            ).join("")}
        </ol>
        <h2 class="hand-l story-title">${c.title}</h2>
        <p class="body-small story-lead">${c.lead}</p>
        <p class="hand-s story-key"><span class="highlight">${c.key}</span></p>
        <p class="body-small story-more">${c.more}</p>
    `);
    $(".story-chart").html(charts[chapter]());
    $(".story-hint").text(
        chapter === LAST ? "按一下回到第一段或按 ↑ 鍵往前一段" : "按 ↓ 鍵或點一下看下一段"
    );
}

function show(chapter) {
    current = chapter;
    render(chapter);
    clearTimeout(timer);
    timer = setTimeout(() => {
        $("#story").addClass("is-lit");
    }, 100);
}

for (let i = 0; i < chapters.length; i++) {
    $(".story-steps").append(`<div class="story-step" data-chapter="${i}"></div>`);
}

const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (entry.isIntersecting) {
            show(Number(entry.target.dataset.chapter));
        }
    }
}, {rootMargin: "-50% 0px -50% 0px"});

$(".story-step").each((i, el) => observer.observe(el));

function goTo(i) {
    $(".story-step")[i].scrollIntoView({block: "center"});
}

$("#story").on("click", () => {
    goTo(current === LAST ? 0 : current + 1);
});

$(document).on("keydown", (e) => {
    const top = $("#story")[0].getBoundingClientRect().top;
    const stickTop = parseFloat($("#story").css("top"));
    const stuck = Math.abs(top - stickTop) < 2;
    if (!stuck) return;

    if (e.key === "ArrowDown" && current < LAST) {
        e.preventDefault();
        goTo(current + 1);
    }
    if (e.key === "ArrowUp" && current > 0) {
        e.preventDefault();
        goTo(current - 1);
    }
});

render(0);