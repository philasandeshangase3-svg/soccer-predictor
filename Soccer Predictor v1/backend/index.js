/**
 * Node.js backend for Ultimate Soccer Predictor
 * Serves frontend + APIs for countries, leagues, fixtures, live scores, predictions, H2H
 */

const express = require('express');
const axios = require('axios');
const mongoose = require('mongoose');
const { Sequelize, DataTypes, Op } = require('sequelize');
const Redis = require('ioredis');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
const cors = require('cors');
app.use(cors());

// ---------------------------
// API KEYS
// ---------------------------
const API_FOOTBALL_KEY = '2691c3aa7b2fcb9a7616b2aa9164374b';
const FOOTBALL_DATA_KEY = '06e660da85ef42e8865df37e50731c28';
const LIVE_SCORE_KEY = 'FPfwMPfiTUPgW5bi';

// ---------------------------
// PostgreSQL: Teams / Matches
// ---------------------------
const sequelize = new Sequelize('soccer_db', 'username', 'password', {
  host: 'localhost',
  dialect: 'postgres',
  pool: { max: 20, min: 0, acquire: 30000, idle: 10000 },
});

sequelize.authenticate()
  .then(() => console.log('PostgreSQL connected'))
  .catch(err => console.error('Postgres connection error:', err));

const Team = sequelize.define('Team', {
  name: { type: DataTypes.STRING, allowNull: false },
  country: { type: DataTypes.STRING, allowNull: false },
  logo: { type: DataTypes.STRING },
});

const Match = sequelize.define('Match', {
  date: { type: DataTypes.DATE, allowNull: false },
  homeTeamId: { type: DataTypes.INTEGER, allowNull: false },
  awayTeamId: { type: DataTypes.INTEGER, allowNull: false },
  homeScore: { type: DataTypes.INTEGER },
  awayScore: { type: DataTypes.INTEGER },
});

Match.belongsTo(Team, { as: 'HomeTeam', foreignKey: 'homeTeamId' });
Match.belongsTo(Team, { as: 'AwayTeam', foreignKey: 'awayTeamId' });

sequelize.sync({ alter: true });

// ---------------------------
// MongoDB: Predictions
// ---------------------------
mongoose.connect('mongodb://localhost:27017/soccer_predictions', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

const predictionSchema = new mongoose.Schema({
  matchId: { type: Number, required: true },
  homeWinProb: { type: Number, required: true },
  drawProb: { type: Number, required: true },
  awayWinProb: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});
const Prediction = mongoose.model('Prediction', predictionSchema);

// ---------------------------
// Redis: Caching
// ---------------------------
const redis = new Redis();
redis.on('connect', () => console.log('Redis connected'));
redis.on('error', err => console.error('Redis error:', err));

// ---------------------------
// API: Countries
// ---------------------------
app.get('/api/countries', async (req, res) => {
  try {
    // Include Spain, USA, South Africa, plus others
    const countries = [
      { name: 'Spain' },
      { name: 'USA' },
      { name: 'South Africa' },
      { name: 'England' },
      { name: 'Germany' },
      { name: 'Italy' },
      { name: 'France' },
    ];
    res.json(countries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// API: Leagues
// ---------------------------
app.get('/api/leagues/:country', async (req, res) => {
  try {
    const country = req.params.country;

    // Default leagues + major cups
    let leagues = [];
    if (country === 'Spain') {
      leagues = [
        { league: { id: 140, name: 'La Liga' } },
        { league: { id: 144, name: 'Copa del Rey' } }
      ];
    } else if (country === 'USA') {
      leagues = [
        { league: { id: 253, name: 'MLS' } },
        { league: { id: 252, name: 'US Open Cup' } }
      ];
    } else if (country === 'South Africa') {
      leagues = [
        { league: { id: 253, name: 'Premier Division' } },
        { league: { id: 254, name: 'Nedbank Cup' } }
      ];
    } else {
      // Fetch from API_FOOTBALL
      const response = await axios.get(`https://api-football-v1.p.rapidapi.com/v3/leagues?country=${country}`, {
        headers: { 'x-apisports-key': API_FOOTBALL_KEY }
      });
      leagues = response.data.response;
    }

    res.json(leagues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// API: Fixtures
// ---------------------------
app.get('/api/fixtures/:leagueId', async (req, res) => {
  try {
    const leagueId = req.params.leagueId;
    const response = await axios.get(`https://api-football-v1.p.rapidapi.com/v3/fixtures?league=${leagueId}&season=2025`, {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY }
    });
    res.json(response.data.response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// API: Live Scores
// ---------------------------
app.get('/api/live/:matchId', async (req, res) => {
  try {
    const matchId = req.params.matchId;

    // Check Redis
    const cache = await redis.get(`live:${matchId}`);
    if (cache) return res.json(JSON.parse(cache));

    // Fetch from LIVE_SCORE API
    const response = await axios.get(`https://livescore-api.com/api-client/scores/live.json?key=${LIVE_SCORE_KEY}&secret=YOUR_SECRET&competition_id=${matchId}`);
    const data = response.data;

    await redis.set(`live:${matchId}`, JSON.stringify(data), 'EX', 5);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// API: Predictions
// ---------------------------
app.get('/api/predictions/:matchId', async (req, res) => {
  try {
    const matchId = req.params.matchId;
    const prediction = await Prediction.findOne({ matchId });
    if (!prediction) return res.json({ message: 'No prediction found' });
    res.json(prediction);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// API: H2H
// ---------------------------
app.get('/api/h2h/:team1/:team2', async (req, res) => {
  try {
    const { team1, team2 } = req.params;
    const h2hMatches = await Match.findAll({
      where: {
        [Op.or]: [
          { homeTeamId: team1, awayTeamId: team2 },
          { homeTeamId: team2, awayTeamId: team1 }
        ]
      },
      limit: 5,
      include: ['HomeTeam', 'AwayTeam'],
      order: [['date', 'DESC']]
    });
    res.json(h2hMatches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// API: Team Form
// ---------------------------
app.get('/api/teamform/:teamId', async (req, res) => {
  try {
    const { teamId } = req.params;
    const matches = await Match.findAll({
      where: { [Op.or]: [{ homeTeamId: teamId }, { awayTeamId: teamId }] },
      limit: 5,
      include: ['HomeTeam', 'AwayTeam'],
      order: [['date', 'DESC']]
    });
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------
// Start server
// ---------------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
