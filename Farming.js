// --- DOM Elements ---
const dateTimeElement = document.getElementById('datetime');
const tempValueElement = document.getElementById('temp-value');
const humidityValueElement = document.getElementById('humidity-value');
const soilMoistureValueElement = document.getElementById('soil-moisture-value');
const ldrValueElement = document.getElementById('ldr-value');
const rainValueElement = document.getElementById('rain-value');
const motorSwitch = document.getElementById('motor-switch');
const motorStatusElement = document.getElementById('motor-status');
const autoMotorStatusElement = document.getElementById('auto-motor-status');
const geminiButton = document.getElementById('gemini-button');
const geminiSuggestionBox = document.getElementById('gemini-suggestion-box');

// --- Chart Elements ---
const tempChartCanvas = document.getElementById('tempChart');
const humidityChartCanvas = document.getElementById('humidityChart');
let tempChart, humidityChart;

// --- Configuration ---
const SOIL_MOISTURE_THRESHOLD = 30; // %
const NODEMCU_IP = '10.232.122.30'; 
const MAX_CHART_POINTS = 10;

// --- State ---
let sensorData = {
    temperature: 0,
    humidity: 0,
    soilMoisture: 0,
    ldr: 0,
    rain: false
};

// --- Date and Time Update ---
function updateDateTime() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
    dateTimeElement.textContent = now.toLocaleDateString('en-US', options);
}

// --- Chart Initialization ---
function initCharts() {
    const chartOptions = {
        scales: {
            y: {
                beginAtZero: false,
                grid: {
                    color: 'rgba(200, 200, 200, 0.2)'
                },
                ticks: {
                    color: '#6b7280'
                }
            },
            x: {
                grid: {
                    display: false
                },
                ticks: {
                    color: '#6b7280',
                    maxRotation: 0,
                    minRotation: 0,
                    autoSkip: true,
                    maxTicksLimit: 7
                }
            }
        },
        plugins: {
            legend: {
                display: false
            },
            tooltip: {
                enabled: true,
                mode: 'index',
                intersect: false,
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                titleFont: { size: 16, weight: 'bold' },
                bodyFont: { size: 14 },
                padding: 12,
                cornerRadius: 8,
                displayColors: false,
                callbacks: {
                    label: function(context) {
                        let label = context.dataset.label || '';
                        if (label) {
                            label += ': ';
                        }
                        if (context.parsed.y !== null) {
                            if (context.dataset.label === 'Temperature') {
                                label += `${context.parsed.y.toFixed(1)} °C`;
                            } else if (context.dataset.label === 'Humidity') {
                                label += `${context.parsed.y.toFixed(1)} %`;
                            } else {
                                label += context.parsed.y;
                            }
                        }
                        return label;
                    }
                }
            }
        },
        responsive: true,
        maintainAspectRatio: true,
        interaction: {
            mode: 'index',
            intersect: false,
        },
    };

    const tempCtx = tempChartCanvas.getContext('2d');
    const tempGradient = tempCtx.createLinearGradient(0, 0, 0, tempChartCanvas.offsetHeight);
    tempGradient.addColorStop(0, 'rgba(239, 68, 68, 0.5)');
    tempGradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

    tempChart = new Chart(tempChartCanvas, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Temperature',
                data: [],
                borderColor: 'rgba(239, 68, 68, 1)',
                backgroundColor: tempGradient,
                borderWidth: 2.5,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 6,
                pointBackgroundColor: 'rgba(239, 68, 68, 1)',
                pointHoverBackgroundColor: 'white',
                pointHoverBorderColor: 'rgba(239, 68, 68, 1)',
                pointHoverBorderWidth: 2,
            }]
        },
        options: chartOptions
    });

    const humidityCtx = humidityChartCanvas.getContext('2d');
    const humidityGradient = humidityCtx.createLinearGradient(0, 0, 0, humidityChartCanvas.offsetHeight);
    humidityGradient.addColorStop(0, 'rgba(59, 130, 246, 0.5)');
    humidityGradient.addColorStop(1, 'rgba(59, 130, 246, 0)');

    humidityChart = new Chart(humidityChartCanvas, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Humidity',
                data: [],
                borderColor: 'rgba(59, 130, 246, 1)',
                backgroundColor: humidityGradient,
                borderWidth: 2.5,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 6,
                pointBackgroundColor: 'rgba(59, 130, 246, 1)',
                pointHoverBackgroundColor: 'white',
                pointHoverBorderColor: 'rgba(59, 130, 246, 1)',
                pointHoverBorderWidth: 2,
            }]
        },
        options: chartOptions
    });
}

// --- Chart Data Update ---
function updateChartData(chart, label, newData) {
    chart.data.labels.push(label);
    chart.data.datasets.forEach((dataset) => {
        dataset.data.push(newData);
    });

    if (chart.data.labels.length > MAX_CHART_POINTS) {
        chart.data.labels.shift();
        chart.data.datasets.forEach((dataset) => {
            dataset.data.shift();
        });
    }
    chart.update('none');
}

