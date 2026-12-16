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
        extra: drawTally,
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

// --- 期刊歷史 ---
const AXIS_Y = 249; 

// 計算 X 軸的值
function xOf(year) {
    return 45 + (year - 1950) * 9;
}

// 繪製時間線
function drawTimeline() {
    // 繪製右邊圖示
    // Title
    let svg = `<text x="23" y="27" class="chart-title">六本期刊的創刊年</text>`;

    // 中間時間軸
    svg += `<line class="tl-axis" x1="${xOf(1950)}" y1="${AXIS_Y}" x2="${xOf(2010)}" y2="${AXIS_Y}" />`;
    
    // 標記年份
    for (const year of [1950, 1970, 1990, 2010]) {
        const x = xOf(year);
        svg += `<line class="tl-axis" x1="${x}" y1="${AXIS_Y - 4}" x2="${x}" y2="${AXIS_Y + 4}" />`;
        svg += `<text x="${x}" y="${AXIS_Y + 18}" class="tl-tick">${year}</text>`;
    }

    const journals = Object.entries(data.journals).sort((a, b) => a[1].founded - b[1].founded);
    
    // 標上期刊名及創刊年
    journals.forEach(([abbr, j], i) => {
        const x = xOf(j.founded);
        const up = i % 2 === 0;
        const end = up ? AXIS_Y - 89 : AXIS_Y + 89;

        svg += `<line x1="${x}" y1="${AXIS_Y}" x2="${x}" y2="${end}" />`;
        svg += `<circle cx="${x}" cy="${AXIS_Y}" r="5" />`;
        svg += `<text x="${x}" y="${up ? end - 27 : end + 16}" class="tl-name">${abbr}</text>`;
        svg += `<text x="${x}" y="${up ? end - 10 : end + 33}" class="tl-year">${j.founded}</text>`;
    });

    return svg;
}

// --- 美國持續領先 ---
const years = [];
for (let y = 2005; y <= 2025; y++) years.push(y);

// 計算每年美國第一名的期刊數
const usWins = years.map((y) =>
    // 篩選期刊 top1 資料並計算 US 第一名的期刊數
    // .filter 留下判斷為 true 的元素的 丟掉值為 false 的
    Object.values(data.journals).filter((j) =>
        // 期刊第一名的國家有沒有 US → 回傳 true / false
        // .some 需篩選的東西其中一個為 true 就回傳 true
        j.years[y].top1.some((t) => t.c === "US")
    ).length
);

// 正字計數：把美國拿第一的總次數寫成「正」字，一個正是 5 次
function drawTally() {
    const total = usWins.reduce((sum, v) => sum + v, 0);
    const marks = ["", "一", "丅", "下", "止"];
    const all = "正".repeat(Math.floor(total / 5)) + marks[total % 5];

    return `
        <div class="story-tally">
            <p class="tally-line">${all.slice(0, 10)}</p>
            <p class="tally-line">${all.slice(10)}</p>
            <p class="hand-tick tally-note">（一個「正」是 5 次）</p>
        </div>
    `;
}

// 計算陣列的平均值
function avg(arr) {
    return arr.reduce((sum, v) => sum + v, 0) / arr.length;
}

const avgFirst = avg(usWins.slice(0, 10));
const avgLast = avg(usWins.slice(10));

// 基線（0 本）的高度
const B_BOTTOM = 406;
// 每 1 本的高度：0 到 3 本相差 148
const B_UNIT = 148 / 3;
// 長條寬度
const B_BAR = 18;

// 計算長條圖中心 X 座標
function barX(i) {
    return 66 + i * 25.8;
}

// 計算 Y 座標
function yOf(v) {
    return B_BOTTOM - v * B_UNIT;
}

// 繪製柱狀圖
function drawBars() {
    // 長條圖上的斜線
    let svg = `
        <defs>
            <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="6" />
            </pattern>
        </defs>
        <text x="23" y="27" class="chart-title">美國每年拿第一的期刊數（本）</text>
    `;

    // Title
    svg += `<text x="53" y="67" class="avg-label">前十年平均 ${avgFirst.toFixed(1)}</text>`;
    svg += `<text x="472" y="67" class="avg-label">後十一年平均 ${avgLast.toFixed(1)}</text>`;

    // Y 軸刻度
    for (const v of [0, 3, 6]) {
        svg += `<text x="35" y="${yOf(v)}" class="bar-tick">${v}</text>`;
    }

    // 繪長條圖
    usWins.forEach((v, i) => {
        svg += `<rect x="${barX(i) - B_BAR / 2}" y="${yOf(v)}" width="${B_BAR}" height="${v * B_UNIT}" />`;
    });

    // base line
    svg += `<line class="bar-base" x1="51" y1="${B_BOTTOM}" x2="597" y2="${B_BOTTOM}" />`;

    // X 軸時間
    for (const i of [0, 10, 20]) {
        svg += `<text x="${barX(i)}" y="420" class="bar-tick">${years[i]}</text>`;
    }

    // 繪製前十年、後十一年平均線
    svg += `<line class="avg" x1="53" y1="${yOf(avgFirst)}" x2="311" y2="${yOf(avgFirst)}" />`;
    svg += `<line class="avg" x1="311" y1="${yOf(avgLast)}" x2="595" y2="${yOf(avgLast)}" />`;

    return svg;
}

