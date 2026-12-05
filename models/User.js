const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/db');

const User = sequelize.define('User', {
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
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
    minLength: 8
  },
  role: {
    type: DataTypes.ENUM('super_admin', 'admin', 'manager', 'staff'),
    defaultValue: 'staff'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  refreshTokens: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  lastLogin: {
    type: DataTypes.DATE
  },
  passwordChangedAt: {
    type: DataTypes.DATE
  }
}, {
  timestamps: true,
  hooks: {
    beforeSave: async (user) => {
      if (user.changed('password')) {
        user.password = await bcrypt.hash(user.password, 12);
        if (!user.isNewRecord) {
          user.passwordChangedAt = new Date();
        }
      }
    }
  }
});

User.prototype.correctPassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

User.prototype.changedPasswordAfter = function (jwtTimestamp) {
  if (this.passwordChangedAt) {
    return Math.floor(this.passwordChangedAt.getTime() / 1000) > jwtTimestamp;
  }
  return false;
};

User.prototype.canAccessCenter = function (centerId) {
  if (this.role === 'super_admin') return true;
  const centers = this.getDataValue('centers') || [];
  return centers.some(c => c.toString() === centerId.toString());
};

User.prototype.pruneRefreshTokens = function () {
  const tokens = this.getDataValue('refreshTokens') || [];
  if (tokens.length > 5) {
    this.setDataValue('refreshTokens',
      tokens.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
    );
  }
};

module.exports = User;
