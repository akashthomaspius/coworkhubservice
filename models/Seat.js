const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Center = require('./Center');
const Client = require('./Client');

const Seat = sequelize.define('Seat', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  number: {
    type: DataTypes.STRING,
    allowNull: false
  },
  type: {
    type: DataTypes.ENUM('desk', 'meeting'),
    defaultValue: 'desk'
  },
  status: {
    type: DataTypes.ENUM('available', 'occupied', 'maintenance'),
    defaultValue: 'available'
  },
  clientId: {
    type: DataTypes.UUID,
    references: {
      model: Client,
      key: 'id'
    }
  },
  clientName: DataTypes.STRING,
  floor: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  x: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  y: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  width: {
    type: DataTypes.INTEGER,
    defaultValue: 60
  },
  height: {
    type: DataTypes.INTEGER,
    defaultValue: 40
  },
  centerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Center,
      key: 'id'
    }
  }
}, {
  timestamps: true,
  indexes: [
    { unique: true, fields: ['centerId', 'number'] }
  ]
});

Seat.belongsTo(Center, { foreignKey: 'centerId', as: 'center' });
Seat.belongsTo(Client, { foreignKey: 'clientId', as: 'client' });

module.exports = Seat;
