const res = await fetch("data/data.json");

const data = await res.json();

const $box = $("#heatmap");
for (const abbr of Object.keys(data.journals)) {
    $box.append(`<div>${abbr}</div>`);
}