// --- 被德國反殺 ---
// 計算某 code 國在 y 年進榜的次數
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

// 計算 code 國的近五年總進榜次數
function rolling(code) {
    return L_YEARS.map((y) => {
        // sum = 最近五年的進榜次數總和
        let sum = 0;
        for (let k = y - 4; k <= y; k++) sum += appearIn(code, k);
        return sum;
    });
}

const usLine = rolling("US");
const deLine = rolling("DE");

const L_BOTTOM = 406;

// 計算 X 軸的值
function lx(year) {
    return 53 + (year - 2009) * 30.125;
}

// 計算 Y 軸的值
function ly(v) {
    return L_BOTTOM - (v - 10) * 15;
}

// 折線圖的轉折點
function points(values) {
    return values.map((v, i) => `${lx(L_YEARS[i])},${ly(v)}`).join(" ");
}

// 繪製折線圖
function drawLine() {
    // Title
    let svg = `<text x="23" y="27" class="chart-title">最近五年的進榜次數</text>`;

    // Y 軸刻度
    for (const v of [10, 20, 30]) {
        svg += `<text x="39" y="${ly(v)}" class="bar-tick bar-ytick">${v}</text>`;
    }

    svg += `<line class="bar-base" x1="51" y1="${L_BOTTOM}" x2="539" y2="${L_BOTTOM}" />`;

    // X 軸刻度
    for (const y of [2009, 2017, 2025]) {
        svg += `<text x="${lx(y)}" y="420" class="bar-tick">${y}</text>`;
    }

    // 折線圖
    svg += `<polyline class="line-us" points="${points(usLine)}" />`;
    svg += `<polyline class="line-de" points="${points(deLine)}" />`;

    // 頁尾標籤
    const xEnd = lx(2025) + 8;
    svg += `<text x="${xEnd}" y="${ly(deLine.at(-1))}" class="end-label de">德國 ${deLine.at(-1)}</text>`;
    svg += `<text x="${xEnd}" y="${ly(usLine.at(-1))}" class="end-label us">美國 ${usLine.at(-1)}</text>`;

    // 紅筆圈圈
    const cx = (lx(2024) + 10), cy = ly(24);
    svg += `<ellipse cx="${cx}" cy="${cy}" rx="27" ry="20" transform="rotate(8 ${cx} ${cy})"/>`;
    svg += `<text x="${cx}" y="${cy + 42}" class="mark-label">2025 年反超</text>`;

    return svg;
}

// --- 繪製右邊圖框 ---
function frame() {
    return `
        <line x1="0" y1="8" x2="629" y2="4" />
        <line x1="3" y1="446" x2="630" y2="449" />
        <line x1="12" y1="-4" x2="10" y2="458" />
        <line x1="618.5" y1="-3" x2="618.5" y2="458" />
    `;
}

const charts = [drawTimeline, drawBars, drawLine];

// 繪製該章節所有資訊
function render(chapter) {
    const c = chapters[chapter];

    $("#story").removeClass("is-lit");

    // 左邊文字區
    $(".story-text").html(`
        <ol class="story-nav">
            ${chapters.map((ch, i) =>
                i === chapter ? `<li class="is-current">${ch.title}</li>` : `<li>${ch.title}</li>`).join("")}
        </ol>
        <h2 class="hand-l story-title">${c.title}</h2>
        <p class="body-text story-lead">${c.lead}</p>
        <p class="hand-m story-key">${c.key}</p>
        ${c.extra ? c.extra() : ""}
        <p class="body-small story-more">${c.more}</p>
    `);

    // 右邊圖示區
    $(".story-chart").html(`<svg viewBox="0 0 ${W} ${H}">${frame()}${charts[chapter]()}</svg>`);
        $(".story-hint").text(
        phone.matches
            ? (chapter === LAST ? "點一下回到第一段" : "點一下看下一段")
            : (chapter === LAST ? "按一下回到第一段或按 ↑ 鍵往前一段" : "按 ↓ 鍵或點一下看下一段")
    );
}

// 呈現該章節資訊
function show(chapter) {
    current = chapter;
    render(chapter);
    clearTimeout(timer);

    timer = setTimeout(() => {
        $("#story").addClass("is-lit");
    }, 100);
}

// 創好空間 並標記各章節編號
for (let i = 0; i < chapters.length; i++) {
    $(".story-steps").append(`<div class="story-step" data-chapter="${i}"></div>`);
}

// --- 捲動效果 ---
// 偵測後要做的事情 (呼叫 show 函式)
const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
        if (entry.isIntersecting) {
            show(Number(entry.target.dataset.chapter));
        }
    }
}, {rootMargin: "-50% 0px -50% 0px"});

// 監視事件是否發生
$(".story-step").each((i, el) => observer.observe(el));

// 滑動
function goTo(i) {
    $(".story-step")[i].scrollIntoView({block: "center"});
}

// 點擊事件
const phone = window.matchMedia("(max-width: 768px)");

$("#story").on("click", () => {
    const next = current === LAST ? 0 : current + 1;
    if (phone.matches) show(next);   // 手機：直接換成下一段
    else goTo(next);                 // 桌機：照舊捲到下一段
});

// 按鍵事件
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

// 手機沒有捲動偵測, 一開始就直接亮起第一段
if (phone.matches) show(0);
else render(0);