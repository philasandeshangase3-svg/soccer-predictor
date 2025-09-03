const { DataTypes } = require('sequelize');
const sequelize = require('../config/postgres');
const Team = require('./Team');

const Match = sequelize.define('Match', {
  date: { type: DataTypes.DATE, allowNull: false },
  homeTeamId: { type: DataTypes.INTEGER, allowNull: false },
  awayTeamId: { type: DataTypes.INTEGER, allowNull: false },
  homeScore: { type: DataTypes.INTEGER },
  awayScore: { type: DataTypes.INTEGER },
});

Match.belongsTo(Team, { as: 'HomeTeam', foreignKey: 'homeTeamId' });
Match.belongsTo(Team, { as: 'AwayTeam', foreignKey: 'awayTeamId' });

module.exports = Match;
