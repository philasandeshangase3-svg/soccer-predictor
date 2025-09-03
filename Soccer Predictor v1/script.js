const countrySelect = document.getElementById('countrySelect');
const leagueSelect = document.getElementById('leagueSelect');
const fixtureList = document.getElementById('fixtureList');
const liveScoresDiv = document.getElementById('liveScores');
const predictionOutput = document.getElementById('predictionOutput');
const topPredictionsDiv = document.getElementById('topPredictions');
const h2hContainer = document.getElementById('h2hContainer');
const refreshTopBtn = document.getElementById('refreshTopBtn');

let currentMatchId = null;
let refreshInterval = null;

// -------------------------
// Popular Countries & Leagues
// -------------------------
const leagueMap = {
  "Spain 🇪🇸": [
    { id: 140, name: "La Liga" },
    { id: 144, name: "Copa del Rey" },
    { id: 556, name: "Supercopa de España" },
    { id: 2, name: "UEFA Champions League" }
  ],
  "England 🏴": [
    { id: 39, name: "Premier League" },
    { id: 45, name: "FA Cup" },
    { id: 46, name: "EFL Cup" },
    { id: 2, name: "UEFA Champions League" }
  ],
  "Italy 🇮🇹": [
    { id: 135, name: "Serie A" },
    { id: 137, name: "Coppa Italia" },
    { id: 138, name: "Supercoppa Italiana" },
    { id: 2, name: "UEFA Champions League" }
  ],
  "Germany 🇩🇪": [
    { id: 78, name: "Bundesliga" },
    { id: 79, name: "DFB Pokal" },
    { id: 80, name: "DFL Supercup" },
    { id: 2, name: "UEFA Champions League" }
  ],
  "France 🇫🇷": [
    { id: 61, name: "Ligue 1" },
    { id: 66, name: "Coupe de France" },
    { id: 67, name: "Trophée des Champions" },
    { id: 2, name: "UEFA Champions League" }
  ],
  "Brazil 🇧🇷": [
    { id: 71, name: "Brasileirão Serie A" },
    { id: 72, name: "Copa do Brasil" },
    { id: 3, name: "Copa Libertadores" }
  ],
  "Argentina 🇦🇷": [
    { id: 128, name: "Liga Profesional" },
    { id: 131, name: "Copa Argentina" },
    { id: 3, name: "Copa Libertadores" }
  ],
  "USA 🇺🇸": [
    { id: 253, name: "MLS" },
    { id: 252, name: "US Open Cup" },
    { id: 566, name: "Leagues Cup" },
    { id: 3, name: "CONCACAF Champions Cup" }
  ],
  "South Africa 🇿🇦": [
    { id: 570, name: "Premier Division" },
    { id: 571, name: "Nedbank Cup" },
    { id: 572, name: "MTN 8 Cup" },
    { id: 4, name: "CAF Champions League" }
  ]
};

// -------------------------
// Load Countries
// -------------------------
function loadCountries() {
  const countries = Object.keys(leagueMap);
  countries.forEach(c => {
    const option = document.createElement('option');
    option.value = c;
    option.textContent = c;
    countrySelect.appendChild(option);
  });

  // Default Spain
  countrySelect.value = "Spain 🇪🇸";
  loadLeagues("Spain 🇪🇸");
}

// -------------------------
// Load Leagues
// -------------------------
function loadLeagues(country) {
  leagueSelect.innerHTML = "";
  const leagues = leagueMap[country];
  leagues.forEach(l => {
    const option = document.createElement('option');
    option.value = l.id;
    option.textContent = l.name;
    leagueSelect.appendChild(option);
  });

  // Default La Liga
  if (country.includes("Spain")) {
    leagueSelect.value = 140;
  }

  leagueSelect.dispatchEvent(new Event('change'));
}

countrySelect.addEventListener('change', () => {
  loadLeagues(countrySelect.value);
});

