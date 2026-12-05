const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Center = require('./Center');

const Client = sequelize.define('Client', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    trim: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    trim: true,
    lowercase: true
  },
  phone: DataTypes.STRING,
  plan: {
    type: DataTypes.ENUM('Hot Desk', 'Monthly Desk', 'Yearly', 'Meeting Room'),
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'pending'),
    defaultValue: 'active'
  },
  joinDate: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  seatNumber: DataTypes.STRING,
  centerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Center,
      key: 'id'
    }
  }
}, { timestamps: true, indexes: [{ fields: ['name', 'email'] }] });

Client.belongsTo(Center, { foreignKey: 'centerId', as: 'center' });

module.exports = Client;
