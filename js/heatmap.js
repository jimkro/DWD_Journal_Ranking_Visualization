// 讀取資料
const res = await fetch("data/data.json");
const data = await res.json();

// 熱圖容器、年份清單（2005～2025）
const $box = $("#heatmap");
const years = [];
for (let y = 2005; y <= 2025; y++) {
    years.push(y);
}

// 國家顏色
function countryColor(code) {
    return `var(--country-${code.toLowerCase()}, var(--country-other))`;
}

// 方塊背景
function cellBackground(top1) {
    if (top1.length === 1) return countryColor(top1[0].c);

    const step = 100 / top1.length;
    const parts = top1.map((item, i) => 
        `${countryColor(item.c)} ${i * step}% ${(i + 1) * step}%`
    );
    return `linear-gradient(to right, ${parts.join(", ")})`;
}

// 橫向年份文字
$box.append(`<div></div>`);
for (const y of years) {
    $box.append(`<div class="hm-year">${String(y).slice(2)}</div>`);
}

// 每本期刊一列：期刊名稱 + 每年方塊
for (const [abbr, journal] of Object.entries(data.journals)) {
    $box.append(`<div class="hm-label">${abbr}</div>`);

    for (const y of years) {
        const top1 = journal.years[y].top1;
        $box.append(`
            <div class="hm-cell" style="background: ${cellBackground(top1)}">
            </div>
        `);
    }
}

// 統計各國奪冠次數（並列時各算一次）
const wins = {};
for (const journal of Object.values(data.journals)) {
    for (const y of years) {
        for (const item of journal.years[y].top1) {
            wins[item.c] = (wins[item.c] ?? 0) + 1;
        }
    }
}

// 依奪冠次數由多到少排序
const ranking = Object.entries(wins).sort((a, b) => b[1] - a[1]);

// 圖例
const $legend = $('#heatmap-legend');
for (const [code, count] of ranking) {
    $legend.append(`
        <div class="hm-legend-item">
            <span class="hm-swatch" style="background: ${countryColor(code)}"></span>
            ${data.countries[code].zh} ${count}
        </div>
    `);
}