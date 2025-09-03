const { DataTypes } = require('sequelize');
const sequelize = require('../config/postgres');

const Team = sequelize.define('Team', {
  name: { type: DataTypes.STRING, allowNull: false },
  country: { type: DataTypes.STRING, allowNull: false },
  logo: { type: DataTypes.STRING },
});

module.exports = Team;
