const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Center = require('./Center');

const Booking = sequelize.define('Booking', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  clientName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: DataTypes.STRING,
  resource: {
    type: DataTypes.STRING,
    allowNull: false
  },
  date: {
    type: DataTypes.DATE,
    allowNull: false
  },
  time: DataTypes.STRING,
  duration: {
    type: DataTypes.ENUM('1 hour', '2 hours', '4 hours', 'Full day'),
    defaultValue: '1 hour'
  },
  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'rejected', 'cancelled'),
    defaultValue: 'pending'
  },
  notes: DataTypes.TEXT,
  centerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Center,
      key: 'id'
    }
  }
}, { timestamps: true });

Booking.belongsTo(Center, { foreignKey: 'centerId', as: 'center' });

module.exports = Booking;
