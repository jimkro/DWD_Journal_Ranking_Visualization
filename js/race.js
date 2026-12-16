const res = await fetch("data/data.json");
const data = await res.json();

const years = [];
for (let y = 2005; y <= 2025; ++y) years.push(y);

const totals = []; // totals[i] = 2005 加到第 i 年為止
const running = {}; // 國家 -> 進前三名的次數

// 把每一年的各國的得名數前綴算出來
for (const y of years) {
    for (const j of Object.values(data.journals)) {
        for (const key of ["top1", "top2", "top3"]) {
            for (const t of j.years[y][key]) {
                // 避免拿到空值 (第一次出現時物件裡沒有這個鍵, 當作 0)
                running[t.c] = (running[t.c] ?? 0) + 1;
            }
        }
    }
    // 把 running 複製一份到 totals
    totals.push({...running});
}

const final = totals.at(-1); // 2025 的累計

function top8(i) {
    return Object.entries(totals[i])
        .sort((a, b) =>
            b[1] - a[1] ||                  // <1> 次數多的在前面
            final[b[0]] - final[a[0]] ||    // <2> 2025 總數多的先
            a[0].localeCompare(b[0])        // <3> 國家代碼字典序
        )
        .slice(0, 8); // 切出前 8 個
}

// 時間尺 : 年份 -> x 座標 (2005 在 6.5, 每年往右 37.6)
function rx(year) {
    return 6.5 + (year-2005) * 37.6;
}

// 畫出第 i 年的時間尺
function drawRuler(i) {
    const x = rx(years[i]);

    let svg = `<line x1="0" y1="32" x2="764" y2="32" />`; // 基線
    svg += `<rect class="race-progress" x="0" y="30" width="${x}" height="4" />`; // 紅色進度

    // 每年一個刻度, 每 5 年標年份 (刻度比較長一點)
    for (const y of years) {
        const major = (y-2005) % 5 === 0;
        svg += `<line x1="${rx(y)}" y1="32" x2="${rx(y)}" y2="${major ? 44 : 38}" />`;
        if (major) svg += `<text x="${rx(y)}" y="54">${y}</text>`;
    }

    // 目前年份的小旗子
    svg += `<polygon class="race-flag" points="${x - 6},18 ${x + 6},23 ${x - 6},28" />`;
    return svg;
}

// 所有出現過得國家的國家代碼
const codes = Object.keys(final);
$(`#race-bars`).html(codes.map((code) => `
    <div class="race-row" data-code="${code}">
        <span class="race-name">${data.countries[code].zh}</span>
        <span class="race-bar"></span>
        <span class="race-value"></span>
    </div>
`).join(""));

// 畫出第 i 年的排行
function render(i) {
    $(".race-row").addClass("is-out").css("transform", "translateY(calc(320 * var(--u)))");

    top8(i).forEach(([code, count], rank) => {
        const $row = $(`.race-row[data-code="${code}"]`);
        $row.removeClass("is-out").css("transform", `translateY(calc(${rank * 40} * var(--u)))`);
        $row.find(".race-bar").css("width", `calc(${count} * var(--race-k) * var(--u))`);
        $row.find(".race-value").text(count); 
    });

    $(".race-year").text(years[i]);
    $(".race-ruler").html(drawRuler(i));
}

const LAST = years.length - 1; // 最後一年的索引
let current = 0;               // 顯示現在第幾年
let timer = null;              // 播放用的計時器

render(0);  // 一開始先停在 2005 年

let playing = false;           // 現在是不是正在播

// 換按鈕的字和圖示
function setButton(label) {
    $(".race-play").toggleClass("is-playing", playing);
    $(".race-play span").text(label);
}

// 往下一年 ; 到最後一年就停
function step() {
    current++;
    render(current);
    if (current === LAST) stop("再播一次");
}

// 開始播 (播完了就從頭, 暫停中就接著播)
function start() {
    if (current === LAST) {
        current = 0;
        render(current);
    }
    playing = true;
    timer = setInterval(step, 600);
    setButton("暫停");
}

// 停下來, 按鈕換成 label
function stop(label) {
    clearInterval(timer);
    playing = false;
    setButton(label);
}

function setHighlight(list) {
    $(".race-row").each((i, el) => {
        const code = $(el).data("code");
        const hl = list.includes(code);
        $(el).toggleClass("is-hl", hl);
        $(el).css("--c", hl ? `var(--country-${code.toLowerCase()})` : "");
    });
}

setHighlight(["US", "DE"]);

// 按鈕 : 播放中按就暫停, 沒在播按就開始
$(".race-play").on("click", () => {
    if (playing) stop("繼續");
    else start();
});

$(document).on("vs:change", (e, left, right) => {
    setHighlight([left, right]);
});