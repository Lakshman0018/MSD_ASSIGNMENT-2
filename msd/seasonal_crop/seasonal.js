const $ = (sel, root = document) => root.querySelector(sel);

// Crop dataset with region, state, district targeting
const cropData = [
    { name: "Rice", season: "Kharif", regions: ["East", "North-East", "South"], states: ["Karnataka", "West Bengal", "Assam"], duration: 120,
      details: "Water-intensive cereal crop ideal for clayey soils and monsoon conditions.",
      yield: 25, varieties: ["Swarna", "IR64", "Basmati 370"], price: 2200, trend: "⬆" },

    { name: "Maize", season: "Kharif", regions: ["North", "West", "Central"], states: ["Punjab", "Madhya Pradesh", "Maharashtra"], duration: 90,
      details: "Versatile cereal crop suited to varied soils, needs moderate rainfall.",
      yield: 20, varieties: ["HQPM-1", "Ganga-5", "Vivek-9"], price: 1700, trend: "➡" },

    { name: "Soybean", season: "Kharif", regions: ["Central", "West"], states: ["Madhya Pradesh", "Maharashtra"], duration: 95,
      details: "Protein-rich oilseed crop, requires well-drained loamy soils.",
      yield: 12, varieties: ["JS-335", "MACS-58", "MAUS-162"], price: 4000, trend: "⬆" },

    { name: "Wheat", season: "Rabi", regions: ["North", "West", "Central"], states: ["Punjab", "Haryana", "Madhya Pradesh"], duration: 135,
      details: "Major winter cereal crop requiring cool weather.",
      yield: 22, varieties: ["HD-2967", "PBW-343", "WH-1105"], price: 2100, trend: "➡" },

    { name: "Mustard", season: "Rabi", regions: ["North", "East", "Central"], states: ["Rajasthan", "Bihar", "Uttar Pradesh"], duration: 110,
      details: "Oilseed crop tolerant to dry cold climates.",
      yield: 10, varieties: ["Pusa Bold", "Varuna", "Kranti"], price: 5200, trend: "⬇" },

    { name: "Gram (Chickpea)", season: "Rabi", regions: ["Central", "West", "North"], states: ["Madhya Pradesh", "Maharashtra", "Rajasthan"], duration: 105,
      details: "Pulse crop with low water requirement, improves soil fertility.",
      yield: 8, varieties: ["Pusa-372", "JG-11", "ICCV-10"], price: 5500, trend: "⬆" }
];

function detectSeason() {
    const month = new Date().getMonth() + 1;
    if ([7, 8, 9, 10].includes(month)) return "Kharif";
    if ([11, 12, 1, 2, 3].includes(month)) return "Rabi";
    return "Zaid";
}

function getRecommendations(region, state, district, area, prevCrop) {
    const season = detectSeason();

    let crops = cropData.filter(c =>
        c.season === season &&
        (c.regions.includes(region) || c.regions.includes("All")) &&
        (!c.states || c.states.includes(state))
    );

    if (prevCrop) {
        crops = crops.filter(c => !c.name.toLowerCase().includes(prevCrop.toLowerCase()));
    }

    crops = crops.map(c => ({
        ...c,
        totalYield: (c.yield * area).toFixed(2) + " quintals"
    }));

    return { season, crops };
}

function renderResults(season, crops) {
    $("#seasonName").textContent = season;
    $("#seasonName").classList.add(season === "Kharif" ? "good" : season === "Rabi" ? "ok" : "poor");

    $("#seasonExplain").textContent =
        season === "Kharif" ? "Monsoon cropping season, ideal for water-loving crops."
        : season === "Rabi" ? "Winter cropping season, suitable for cool-weather crops."
        : "Summer short-season crops, requires irrigation.";

    $("#cropList").innerHTML = crops.length ? crops.map(c =>
        `<li>
            🌾 <strong>${c.name}</strong> (${c.duration} days) — ${c.details}<br>
            <em>Varieties:</em> ${c.varieties.join(", ")}<br>
            <em>Estimated Yield:</em> ${c.totalYield}<br>
            <em>Market Price:</em> ₹${c.price}/quintal (${c.trend} trend)
        </li>`
    ).join("") : "<li>No suitable crops found for the given location and season.</li>";

    $("#seasonTips").innerHTML = [
        "Use certified seeds for better yield.",
        "Follow crop rotation to avoid pest build-up.",
        "Track local market prices before selling."
    ].map(tip => `<li>${tip}</li>`).join("");

    $("#seasonResult").classList.remove("hidden");
}

function downloadReport(region, state, district, area, prevCrop, season, crops) {
    let content = `AgriSmart Seasonal Crop Report\n\n`;
    content += `Region: ${region}\nState: ${state}\nDistrict: ${district}\nLand Area: ${area} acres\nSeason: ${season}\n`;
    if (prevCrop) content += `Previous Crop: ${prevCrop}\n`;
    content += `\nRecommended Crops:\n`;
    crops.forEach(c => {
        content += `- ${c.name} (${c.duration} days): ${c.details}\n`;
        content += `  Varieties: ${c.varieties.join(", ")}\n`;
        content += `  Estimated Yield: ${c.totalYield}\n`;
        content += `  Market Price: ₹${c.price}/quintal (${c.trend} trend)\n\n`;
    });
    const blob = new Blob([content], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "seasonal_report.txt";
    link.click();
}

document.addEventListener("DOMContentLoaded", () => {
    const form = $("#seasonForm");

    form.addEventListener("submit", e => {
        e.preventDefault();
        const region = $("#region").value;
        const state = $("#state").value.trim();
        const district = $("#district").value.trim();
        const area = parseFloat($("#area").value);
        const prevCrop = $("#prevCrop").value.trim();

        const { season, crops } = getRecommendations(region, state, district, area, prevCrop);

        renderResults(season, crops);

        form.dataset.region = region;
        form.dataset.state = state;
        form.dataset.district = district;
        form.dataset.area = area;
        form.dataset.prevCrop = prevCrop;
        form.dataset.season = season;
        form.dataset.crops = JSON.stringify(crops);
    });

    $("#resetSeason").addEventListener("click", () => {
        form.reset();
        $("#seasonResult").classList.add("hidden");
    });

    $("#downloadReport").addEventListener("click", () => {
        const { region, state, district, area, prevCrop, season } = form.dataset;
        const crops = JSON.parse(form.dataset.crops || "[]");
        if (region && state && district && area && crops.length) {
            downloadReport(region, state, district, area, prevCrop, season, crops);
        } else {
            alert("Please generate recommendations first.");
        }
    });
});
