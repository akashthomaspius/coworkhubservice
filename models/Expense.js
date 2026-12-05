const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const Center = require('./Center');

const Expense = sequelize.define('Expense', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  category: {
    type: DataTypes.ENUM('Rent', 'Utilities', 'Internet', 'Maintenance', 'Salaries', 'Marketing', 'Supplies', 'Insurance', 'Other'),
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  description: {
    type: DataTypes.STRING,
    allowNull: false
  },
  recurring: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  centerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: Center,
      key: 'id'
    }
  }
}, { timestamps: true });

Expense.belongsTo(Center, { foreignKey: 'centerId', as: 'center' });

module.exports = Expense;
