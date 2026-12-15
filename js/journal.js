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

    return {j, papers, total};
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
    $(".jr-ccf").text(`CFF ${s.j.ccf}`);
    $(".jr-full").text(`${s.j.full}，${s.j.founded} 年創刊。`);
    $(".jr-summary").text(`${years.length} 年共 ${s.total.toLocaleString("en-US")} 篇，平均每年 ${avg} 篇。`);
}

$(".jr-tab").on("click", (e) => {
    render($(e.currentTarget).data("journal"));
});

render(codes[0]);