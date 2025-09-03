const mongoose = require('../config/mongo');

const predictionSchema = new mongoose.Schema({
  matchId: { type: Number, required: true },
  homeWinProb: { type: Number, required: true },
  drawProb: { type: Number, required: true },
  awayWinProb: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Prediction', predictionSchema);
