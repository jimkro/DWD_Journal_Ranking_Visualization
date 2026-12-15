const res = await fetch("data/data.json");
const data = await res.json();

const years = [];
for (let y = 2005; y <= 2025; ++y) years.push(y);

// 期刊的代碼
const codes = Object.keys(data.journals);

const ZH = {
    TALG: "演算法",
    Algorithmica: "演算法期刊",
    IC: "資訊與計算",
    JCSS: "計算與系統",
    JACM: "ACM 學報",
    SICOMP: "SIAM 計算",
};

// 沒被選到時, 每張標籤歪的角度
const TILT = [-1, 1.2, -1.2, 1.1, 0.5, 0.7];

// 期刊顏色
function journalColor(code) {
    return `--c: var(--journal-${code.toLowerCase()});`;
}

// ========== 面積圖 ==========
// x : 2005 在 24, 每年往右 26.8
function ax(i) {
    return 24 + i * 26.8;
}

function drawArea(s) {
    const max = s.papers[s.peak];
    const top = Math.ceil(max / 50) * 50;
    const ay = (v) => 214 - v * (200 / top);

    // 拆線上的每個點 "x,y"
    const pts = s.papers.map((v, i) => `${ax(i)},${ay(v)}`).join(" ");

    // 面積 = 折線 + 右下角 + 左下角
    const area = `${pts} ${ax(20)},214 ${ax(0)},214`;

    let svg = "";
    // y 軸刻度 : 0, 一半, 最上面
    for (const v of [0, top / 2, top]) {
        svg += `<text x="0" y="${ay(v)}">${v}</text>`;
    }
    // x 軸年份 : 2005、2015、2025
    for (const i of [0, 10, 20]) {
        svg += `<text class="tick-x" x="${ax(i)}" y="228">${years[i]}</text>`;
    }
    svg += `<polygon class="jr-area-fill" points="${area}" />`;
    svg += `<polyline class="jr-area-line" points="${pts}" />`;
    svg += `<line class="jr-area-base" x1="22" y1="214" x2="562" y2="214" />`;

    // 最高點 : 紅圈 + 批註
    const px = ax(s.peak);
    const py = ay(max);
    svg += `<circle class="jr-peak" cx="${px}" cy="${py}" r="8" />`;
    svg += `<text class="jr-peak-label" x="${px}" y="${py - 23}">最多 ${max} 篇（${years[s.peak]}）</text>`;
    return svg;
}

// ========== 正字 ==========
// 有專屬色的國家才設定 --c, 其他國家用 CSS 的預設色
function countryColor(code) {
    const tracked = ["US", "DE", "IL", "FR", "GB", "CN", "IT", "TW"];
    return tracked.includes(code) ? `--c: var(--country-${code.toLowerCase()});` : "";
}

// 5 次一個 "正", 剩下的用 "一", "丅", "下", "止"
function tally(n) {
    return "正".repeat(Math.floor(n / 5)) + ["", "一", "丅", "下", "止"][n % 5];
}

// 前 5 名, 每一國一列 : 國名、正字、年數
function drawTally(s) {
    return s.ranked.slice(0, 5).map(([c, n]) => `
        <span class="jr-tally-name" style="${countryColor(c)}">${data.countries[c].zh}</span>
        <span class="jr-tally-mark" style="${countryColor(c)}">${tally(n)}</span>
        <span class="jr-tally-years">${n} 年</span>
    `).join("");
}

// 產生 6 張標籤
$(".jr-tabs").html(codes.map((code, i) => `
    <button class="jr-tab" type="button" data-journal="${code}"
            style="${journalColor(code)} --r: ${TILT[i]}deg;">
        <span class="jr-tab-name">${code}</span>
        <span class="jr-tab-zh">${ZH[code]}</span>
    </button>
`).join(""));

function stats(code) {
    const j = data.journals[code];

    const papers = years.map((y) => j.years[y].total);
    const total = papers.reduce((sum, v) => sum + v, 0);

    let peak = 0;
    papers.forEach((v, i) => {
        if (v > papers[peak]) peak = i;
    });

    // 每個國家進前三名的年數, 和那幾年的論文數加總 (年數一樣時比這個)
    const appear = {};
    const amount = {};
    let usFirst = 0;
    let tw = 0;
    for (const y of years) {
        const d = j.years[y];
        for (const key of ["top1", "top2", "top3"]) {
            for (const t of j.years[y][key]) {
                appear[t.c] = (appear[t.c] ?? 0) + 1;
                amount[t.c] = (amount[t.c] ?? 0) + t.n;
            }
        }
        if (d.top1.some((t) => t.c === "US")) usFirst++;
        tw += d.tw;
    }

    // 年數多的在前, 一樣多就比論文數
    const ranked = Object.entries(appear)
        .sort((a, b) => b[1] - a[1] || amount[b[0]] - amount[a[0]]);
    
    return {j, papers, total, peak, ranked, usFirst, tw};
}

const all = {};
for (const code of codes) all[code] = stats(code);

// 切換到某一本期刊
function render(code) {
    const s = all[code];

    $(".jr-tab").removeClass("is-current");
    $(`.jr-tab[data-journal="${code}"]`).addClass("is-current");

    // 內頁上半
    const avg = Math.round(s.total / years.length);
    $(".jr-name").text(code);
    $(".jr-ccf").text(`CCF ${s.j.ccf}`);
    $(".jr-full").text(`${s.j.full}，${s.j.founded} 年創刊。`);
    $(".jr-summary").text(`${years.length} 年共 ${s.total.toLocaleString("en-US")} 篇，平均每年 ${avg} 篇。`);
    $(".jr-chart").attr("style", journalColor(code));
    $(".jr-area").html(drawArea(s));
    $(".jr-tally-rows").html(drawTally(s));
}

$(".jr-tab").on("click", (e) => {
    render($(e.currentTarget).data("journal"));
});

render(codes[0]);

// ========== 期刊總榜 ==========
// 最常進前三名 : 可能好幾國一樣多
function topCountry(s) {
    const best = s.ranked[0][1];
    const names = s.ranked
        .filter(([c, n]) => n == best)
        .map(([c]) => data.countries[c].zh);
    return names.length === 1 ? `${names[0]} ${best} 年` : `${names.join("、")}各 ${best} 年`;
}

// 依總論文數由多到少排
const order = [...codes].sort((a, b) => all[b].total - all[a].total);
$(".jr-table tbody").html(order.map((code, rank) => {
    const s = all[code];
    const isA = s.j.ccf.startsWith("A");
    return `
        <tr>
            <td class="col-rank">${rank + 1}</td>
            <td class="col-name"><span class="jr-mark" style="${journalColor(code)}">${code}</span></td>
            <td>${s.j.founded}</td>
            <td class="${isA ? "is-a" : ""}">${s.j.ccf}</td>
            <td>${s.total.toLocaleString("en-US")}</td>
            <td class="col-us">${s.usFirst} 年</td>
            <td>${topCountry(s)}</td>
            <td class="col-tw">${s.tw}</td>
        </tr>
    `;
}).join(""));