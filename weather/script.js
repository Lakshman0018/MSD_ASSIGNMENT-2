// Helper selector shortcut
const $ = (selector, root = document) => root.querySelector(selector);

document.addEventListener("DOMContentLoaded", () => {
  const cursor = document.querySelector(".custom-cursor");
  const cropForm = $('#cropForm');
  const weatherSection = $('#weatherSection');
  const weatherSummary = $('#weatherSummary');
  const suggestionsList = $('#suggestionsList');
  const weatherChartCanvas = document.getElementById('weatherChart').getContext('2d');
  let weatherChart;

  // Custom Cursor movement
  document.addEventListener("mousemove", (e) => {
    cursor.style.top = e.clientY + "px";
    cursor.style.left = e.clientX + "px";
  });

  document.addEventListener("mousedown", () => {
    cursor.classList.add("click");
  });

  document.addEventListener("mouseup", () => {
    cursor.classList.remove("click");
  });

  // Form submit handler
  cropForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const crop = $('#cropInput').value.trim();
    const location = $('#locationInput').value.trim();

    if (!crop || !location) return alert("Please enter both crop and location");

    try {
      // Step 1: Get geo coordinates for location
      const geoRes = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(location)}&limit=1&appid=dffc0154970220fd65bc5b03b01be849`);
      const geoData = await geoRes.json();
      if (!geoData.length) throw new Error("Location not found");

      const { lat, lon } = geoData[0];

      // Step 2: Get weather data with lat, lon
      const weatherRes = await fetch(`https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lon}&exclude=minutely,alerts&units=metric&appid=dffc0154970220fd65bc5b03b01be849`);
      const weatherData = await weatherRes.json();

      // Show summary
      weatherSummary.innerHTML = `
        <p><strong>Current Temperature:</strong> ${weatherData.current.temp} °C</p>
        <p><strong>Weather:</strong> ${capitalize(weatherData.current.weather[0].description)}</p>
        <p><strong>Humidity:</strong> ${weatherData.current.humidity} %</p>
      `;

      // Render chart (hourly temp for 24 hrs)
      const labels = weatherData.hourly.slice(0, 24).map(h => {
        const date = new Date(h.dt * 1000);
        return `${date.getHours()}:00`;
      });
      const temps = weatherData.hourly.slice(0, 24).map(h => h.temp);

      if (weatherChart) weatherChart.destroy();

      weatherChart = new Chart(weatherChartCanvas, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Temperature (°C)',
            data: temps,
            borderColor: '#2f7a3e',
            backgroundColor: 'rgba(47, 122, 62, 0.2)',
            fill: true,
            tension: 0.3,
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { display: true } },
          scales: {
            y: { beginAtZero: false }
          }
        }
      });

      // Suggestions based on crop and current weather
      suggestionsList.innerHTML = getSuggestions(crop, weatherData.current);

      weatherSection.classList.remove('hidden');
      window.scrollTo({ top: weatherSection.offsetTop - 20, behavior: 'smooth' });

    } catch (err) {
      alert("Error fetching data: " + err.message);
    }
  });

  // Reset button
  $('#resetForm').addEventListener('click', () => {
    cropForm.reset();
    weatherSection.classList.add('hidden');
  });

  // Utility: capitalize first letter
  function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Suggestions logic — customize per your needs
  function getSuggestions(crop, weather) {
    const suggestions = [];

    if (weather.temp > 30) suggestions.push(`It's hot. Water your ${crop} regularly.`);
    if (weather.humidity > 80) suggestions.push(`High humidity. Watch for fungal diseases on your ${crop}.`);
    if (weather.temp < 10) suggestions.push(`Low temperature alert! Protect your ${crop} from frost.`);

    if (suggestions.length === 0) suggestions.push(`Weather looks good for your ${crop}! Keep monitoring regularly.`);

    return suggestions.map(s => `<li>${s}</li>`).join('');
  }
});
