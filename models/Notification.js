const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Center = require('./Center');

const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  type: {
    type: DataTypes.ENUM('booking', 'client', 'expense', 'system', 'alert'),
    defaultValue: 'system'
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  read: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  centerId: {
    type: DataTypes.UUID,
    references: {
      model: Center,
      key: 'id'
    }
  }
}, {
  timestamps: true,
  hooks: {
    afterCreate: (notification) => {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      notification.destroy({ force: true, at: thirtyDaysFromNow });
    }
  }
});

Notification.belongsTo(Center, { foreignKey: 'centerId', as: 'center' });

module.exports = Notification;
