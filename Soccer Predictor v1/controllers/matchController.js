const Match = require('../models/Match');

exports.getAllMatches = async (req, res) => {
  try {
    const matches = await Match.findAll({
      include: ['HomeTeam', 'AwayTeam']
    });
    res.json(matches);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
