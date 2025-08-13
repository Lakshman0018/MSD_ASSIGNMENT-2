const $ = (s, r = document) => r.querySelector(s);

document.addEventListener('DOMContentLoaded', () => {
    const form = $('#marketForm');
    const priceSection = $('#priceSection');
    const tableBody = $('#priceTable tbody');
    const nearbyList = $('#nearbyMarkets');

    // Dummy data
    const dummyPrices = [
        { market: "Shivamogga APMC", type: "Wholesale", price: 2100, date: "2025-08-10" },
        { market: "Bangalore KR Market", type: "Retail", price: 2300, date: "2025-08-10" },
        { market: "Tumkur APMC", type: "Wholesale", price: 2050, date: "2025-08-09" }
    ];

    const dummyMarkets = ["Shivamogga APMC", "Bhadravathi APMC", "Thirthahalli Market"];

    const dummyTrend = [2100, 2150, 2120, 2200, 2250, 2300, 2280];
    const dummyDates = ["Aug 4", "Aug 5", "Aug 6", "Aug 7", "Aug 8", "Aug 9", "Aug 10"];

    form.addEventListener('submit', e => {
        e.preventDefault();

        const crop = $('#cropName').value.trim();
        const loc = $('#location').value.trim();
        const type = $('#marketType').value;

        // Filter dummy data by type
        const filtered = type === "All" ? dummyPrices : dummyPrices.filter(p => p.type === type);

        // Populate table
        tableBody.innerHTML = filtered.map(row =>
            `<tr>
                <td>${row.market}</td>
                <td>${row.type}</td>
                <td>₹${row.price}</td>
                <td>${row.date}</td>
            </tr>`
        ).join('');

        // Nearby markets
        nearbyList.innerHTML = dummyMarkets.map(m => `<li>${m}</li>`).join('');

        // Chart
        renderChart(crop, dummyDates, dummyTrend);

        priceSection.classList.remove('hidden');
        window.scrollTo({ top: priceSection.offsetTop - 20, behavior: 'smooth' });
    });

    $('#resetMarket').addEventListener('click', () => {
        form.reset();
        priceSection.classList.add('hidden');
    });

    $('#downloadCSV').addEventListener('click', () => {
        let csv = "Market,Type,Price (₹/quintal),Date\n";
        tableBody.querySelectorAll('tr').forEach(tr => {
            const cols = tr.querySelectorAll('td');
            csv += Array.from(cols).map(td => td.textContent).join(",") + "\n";
        });
        const blob = new Blob([csv], { type: "text/csv" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "crop_prices.csv";
        link.click();
    });

    function renderChart(crop, labels, prices) {
        const ctx = document.getElementById('priceChart').getContext('2d');
        new Chart(ctx, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: `${crop} Price (₹/quintal)`,
                    data: prices,
                    borderColor: '#2f7a3e',
                    backgroundColor: '#e7f4ea',
                    fill: true,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                plugins: { legend: { display: true } }
            }
        });
    }
});
