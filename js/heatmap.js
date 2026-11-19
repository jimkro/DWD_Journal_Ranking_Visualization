const res = await fetch("data/data.json");
const data = await res.json();
const $box = $("#heatmap");
const years = [];
for (let y = 2005; y <= 2025; y++) {
    years.push(y);
}

function countryColor(code) {
    return `var(--country-${code.toLowerCase()}, var(--country-other))`;
}

function cellBackgroud(top1) {
    if (top1.length === 1) return countryColor(top1[0].c);

    const step = 100 / top1.length;
    const parts = top1.map((item, i) => 
        `${countryColor(item.c)} ${i * step}% ${(i + 1) * step}%`
    );
    return `linear-gradient(to right, ${parts.join(", ")})`;
}

$box.append(`<div></div>`);
for (const y of years) {
    $box.append(`<div class="hm-year">${String(y).slice(2)}</div>`);
}

for (const [abbr, journal] of Object.entries(data.journals)) {
    $box.append(`<div class="hm-label">${abbr}</div>`);

    for (const y of years) {
        const top1 = journal.years[y].top1;
        $box.append(`
            <div class="hm-cell" style="background: ${cellBackgroud(top1)}">
            </div>
        `);
    }
}

const wins = {};
for (const journal of Object.values(data.journals)) {
    for (const y of years) {
        for (const item of journal.years[y].top1) {
            wins[item.c] = (wins[item.c] ?? 0) + 1;
        }
    }
}

const ranking = Object.entries(wins).sort((a, b) => b[1] - a[1]);

const $legend = $('#heatmap-legend');
for (const [code, count] of ranking) {
    $legend.append(`
        <div class="hm-legend-item">
            <span class="hm-swatch" style="background: ${countryColor(code)}"></span>
            ${data.countries[code].zh} ${count}
        </div>
    `);
}