// --- Sensor Data Fetching from NodeMCU ---
async function updateSensorData() {
    try {
        const response = await fetch(`http://${NODEMCU_IP}/data`);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();

        sensorData = data;

        if (data.temperature !== null && !isNaN(data.temperature)) {
            tempValueElement.textContent = `${data.temperature.toFixed(1)} °C`;
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            updateChartData(tempChart, time, data.temperature);
        } else {
            tempValueElement.textContent = "-- °C";
        }

        if (data.humidity !== null && !isNaN(data.humidity)) {
            humidityValueElement.textContent = `${data.humidity.toFixed(1)} %`;
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            updateChartData(humidityChart, time, data.humidity);
        } else {
            humidityValueElement.textContent = "-- %";
        }
        
        soilMoistureValueElement.textContent = `${data.soilMoisture} %`;
        ldrValueElement.textContent = `${data.ldr} lux`;
        rainValueElement.textContent = data.rain ? 'Raining' : 'Clear';
        
        if(data.rain) {
            rainValueElement.classList.add('text-blue-500');
        } else {
            rainValueElement.classList.remove('text-blue-500');
        }

        motorSwitch.checked = data.motorState;
        updateMotorStatusText();
        checkSoilMoisture();

    } catch (error) {
        console.error("Could not fetch data from NodeMCU:", error);
        tempValueElement.textContent = "Error";
        humidityValueElement.textContent = "Error";
        soilMoistureValueElement.textContent = "Error";
    }
}

// --- Motor Control ---
function checkSoilMoisture() {
    if (sensorData.soilMoisture < SOIL_MOISTURE_THRESHOLD && motorSwitch.checked) {
         autoMotorStatusElement.classList.remove('hidden');
    } else {
         autoMotorStatusElement.classList.add('hidden');
    }
}

function updateMotorStatusText() {
     if (motorSwitch.checked) {
        motorStatusElement.textContent = 'Motor is ON';
        motorStatusElement.classList.add('text-green-600');
        motorStatusElement.classList.remove('text-gray-500');
    } else {
        motorStatusElement.textContent = 'Motor is OFF';
        motorStatusElement.classList.remove('text-green-600');
        motorStatusElement.classList.add('text-gray-500');
        autoMotorStatusElement.classList.add('hidden');
    }
}

async function handleMotorToggle() {
    const state = motorSwitch.checked;
    const url = `http://${NODEMCU_IP}/motor/${state ? 'on' : 'off'}`;
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        console.log(`Successfully sent command: motor ${state ? 'on' : 'off'}`);
        updateMotorStatusText();
    } catch (error) {
        console.error("Failed to send motor command:", error);
        motorSwitch.checked = !state;
    }
}

motorSwitch.addEventListener('change', handleMotorToggle);

// --- Gemini AI Integration (SECURE VERSION) ---
async function getGeminiSuggestions() {
    geminiButton.disabled = true;
    geminiSuggestionBox.innerHTML = `
        <div class="flex items-center justify-center">
            <svg class="animate-spin h-5 w-5 mr-3 text-green-700" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Thinking...</span>
        </div>`;

    const prompt = `
        As an expert agricultural advisor, provide suggestions for a smart farming system.
        Based on the following real-time environmental data:
        - Temperature: ${sensorData.temperature}°C
        - Humidity: ${sensorData.humidity}%
        - Soil Moisture: ${sensorData.soilMoisture}%
        - Light Intensity: ${sensorData.ldr} lux
        - Rain Status: ${sensorData.rain ? 'Currently Raining' : 'Not Raining'}

        Please provide:
        1.  A suggestion for a suitable crop to plant in these conditions. Consider common crops grown in India.
        2.  A clear watering recommendation. Should I water the plants now? If so, for how long?
        3.  Any other brief, actionable advice based on the data (e.g., about pests, sunlight, etc.).

        Format the response in simple HTML using headings (h3) and paragraphs (p).
    `;
    
    // The API URL now points to your secure Netlify function
    const apiUrl = `/.netlify/functions/getGeminiSuggestion`;

    try {
        // The fetch call no longer contains the API key.
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: prompt }) // Send only the prompt
        });

        const result = await response.json();

        if (result.candidates && result.candidates[0]?.content?.parts?.[0]?.text) {
            geminiSuggestionBox.innerHTML = result.candidates[0].content.parts[0].text;
        } else {
            geminiSuggestionBox.textContent = 'Sorry, I could not get a suggestion. Please try again.';
        }
    } catch (error) {
        console.error("Error fetching from Netlify function:", error);
        geminiSuggestionBox.textContent = 'An error occurred. Please check the console for details.';
    } finally {
        geminiButton.disabled = false;
    }
}

geminiButton.addEventListener('click', getGeminiSuggestions);

// --- Initialization ---
function init() {
    updateDateTime();
    setInterval(updateDateTime, 1000);

    initCharts(); // Initialize the charts

    setInterval(updateSensorData, 5000); 
    updateSensorData();
}

window.onload = init;