// -------------------------
// Fixtures (auto display)
// -------------------------
leagueSelect.addEventListener('change', async () => {
  const leagueId = leagueSelect.value;
  fixtureList.innerHTML = 'Loading fixtures...';
  clearInterval(refreshInterval);

  const res = await fetch(`/api/fixtures/${leagueId}`);
  const fixtures = await res.json();

  fixtureList.innerHTML = "";

  fixtures.forEach(f => {
    const div = document.createElement('div');
    div.classList.add('fixture-item');
    div.dataset.matchId = f.fixture.id;

    const homeLogo = document.createElement('img');
    homeLogo.src = f.teams.home.logo;

    const awayLogo = document.createElement('img');
    awayLogo.src = f.teams.away.logo;

    div.appendChild(homeLogo);
    div.appendChild(document.createTextNode(`${f.teams.home.name} vs ${f.teams.away.name} - ${new Date(f.fixture.date).toLocaleString()}`));
    div.appendChild(awayLogo);

    div.addEventListener('click', () => {
      currentMatchId = f.fixture.id;
      if (refreshInterval) clearInterval(refreshInterval);
      fetchMatchData();
      refreshInterval = setInterval(fetchMatchData, Math.random() * 3000 + 2000);
    });

    fixtureList.appendChild(div);
  });

  // Auto select first fixture
  if (fixtures.length) {
    fixtureList.children[0].click();
  }
});

// -------------------------
// Fetch Match Data
// -------------------------
async function fetchMatchData() {
  if (!currentMatchId) return;
  try {
    const liveRes = await fetch(`/api/live/${currentMatchId}`);
    const live = await liveRes.json();
    liveScoresDiv.textContent = `Live Score: ${live.score || 'N/A'}`;

    const predRes = await fetch(`/api/predictions/${currentMatchId}`);
    const pred = await predRes.json();

    if (pred.message) {
      predictionOutput.textContent = pred.message;
    } else {
      const probs = [
        { label: "Home Win", value: pred.homeWinProb },
        { label: "Draw", value: pred.drawProb },
        { label: "Away Win", value: pred.awayWinProb }
      ];
      probs.sort((a, b) => b.value - a.value);

      predictionOutput.innerHTML = probs.map(p => {
        let cls = "low";
        if (p.value >= 80) cls = "high";
        else if (p.value >= 60) cls = "medium";
        return `<div class="prediction ${cls}">${p.label}: ${p.value}%</div>`;
      }).join("");
    }

    const teams = fixtureList.querySelector('.fixture-item').textContent.split(' vs ');
    if (teams.length === 2) {
      const resH2H = await fetch(`/api/h2h/${teams[0].trim()}/${teams[1].trim()}`);
      const h2h = await resH2H.json();
      h2hContainer.innerHTML = `<pre>${JSON.stringify(h2h, null, 2)}</pre>`;
    }
  } catch (err) {
    liveScoresDiv.textContent = 'Error fetching live score';
    predictionOutput.textContent = 'Error fetching prediction';
    h2hContainer.textContent = 'Error fetching H2H';
  }
}

// -------------------------
// Load Top Predictions by Default
// -------------------------
async function loadTopPredictions() {
  try {
    const res = await fetch('/api/predictions/top');
    const preds = await res.json();

    if (!preds.length) {
      topPredictionsDiv.textContent = "No high-probability predictions available.";
      return;
    }

    preds.sort((a, b) => b.probability - a.probability);

    topPredictionsDiv.innerHTML = preds.map(p => {
      let cls = "low";
      if (p.probability >= 80) cls = "high";
      else if (p.probability >= 60) cls = "medium";
      return `<div class="prediction ${cls}">${p.match}: ${p.outcome} (${p.probability}%)</div>`;
    }).join("");
  } catch (err) {
    topPredictionsDiv.textContent = "Error loading top predictions.";
  }
}

// -------------------------
// Button: Refresh Top Predictions
// -------------------------
refreshTopBtn.addEventListener('click', () => {
  topPredictionsDiv.textContent = "Refreshing...";
  loadTopPredictions();
});

// -------------------------
// Init
// -------------------------
loadCountries();
loadTopPredictions();
