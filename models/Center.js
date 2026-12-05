const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Center = sequelize.define('Center', {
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
  address: {
    type: DataTypes.STRING,
    allowNull: false
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false
  },
  state: {
    type: DataTypes.STRING,
    allowNull: false
  },
  zip: DataTypes.STRING,
  phone: DataTypes.STRING,
  email: DataTypes.STRING,
  floors: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  totalDesks: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  meetingRooms: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'maintenance'),
    defaultValue: 'active'
  },
  manager: DataTypes.STRING,
  operatingHours: {
    type: DataTypes.STRING,
    defaultValue: '9AM - 6PM'
  }
}, { timestamps: true });

module.exports = Center;
